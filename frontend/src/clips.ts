// Video for each prophet's page.
// 1) Six prophets map to time ranges of one video ("شرح جميع معجزات الانبياء في 15 دقيقة", Bendia).
// 2) The rest map to a YouTube story video each. All are embedded from YouTube (not copied).
export const CLIPS_VIDEO_ID = "2B7BRVGVmss";
export const CLIPS_VIDEO_URL = `https://www.youtube.com/watch?v=${CLIPS_VIDEO_ID}`;

export type Clip = { prophetId: string; start: number; end: number };

export const CLIPS: Clip[] = [
  { prophetId: "nuh", start: 0, end: 113 },
  { prophetId: "salih", start: 113, end: 233 },
  { prophetId: "ibrahim", start: 233, end: 341 },
  { prophetId: "musa", start: 341, end: 561 },
  { prophetId: "dawud", start: 561, end: 700 },
  { prophetId: "sulayman", start: 700, end: 922 },
];

const YOUSEF = "Yousef Elkott (يوسف القط)";
// prophetId -> [videoId, channel]
const OTHER: Record<string, [string, string]> = {
  adam: ["jFn4yVoICmM", YOUSEF],
  idris: ["NWFO50pLzMg", YOUSEF],
  hud: ["iR30RQ0nvtA", YOUSEF],
  lut: ["n3DJLxkuSb4", YOUSEF],
  ismail: ["C6nKADcxTi4", "نفحات - Nafahat"],
  ishaq: ["scejhLdXH_k", YOUSEF],
  yaqub: ["OKX2w-AJ0KE", YOUSEF],
  yusuf: ["OKX2w-AJ0KE", YOUSEF],
  ayyub: ["1OGrbYzIkHw", YOUSEF],
  shuayb: ["T3IasV7FtPA", YOUSEF],
  harun: ["Q6fp-YK0okU", "الوجه المُشرق - Bright Face"],
  dhulkifl: ["uap6OpUxxBg", "وثائقي من البداية للنهاية"],
  ilyas: ["S5gxSF8QWnY", YOUSEF],
  alyasa: ["S5gxSF8QWnY", YOUSEF],
  yunus: ["8aG9rwZTVwM", YOUSEF],
  zakariya: ["8BnZeRy8W_M", YOUSEF],
  yahya: ["YoW1PPy9vMA", "دروس الشيخ نبيل العوضي"],
  isa: ["rSliu-Z9JtQ", YOUSEF],
  muhammad: ["GLW0vl8mkW0", "عمر عبدالرحمن | Omar Abdulrahman"],
};

export const clipEmbedUrl = (c: Clip) =>
  `https://www.youtube.com/embed/${CLIPS_VIDEO_ID}?start=${c.start}&end=${c.end}&rel=0&playsinline=1`;

/** Embed url + channel credit for a prophet's page (null if none). */
export function videoFor(prophetId: string): { url: string; channel: string; credit: string } | null {
  const c = CLIPS.find((x) => x.prophetId === prophetId);
  if (c) {
    return {
      url: clipEmbedUrl(c),
      channel: "Bendia",
      credit: "المقطع من فيديو «شرح جميع معجزات الأنبياء في 15 دقيقة» لقناة Bendia على يوتيوب، وهو للتثقيف العام وقد يبسّط بعض المعلومات.",
    };
  }
  const o = OTHER[prophetId];
  if (!o) return null;
  return {
    url: `https://www.youtube.com/embed/${o[0]}?rel=0&playsinline=1`,
    channel: o[1],
    credit: `الفيديو من قناة ${o[1]} على يوتيوب. هو للتثقيف العام، ويُرجع في تفاصيل القصة إلى القرآن والمصادر الموثوقة.`,
  };
}

export const fmtClipTime = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
