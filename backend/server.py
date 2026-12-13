import os
import hashlib
import logging
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Optional

import httpx
from fastapi import FastAPI, APIRouter, HTTPException, Response
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field

from prophets_data import PROPHETS, MIRACLE_OF_DAY_ITEMS, KIDS_QUIZZES
from skill_tree import questions_for_level, TOTAL_LEVELS, level_config

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# MongoDB
mongo_url = os.environ["MONGO_URL"]
mongo_client = AsyncIOMotorClient(mongo_url)
db = mongo_client[os.environ["DB_NAME"]]

# Audio cache directory
AUDIO_DIR = ROOT_DIR / "audio_cache"
AUDIO_DIR.mkdir(exist_ok=True)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()
api_router = APIRouter(prefix="/api")


# ----- Models -----
class ProphetSummary(BaseModel):
    id: str
    name_ar: str
    name_short: str
    era: str
    order: int
    location: str
    summary: str


class ProphetDetail(ProphetSummary):
    story: str
    miracles: List[str]
    lessons: List[str]
    youtube_query: str
    kids_story: str


class MiracleOfDay(BaseModel):
    prophet_id: str
    prophet_name: str
    title: str
    text: str
    date: str


class QuizItem(BaseModel):
    id: str
    question: str
    options: List[str]
    answer: int
    explanation: str


class TTSRequest(BaseModel):
    text: str
    voice: str = "onyx"
    speed: float = 0.95


class TTSResponse(BaseModel):
    audio_url: str
    cached: bool


class BookmarkCreate(BaseModel):
    device_id: str
    prophet_id: str


class Bookmark(BaseModel):
    device_id: str
    prophet_id: str
    created_at: str


class RatingCreate(BaseModel):
    name: str
    stars: int
    comment: str = ""


class RatingItem(BaseModel):
    name: str
    stars: int
    comment: str = ""
    created_at: str


class RatingSummary(BaseModel):
    average: float
    count: int
    items: List[RatingItem]


# ----- Helpers -----
def _tts_cache_key(text: str, voice: str, speed: float) -> str:
    raw = f"{text}|{voice}|{speed}|tts-1|mp3"
    return hashlib.sha256(raw.encode()).hexdigest()


def _prophet_by_id(pid: str) -> Optional[dict]:
    for p in PROPHETS:
        if p["id"] == pid:
            return p
    return None


# Combining Arabic diacritics to ignore when detecting the bismillah prefix
_TASHKEEL = set(range(0x064B, 0x0653)) | {0x0670, 0x0653, 0x0654, 0x0655}
_BISM_BARE = "بسمٱللهٱلرحمنٱلرحيم"


def _strip_leading_bismillah(text: str) -> str:
    """Remove the opening 'بسم الله الرحمن الرحيم' from the first ayah of a surah."""
    words = text.split()
    if len(words) < 4:
        return text

    def bare(w: str) -> str:
        return "".join(c for c in w if ord(c) not in _TASHKEEL)

    if "".join(bare(w) for w in words[:4]) == _BISM_BARE:
        return " ".join(words[4:]).strip()
    return text


# ----- Endpoints -----
@api_router.get("/")
async def root():
    return {"message": "Qisas Al-Anbiya API", "count": len(PROPHETS)}


@api_router.get("/prophets", response_model=List[ProphetSummary])
async def list_prophets(sort: str = "chrono"):
    """sort=chrono (by order) or sort=alpha (by name)."""
    items = [
        ProphetSummary(
            id=p["id"], name_ar=p["name_ar"], name_short=p["name_short"],
            era=p["era"], order=p["order"], location=p["location"], summary=p["summary"],
        )
        for p in PROPHETS
    ]
    if sort == "alpha":
        items.sort(key=lambda x: x.name_short)
    else:
        items.sort(key=lambda x: x.order)
    return items


@api_router.get("/prophets/{prophet_id}", response_model=ProphetDetail)
async def get_prophet(prophet_id: str):
    p = _prophet_by_id(prophet_id)
    if not p:
        raise HTTPException(status_code=404, detail="Prophet not found")
    return ProphetDetail(**p)


