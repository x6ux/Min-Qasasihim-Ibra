const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";

export const API_BASE = `${BASE}/api`;

export type Prophet = {
  id: string;
  name_ar: string;
  name_short: string;
  era: string;
  order: number;
  location: string;
  summary: string;
};

export type ProphetDetail = Prophet & {
  story: string;
  miracles: string[];
  lessons: string[];
  youtube_query: string;
  kids_story: string;
};

export type MiracleOfDay = {
  prophet_id: string;
  prophet_name: string;
  title: string;
  text: string;
  date: string;
};

export type Quiz = {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type LevelQuestion = {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  tier: string;
};

export type LevelResponse = {
  level: number;
  total_levels: number;
  questions: LevelQuestion[];
};

export type LevelProgress = {
  device_id: string;
  current_level: number;
  total_levels: number;
  total_stars: number;
  levels: Record<string, { stars: number; correct: number; completed_at?: string }>;
};

export type Surah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
};

export type SurahDetail = Surah & {
  surah_audio?: string | null;
  /** ayah number -> [fromMs, toMs] inside surah_audio (exact, when available) */
  timings?: Record<string, [number, number]> | null;
  ayahs: { number: number; text: string; audio?: string | null }[];
};

export type Reciter = { id: string; name: string; type: "ayah" | "surah" };

export type RatingItem = {
  name: string;
  stars: number;
  comment: string;
  created_at: string;
};

export type RatingSummary = {
  average: number;
  count: number;
  items: RatingItem[];
};

export type PrayerTimings = {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
};

export type PrayerResponse = {
  timings: PrayerTimings;
  hijri: string;
  hijri_month_ar: string;
  timezone: string;
  method_name: string;
  adhan_url: string;
};

export const ADHAN_URL = "https://www.islamcan.com/audio/adhan/azan2.mp3";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function post<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const api = {
  listProphets: (sort: "chrono" | "alpha") =>
    get<Prophet[]>(`/prophets?sort=${sort}`),
  getProphet: (id: string) => get<ProphetDetail>(`/prophets/${id}`),
  miracleOfDay: () => get<MiracleOfDay>(`/miracle-of-the-day`),
  storyOfDay: () => get<Prophet>(`/story-of-the-day`),
  quizzes: () => get<Quiz[]>(`/kids/quizzes`),
  kidsStories: () =>
    get<{ id: string; name_ar: string; name_short: string; kids_story: string }[]>(
      `/kids/stories`,
    ),
  ttsGenerate: (text: string, voice = "onyx", speed = 0.95) =>
    post<{ audio_url: string; cached: boolean }>(`/tts/generate`, { text, voice, speed }),
  bookmarks: (deviceId: string) =>
    get<{ device_id: string; prophet_id: string; created_at: string }[]>(
      `/bookmarks?device_id=${deviceId}`,
    ),
  addBookmark: (deviceId: string, prophetId: string) =>
    post(`/bookmarks`, { device_id: deviceId, prophet_id: prophetId }),
  removeBookmark: async (deviceId: string, prophetId: string) => {
    await fetch(
      `${API_BASE}/bookmarks?device_id=${deviceId}&prophet_id=${prophetId}`,
      { method: "DELETE" },
    );
  },
  listSurahs: () => get<Surah[]>(`/quran/surahs`),
  getSurah: (n: number, reciter?: string) =>
    get<SurahDetail>(`/quran/surah/${n}${reciter ? `?reciter=${reciter}` : ""}`),
  listReciters: () => get<Reciter[]>(`/quran/reciters`),
  getLevel: (n: number) => get<LevelResponse>(`/kids/level/${n}`),
  getKidsProgress: (deviceId: string) =>
    get<LevelProgress>(`/kids/progress?device_id=${deviceId}`),
  completeLevel: (deviceId: string, level: number, correct: number) =>
    post<{ passed: boolean; stars: number; current_level: number }>(
      `/kids/level/complete`,
      { device_id: deviceId, level, correct },
    ),
  getRatings: () => get<RatingSummary>(`/ratings`),
  getAllRatings: () => get<RatingSummary>(`/ratings?limit=500`),
  prayerTimes: (lat: number, lng: number) =>
    get<PrayerResponse>(`/prayer-times?lat=${lat}&lng=${lng}`),
  submitRating: (name: string, stars: number, comment: string) =>
    post<RatingItem>(`/ratings`, { name, stars, comment }),
};

export function absAudioUrl(path: string) {
  return path.startsWith("http") ? path : `${BASE}${path}`;
  
}
export function youtubeSearchUrl(query: string) {
  const q = encodeURIComponent(query);
  return `https://m.youtube.com/results?search_query=${q}`;
}