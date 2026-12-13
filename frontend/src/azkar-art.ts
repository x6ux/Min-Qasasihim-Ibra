// Flat illustrations for the adhkar cards. Put your own image in assets/azkar/ and map it in IMAGES to replace any of them.
const svg = (inner: string, top: string, bottom: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="400" height="560" fill="url(#g)"/>${inner}</svg>`
  );

const stars = (c = "#fff") =>
  [[60, 80, 3], [140, 50, 2], [250, 90, 3], [330, 60, 2], [90, 160, 2], [300, 170, 3], [200, 30, 2], [360, 130, 2]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".8"/>`).join("");
const hills = (a: string, b: string) =>
  `<path d="M0 420 Q100 350 200 400 T400 380 V560 H0Z" fill="${a}"/><path d="M0 470 Q120 420 240 460 T400 450 V560 H0Z" fill="${b}"/>`;
const crescent = (x: number, y: number, r: number, c: string, bg: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x + r * 0.4}" cy="${y - r * 0.15}" r="${r * 0.85}" fill="${bg}"/>`;
const mosque = (c: string) =>
  `<path d="M70 520 V400 h40 V520Z M290 520 V400 h40 V520Z" fill="${c}"/><path d="M90 400 l0 -50 l0 0" stroke="${c}" stroke-width="0"/><path d="M80 400 L90 340 L100 400Z M300 400 L310 340 L320 400Z" fill="${c}"/><path d="M130 520 V430 Q200 330 270 430 V520Z" fill="${c}"/><rect x="198" y="318" width="4" height="22" fill="${c}"/>`;

export const SCENES: Record<string, string> = {
  morning: svg(`<circle cx="200" cy="360" r="120" fill="#FDE68A" opacity=".35"/><circle cx="200" cy="360" r="80" fill="#FCD34D"/>${hills("#B45309", "#78350F")}`, "#FBBF24", "#EA580C"),
  evening: svg(`${stars()}<circle cx="200" cy="380" r="90" fill="#FB923C"/>${hills("#312E81", "#1E1B4B")}`, "#4338CA", "#F472B6"),
  wake: svg(`<g stroke="#FEF3C7" stroke-width="8" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="200" y1="230" x2="${200 + 150 * Math.cos((a * Math.PI) / 180)}" y2="${230 + 150 * Math.sin((a * Math.PI) / 180)}" opacity=".5"/>`).join("")}</g><circle cx="200" cy="230" r="70" fill="#FEF3C7"/>${hills("#16A34A", "#166534")}`, "#7DD3FC", "#FDE68A"),
  prayer: svg(`${stars("#BBF7D0")}${crescent(300, 110, 36, "#FDE68A", "#14532D")}${mosque("#052E16")}`, "#166534", "#14532D"),
  adhan: svg(`${stars("#99F6E4")}${crescent(110, 120, 40, "#FDE68A", "#0F3F3A")}<path d="M270 520 V260 h36 V520Z" fill="#042F2E"/><path d="M262 260 L288 190 L314 260Z" fill="#042F2E"/><rect x="286" y="150" width="4" height="42" fill="#042F2E"/>${mosque("#042F2E")}`, "#115E59", "#0F3F3A"),
  home: svg(`${stars("#FED7AA")}<path d="M110 520 V360 L200 280 L290 360 V520Z" fill="#451A03"/><path d="M95 365 L200 270 L305 365Z" fill="#78350F"/><rect x="170" y="400" width="60" height="120" rx="6" fill="#FBBF24" opacity=".9"/><rect x="125" y="390" width="34" height="34" fill="#FDE68A"/><rect x="241" y="390" width="34" height="34" fill="#FDE68A"/>`, "#7C2D12", "#1C1917"),
  food: svg(`<path d="M80 340 H320 Q320 470 200 470 Q80 470 80 340Z" fill="#FED7AA"/><ellipse cx="200" cy="340" rx="120" ry="22" fill="#9A3412"/>${[[150, 330], [200, 325], [250, 332], [175, 345], [225, 343]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="13" fill="#78350F"/>`).join("")}`, "#EA580C", "#7C2D12"),
  wudu: svg(`${[[120, 150], [210, 110], [290, 190], [160, 250], [250, 290], [110, 340], [300, 380], [200, 400]].map(([x, y]) => `<path d="M${x} ${y - 30} Q${x + 24} ${y + 4} ${x} ${y + 20} Q${x - 24} ${y + 4} ${x} ${y - 30}Z" fill="#E0F2FE" opacity=".75"/>`).join("")}<path d="M0 470 Q100 440 200 470 T400 470 V560 H0Z" fill="#0369A1"/>`, "#38BDF8", "#075985"),
  travel: svg(`<circle cx="310" cy="110" r="40" fill="#FEF9C3"/><path d="M0 400 L110 250 L200 380 L290 240 L400 400Z" fill="#1E3A8A" opacity=".8"/><path d="M0 560 V440 H400 V560Z" fill="#0F172A"/><path d="M200 440 L120 560 H280Z" fill="#334155"/><path d="M200 460 V560" stroke="#FDE68A" stroke-width="4" stroke-dasharray="14 12"/>`, "#60A5FA", "#1D4ED8"),
  distress: svg(`${stars("#FECDD3")}<path d="M200 330 C120 260 130 180 200 215 C270 180 280 260 200 330Z" fill="#FB7185" opacity=".7"/>${hills("#4C0519", "#2A0310")}`, "#9F1239", "#4C0519"),
  istikhara: svg(`${stars("#DDD6FE")}<circle cx="200" cy="270" r="110" fill="none" stroke="#C4B5FD" stroke-width="4" opacity=".6"/><path d="M200 170 L222 270 L200 370 L178 270Z M100 270 L200 248 L300 270 L200 292Z" fill="#EDE9FE" opacity=".85"/>`, "#6D28D9", "#2E1065"),
  misc: svg(`${stars("#FDE68A")}<path d="M200 380 Q130 350 70 370 V250 Q130 230 200 260 Q270 230 330 250 V370 Q270 350 200 380Z" fill="#FEF3C7" opacity=".9"/><path d="M200 260 V380" stroke="#B38A58" stroke-width="3"/>${hills("#14532D", "#052E16")}`, "#3F8F6B", "#0F2A1E"),
};

export const IMAGES: Record<string, any> = {
  // photos supplied by the owner; categories without one fall back to the drawn scenes above
  morning: require("../assets/azkar/morning.jpg"),
  evening: require("../assets/azkar/evening.webp"),
  sleep: require("../assets/azkar/sleep.jpg"), // "Stars in the sky (Unsplash)", CC0, cropped
  prayer: require("../assets/azkar/prayer.jpg"),
  adhan: require("../assets/azkar/adhan.jpg"),
  home: require("../assets/azkar/home.jpg"),
  food: require("../assets/azkar/food.jpg"),
  wudu: require("../assets/azkar/wudu.jpg"),
  travel: require("../assets/azkar/travel.webp"),
  wake: require("../assets/azkar/wake.webp"),
};

export const artFor = (id: string): any => IMAGES[id] ?? { uri: SCENES[id] ?? SCENES.misc };