@api_router.get("/miracle-of-the-day", response_model=MiracleOfDay)
async def miracle_of_the_day():
    # Deterministic pick by day-of-year
    day = datetime.now(timezone.utc).timetuple().tm_yday
    item = MIRACLE_OF_DAY_ITEMS[day % len(MIRACLE_OF_DAY_ITEMS)]
    prophet = _prophet_by_id(item["prophet_id"])
    return MiracleOfDay(
        prophet_id=item["prophet_id"],
        prophet_name=prophet["name_ar"] if prophet else "",
        title=item["title"],
        text=item["text"],
        date=datetime.now(timezone.utc).date().isoformat(),
    )


@api_router.get("/story-of-the-day", response_model=ProphetSummary)
async def story_of_the_day():
    day = datetime.now(timezone.utc).timetuple().tm_yday
    p = PROPHETS[day % len(PROPHETS)]
    return ProphetSummary(
        id=p["id"], name_ar=p["name_ar"], name_short=p["name_short"],
        era=p["era"], order=p["order"], location=p["location"], summary=p["summary"],
    )


@api_router.get("/kids/quizzes", response_model=List[QuizItem])
async def kids_quizzes():
    return [QuizItem(**q) for q in KIDS_QUIZZES]


# ----- Skill Tree (100 levels) -----
class LevelQuestion(BaseModel):
    id: str
    question: str
    options: List[str]
    answer: int
    explanation: str = ""
    tier: str = ""


class LevelResponse(BaseModel):
    level: int
    total_levels: int
    questions: List[LevelQuestion]


class LevelCompletePayload(BaseModel):
    device_id: str
    level: int
    correct: int


class LevelCompleteResponse(BaseModel):
    passed: bool
    stars: int
    current_level: int


class ProgressResponse(BaseModel):
    device_id: str
    current_level: int
    total_levels: int
    total_stars: int
    levels: dict


def _stars_for_correct(correct: int, total: int, pass_mark: int) -> int:
    if correct >= total:
        return 3
    if correct >= total - 1 and correct >= pass_mark:
        return 2
    if correct >= pass_mark:
        return 1
    return 0


@api_router.get("/kids/level/{level}", response_model=LevelResponse)
async def get_level(level: int):
    if level < 1 or level > TOTAL_LEVELS:
        raise HTTPException(status_code=400, detail="invalid level")
    qs = questions_for_level(level)
    return LevelResponse(
        level=level,
        total_levels=TOTAL_LEVELS,
        questions=[LevelQuestion(**q) for q in qs],
    )


@api_router.get("/kids/progress", response_model=ProgressResponse)
async def get_progress(device_id: str):
    doc = await db.kids_progress.find_one({"device_id": device_id}, {"_id": 0})
    if not doc:
        return ProgressResponse(
            device_id=device_id, current_level=1, total_levels=TOTAL_LEVELS,
            total_stars=0, levels={},
        )
    levels = doc.get("levels", {}) or {}
    total_stars = sum(int(v.get("stars", 0)) for v in levels.values())
    return ProgressResponse(
        device_id=device_id,
        current_level=int(doc.get("current_level", 1)),
        total_levels=TOTAL_LEVELS,
        total_stars=total_stars,
        levels=levels,
    )


@api_router.post("/kids/level/complete", response_model=LevelCompleteResponse)
async def complete_level(payload: LevelCompletePayload):
    if payload.level < 1 or payload.level > TOTAL_LEVELS:
        raise HTTPException(status_code=400, detail="invalid level")
    total, pass_mark, _ = level_config(payload.level)
    correct = max(0, min(total, int(payload.correct)))
    doc = await db.kids_progress.find_one(
        {"device_id": payload.device_id}, {"_id": 0}
    ) or {"device_id": payload.device_id, "current_level": 1, "levels": {}}

    stars = _stars_for_correct(correct, total, pass_mark)
    passed = correct >= pass_mark
    levels = doc.get("levels", {}) or {}
    prev_stars = int(levels.get(str(payload.level), {}).get("stars", 0))
    levels[str(payload.level)] = {
        "stars": max(prev_stars, stars),
        "correct": correct,
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }
    doc["levels"] = levels
    current_level = int(doc.get("current_level", 1))
    if passed and payload.level >= current_level:
        current_level = min(TOTAL_LEVELS, payload.level + 1)
    doc["current_level"] = current_level

    await db.kids_progress.update_one(
        {"device_id": payload.device_id},
        {"$set": {"current_level": current_level, "levels": levels}},
        upsert=True,
    )
    return LevelCompleteResponse(
        passed=passed, stars=stars, current_level=current_level,
    )


@api_router.get("/kids/stories", response_model=List[dict])
async def kids_stories():
    return [
        {
            "id": p["id"],
            "name_ar": p["name_ar"],
            "name_short": p["name_short"],
            "kids_story": p["kids_story"],
        }
        for p in PROPHETS
    ]


# ----- Bookmarks (device-based, no auth) -----
@api_router.post("/bookmarks", response_model=Bookmark)
async def add_bookmark(payload: BookmarkCreate):
    doc = {
        "device_id": payload.device_id,
        "prophet_id": payload.prophet_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.bookmarks.update_one(
        {"device_id": payload.device_id, "prophet_id": payload.prophet_id},
        {"$set": doc},
        upsert=True,
    )
    return Bookmark(**doc)


@api_router.delete("/bookmarks")
async def remove_bookmark(device_id: str, prophet_id: str):
    await db.bookmarks.delete_one({"device_id": device_id, "prophet_id": prophet_id})
    return {"ok": True}


@api_router.get("/bookmarks", response_model=List[Bookmark])
async def list_bookmarks(device_id: str):
    cursor = db.bookmarks.find({"device_id": device_id}, {"_id": 0})
    return [Bookmark(**doc) async for doc in cursor]


# ----- Prayer times (proxy aladhan.com) -----
ADHAN_URL = "https://www.islamcan.com/audio/adhan/azan2.mp3"
_PRAYER_KEYS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"]
_prayer_cache: dict = {}


@api_router.get("/prayer-times")
async def prayer_times(lat: float, lng: float, method: int = 2):
    today = datetime.now(timezone.utc).strftime("%d-%m-%Y")
    cache_key = f"{today}:{round(lat, 3)}:{round(lng, 3)}:{method}"
    if cache_key in _prayer_cache:
        return _prayer_cache[cache_key]

    async with httpx.AsyncClient(timeout=20) as c:
        r = await c.get(
            f"https://api.aladhan.com/v1/timings/{today}",
            params={"latitude": lat, "longitude": lng, "method": method},
        )
        r.raise_for_status()
        data = r.json().get("data", {})

    raw = data.get("timings", {})
    timings = {k: (raw.get(k, "") or "").split(" ")[0] for k in _PRAYER_KEYS}
    hijri = data.get("date", {}).get("hijri", {})
    meta = data.get("meta", {})
    result = {
        "timings": timings,
        "hijri": hijri.get("day", ""),
        "hijri_month_ar": f"{hijri.get('month', {}).get('ar', '')} {hijri.get('year', '')}".strip(),
        "timezone": meta.get("timezone", ""),
        "method_name": meta.get("method", {}).get("name", ""),
        "adhan_url": ADHAN_URL,
    }
    _prayer_cache[cache_key] = result
    return result



# ----- Ratings (app reviews, no auth) -----
@api_router.post("/ratings", response_model=RatingItem)
async def add_rating(payload: RatingCreate):
    name = (payload.name or "").strip()[:40]
    if not name:
        raise HTTPException(status_code=400, detail="name is required")
    stars = max(1, min(5, int(payload.stars)))
    comment = (payload.comment or "").strip()[:300]
    doc = {
        "name": name,
        "stars": stars,
        "comment": comment,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.ratings.insert_one(dict(doc))
    return RatingItem(**doc)


@api_router.get("/ratings", response_model=RatingSummary)
async def get_ratings(limit: int = 5):
    limit = max(1, min(500, int(limit)))
    cursor = db.ratings.find({}, {"_id": 0}).sort("created_at", -1)
    all_items = [doc async for doc in cursor]
    count = len(all_items)
    average = round(sum(int(d.get("stars", 0)) for d in all_items) / count, 1) if count else 0.0
    items = [RatingItem(**d) for d in all_items[:limit]]
    return RatingSummary(average=average, count=count, items=items)


# ----- TTS -----
@api_router.post("/tts/generate", response_model=TTSResponse)
async def generate_tts(req: TTSRequest):
    text = (req.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="text is required")
    # OpenAI TTS caps at 4096 chars
    text = text[:4000]

    key = _tts_cache_key(text, req.voice, req.speed)
    audio_path = AUDIO_DIR / f"{key}.mp3"
    if audio_path.exists():
        return TTSResponse(audio_url=f"/api/tts/{key}.mp3", cached=True)

    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail="TTS not configured (OPENAI_API_KEY)")
    try:
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post(
                "https://api.openai.com/v1/audio/speech",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": "tts-1", "input": text, "voice": req.voice,
                    "speed": req.speed, "response_format": "mp3",
                },
            )
            r.raise_for_status()
        audio_path.write_bytes(r.content)
        return TTSResponse(audio_url=f"/api/tts/{key}.mp3", cached=False)
    except Exception as e:
        logger.exception("TTS generation failed")
        raise HTTPException(status_code=500, detail=f"TTS failed: {str(e)}")


@api_router.get("/tts/{key}.mp3")
async def serve_tts(key: str):
    audio_path = AUDIO_DIR / f"{key}.mp3"
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="audio not found")
    return Response(
        content=audio_path.read_bytes(),
        media_type="audio/mpeg",
        headers={"Cache-Control": "public, max-age=31536000"},
    )


# ----- Quran endpoints (proxying alquran.cloud, cached in-memory) -----
QURAN_BASE = "https://api.alquran.cloud/v1"
_surahs_cache: Optional[List[dict]] = None
_surah_cache: dict = {}

# Curated list of well-known reciters (alquran.cloud audio edition identifiers).
# type "ayah" => verse-by-verse audio; type "surah" => full-surah audio file.
RECITERS = [
    {"id": "ar.alafasy", "name": "مشاري راشد العفاسي", "type": "surah"},
    {"id": "ar.abdulbasitmurattal", "name": "عبد الباسط عبد الصمد (مرتل)", "type": "surah"},
    {"id": "ar.abdurrahmaansudais", "name": "عبد الرحمن السديس", "type": "surah"},
    {"id": "ar.mahermuaiqly", "name": "ماهر المعيقلي", "type": "ayah"},
    {"id": "ar.husary", "name": "محمود خليل الحصري", "type": "surah"},
    {"id": "ar.minshawi", "name": "محمد صديق المنشاوي", "type": "surah"},
    {"id": "ar.hudhaify", "name": "علي بن عبد الرحمن الحذيفي", "type": "ayah"},
    {"id": "ar.shaatree", "name": "أبو بكر الشاطري", "type": "surah"},
    {"id": "ar.ahmedajamy", "name": "أحمد بن علي العجمي", "type": "ayah"},
    {"id": "ar.muhammadayyoub", "name": "محمد أيوب", "type": "ayah"},
    {"id": "ar.yasseraldossari", "name": "ياسر الدوسري", "type": "surah"},
]
_RECITER_BY_ID = {r["id"]: r for r in RECITERS}

# Whole-surah recordings with exact per-ayah timestamps (Quran.com chapter reciter ids).
QDC_RECITER_IDS = {
    "ar.alafasy": 7, "ar.abdulbasitmurattal": 2, "ar.abdurrahmaansudais": 3,
    "ar.husary": 6, "ar.minshawi": 9, "ar.shaatree": 4, "ar.yasseraldossari": 97,
}
# Fallback whole-surah files (no timestamps) for the ones the CDN has.
CDN_SURAH_RECITERS = {"ar.alafasy", "ar.abdulbasitmurattal", "ar.yasseraldossari"}


async def _surah_audio_with_timings(c: httpx.AsyncClient, reciter: str, number: int):
    """Returns (audio_url, timings) where timings = {ayah_number: [from_ms, to_ms]}."""
    try:
        r = await c.get(
            f"https://api.quran.com/api/v4/chapter_recitations/{QDC_RECITER_IDS[reciter]}/{number}",
            params={"segments": "true"},
        )
        r.raise_for_status()
        af = r.json()["audio_file"]
        timings = {
            int(t["verse_key"].split(":")[1]): [t["timestamp_from"], t["timestamp_to"]]
            for t in af["timestamps"]
        }
        if af.get("audio_url") and timings:
            return af["audio_url"], timings
    except Exception:
        logger.exception("timestamps fetch failed for %s/%s", reciter, number)
    if reciter in CDN_SURAH_RECITERS:
        return f"https://cdn.islamic.network/quran/audio-surah/128/{reciter}/{number}.mp3", None
    raise HTTPException(status_code=502, detail="audio source unavailable")


@api_router.get("/quran/reciters")
async def quran_reciters():
    return RECITERS


@api_router.get("/quran/surahs")
async def quran_surahs():
    global _surahs_cache
    if _surahs_cache is not None:
        return _surahs_cache
    async with httpx.AsyncClient(timeout=15) as c:
        r = await c.get(f"{QURAN_BASE}/surah")
        r.raise_for_status()
        data = r.json().get("data", [])
        _surahs_cache = [
            {
                "number": s["number"],
                "name": s["name"],
                "englishName": s["englishName"],
                "englishNameTranslation": s["englishNameTranslation"],
                "numberOfAyahs": s["numberOfAyahs"],
                "revelationType": s["revelationType"],
            }
            for s in data
        ]
        return _surahs_cache


@api_router.get("/quran/surah/{number}")
async def quran_surah(number: int, reciter: Optional[str] = None):
    if number < 1 or number > 114:
        raise HTTPException(status_code=400, detail="invalid surah number")
    if reciter and reciter not in _RECITER_BY_ID:
        raise HTTPException(status_code=400, detail="invalid reciter")

    cache_key = f"{number}:{reciter or 'text'}"
    if cache_key in _surah_cache:
        return _surah_cache[cache_key]

    reciter_type = _RECITER_BY_ID[reciter]["type"] if reciter else None
    per_ayah = reciter_type == "ayah"

    async with httpx.AsyncClient(timeout=25) as c:
        if per_ayah:
            # Fetch text (uthmani) + audio edition together, aligned by ayah order
            r = await c.get(
                f"{QURAN_BASE}/surah/{number}/editions/quran-uthmani,{reciter}"
            )
            r.raise_for_status()
            editions = r.json().get("data", [])
            text_ed = next(
                (e for e in editions if e.get("edition", {}).get("identifier") == "quran-uthmani"),
                editions[0] if editions else {},
            )
            audio_ed = next(
                (e for e in editions if e.get("edition", {}).get("identifier") == reciter),
                editions[-1] if len(editions) > 1 else {},
            )
            audio_by_num = {
                a.get("numberInSurah"): a.get("audio")
                for a in audio_ed.get("ayahs", [])
            }
            result = {
                "number": text_ed.get("number"),
                "name": text_ed.get("name"),
                "englishName": text_ed.get("englishName"),
                "englishNameTranslation": text_ed.get("englishNameTranslation"),
                "revelationType": text_ed.get("revelationType"),
                "surah_audio": None,
                "ayahs": [
                    {
                        "number": a.get("numberInSurah"),
                        "text": a.get("text"),
                        "audio": audio_by_num.get(a.get("numberInSurah")),
                    }
                    for a in text_ed.get("ayahs", [])
                ],
            }
        else:
            r = await c.get(f"{QURAN_BASE}/surah/{number}/quran-uthmani")
            r.raise_for_status()
            data = r.json().get("data", {})
            surah_audio, timings = None, None
            if reciter_type == "surah":
                surah_audio, timings = await _surah_audio_with_timings(c, reciter, number)
            result = {
                "timings": timings,
                "number": data.get("number"),
                "name": data.get("name"),
                "englishName": data.get("englishName"),
                "englishNameTranslation": data.get("englishNameTranslation"),
                "revelationType": data.get("revelationType"),
                "surah_audio": surah_audio,
                "ayahs": [
                    {"number": a.get("numberInSurah"), "text": a.get("text"), "audio": None}
                    for a in data.get("ayahs", [])
                ],
            }
        if number not in (1, 9) and result.get("ayahs"):
            result["ayahs"][0]["text"] = _strip_leading_bismillah(
                result["ayahs"][0]["text"]
            )
        _surah_cache[cache_key] = result
        return result


app.include_router(api_router)

# Serve the built web app (backend/web) at "/", with SPA fallback to index.html.
WEB_DIR = ROOT_DIR / "web"


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_web(full_path: str):
    if full_path.startswith("api/") or not (WEB_DIR / "index.html").exists():
        raise HTTPException(status_code=404, detail="Not found")
    target = (WEB_DIR / full_path).resolve()
    if WEB_DIR.resolve() in target.parents and target.is_file():
        return FileResponse(target)
    return FileResponse(WEB_DIR / "index.html")


app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    mongo_client.close()
