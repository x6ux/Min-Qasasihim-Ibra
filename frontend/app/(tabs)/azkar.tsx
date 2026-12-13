import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
  Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@react-native-vector-icons/feather";

import { artFor } from "@/src/azkar-art";
import { AZKAR, AzkarCategory } from "@/src/azkar-data";
import { fonts, radius, spacing, useTheme } from "@/src/theme";

const GOLD = "#B38A58"; // site brandSecondary
const GOLD_SOFT = "rgba(179,138,88,0.28)";

// each card gets a colour that suits its theme (dark blue for sleep, amber for morning, ...)
const ACCENT: Record<string, string> = {
  morning: "#D9A02E", evening: "#7C78E0", sleep: "#2F5FB3", wake: "#4FA3C7", prayer: "#3F9A6E",
  adhan: "#2AA198", home: "#B38A58", food: "#DB7A2E", wudu: "#3B94D9", travel: "#5E8DF0",
  distress: "#C8475F", istikhara: "#8E66D6", misc: "#93AE4B",
};
const accentOf = (id: string) => ACCENT[id] ?? GOLD;
const withAlpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const CARD_BG = "#0A0A0B";
const MUTED = "#8E949B";

const DESC: Record<string, string> = {
  morning: "ما يُقال أول النهار بعد الفجر",
  evening: "ما يُقال آخر النهار بعد العصر",
  sleep: "قبل أن تضع جنبك على الفراش",
  wake: "عند الاستيقاظ من النوم",
  prayer: "بعد السلام من كل صلاة",
  adhan: "عند الأذان ودخول المسجد وخروجه",
  home: "عند الدخول والخروج ولبس الثوب",
  food: "قبل الأكل وبعده",
  wudu: "عند الوضوء ودخول الخلاء",
  travel: "عند السفر وركوب الدابة",
  distress: "عند الهمّ والحزن والكرب",
  istikhara: "عند الحيرة في أمر من الأمور",
  misc: "أدعية جامعة من القرآن والسنة",
};

const softShadow: any = Platform.select({
  web: { boxShadow: "0 8px 28px rgba(0,0,0,0.5)" },
  ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 20 },
  android: { elevation: 6 },
  default: {},
});

/** The one card look used everywhere: dark card, gold hairline border, faint illustration behind. */
function CardFace({ id, art = 0.45, children }: { id: string; art?: number; children: React.ReactNode }) {
  return (
    <View style={[s.face, softShadow, { borderColor: withAlpha(accentOf(id), 0.6) }]}>
      <Image source={artFor(id)} contentFit="cover" style={[StyleSheet.absoluteFill, { opacity: art }]} />
      <LinearGradient
        colors={["rgba(10,10,11,0.45)", "rgba(10,10,11,0.8)", "rgba(10,10,11,0.96)"]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

/** Round arrow for desktop (mouse) users: sits at the side of the cards. */
function NavArrow({ side, onPress, color, testID }: { side: "left" | "right"; onPress: () => void; color: string; testID: string }) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      style={[s.arrow, side === "left" ? { left: 14 } : { right: 14 }, { borderColor: withAlpha(color, 0.5) }]}
    >
      <Feather name={side === "left" ? "chevron-left" : "chevron-right"} size={22} color={color} />
    </Pressable>
  );
}

export default function AzkarTab() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === "web" && width >= 700; // arrows + keyboard only where there is a mouse

  const listRef = useRef<ScrollView>(null);
  const listX = useRef(0);

  const [cat, setCat] = useState<AzkarCategory | null>(null);
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);

  const flip = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);

  const open = (c: AzkarCategory) => {
    setCat(c);
    setIdx(0);
    setDone(false);
  };

  const turn = (swap: () => void) => {
    busy.current = true;
    Animated.timing(flip, { toValue: 1, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      swap();
      Animated.timing(flip, { toValue: 0, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
        busy.current = false;
      });
    });
  };

  const tap = () => {
    if (!cat || done || busy.current) return;
    if (idx < cat.items.length - 1) turn(() => setIdx(idx + 1));
    else turn(() => setDone(true));
  };

  const goPrev = () => {
    if (!cat || busy.current) return;
    if (done) turn(() => setDone(false));
    else if (idx > 0) turn(() => setIdx(idx - 1));
  };

  // keyboard on desktop: right/space = next, left = previous
  const keys = useRef({ tap, goPrev });
  keys.current = { tap, goPrev };
  useEffect(() => {
    if (!desktop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") { e.preventDefault(); keys.current.tap(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); keys.current.goPrev(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [desktop]);

  const rotateY = flip.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] });

  // ---------- the cards, one row ----------
  if (!cat) {
    const gap = spacing.lg;
    const cardW = Math.min(290, width * 0.7);
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={[s.header, { paddingTop: insets.top + spacing.md, borderBottomColor: colors.divider }]}>
          <Text style={[s.title, { color: colors.brandPrimary }]}>الأذكار</Text>
          <Text style={[s.subtitle, { color: colors.muted }]}>اسحب لاختيار البطاقة، ثم اضغط على الذكر للانتقال للتالي</Text>
        </View>
        <View style={{ flex: 1, justifyContent: "center", paddingBottom: 90 }}>
          <ScrollView
            ref={listRef}
            horizontal
            onScroll={(e) => { listX.current = e.nativeEvent.contentOffset.x; }}
            scrollEventThrottle={16}
            style={{ flexGrow: 0 }}
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardW + gap}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, gap }}
          >
            {AZKAR.map((c) => (
              <Pressable key={c.id} testID={`azkar-cat-${c.id}`} onPress={() => open(c)} style={{ width: cardW, height: cardW * 1.5 }}>
                <CardFace id={c.id} art={0.6}>
                  <View style={s.center}>
                    <Feather name={c.icon as any} size={22} color={accentOf(c.id)} />
                    <Text style={s.catTitle}>{c.title}</Text>
                    <Text style={s.catDesc}>{DESC[c.id] ?? ""}</Text>
                  </View>
                  <Text style={[s.catCount, { color: accentOf(c.id) }]}>{c.items.length} أذكار</Text>
                </CardFace>
              </Pressable>
            ))}
          </ScrollView>
          {desktop && (
            <>
              <NavArrow testID="azkar-list-prev" side="left" color={GOLD} onPress={() => listRef.current?.scrollTo({ x: Math.max(0, listX.current - (cardW + gap)), animated: true })} />
              <NavArrow testID="azkar-list-next" side="right" color={GOLD} onPress={() => listRef.current?.scrollTo({ x: listX.current + (cardW + gap), animated: true })} />
            </>
          )}
        </View>
      </View>
    );
  }

  // ---------- one category = one card ----------
  const d = cat.items[idx];
  const total = d.count ?? 1;
  const fontSize = d.text.length > 450 ? 18 : d.text.length > 260 ? 21 : 25;
  const progress = done ? 1 : idx / cat.items.length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[s.sessionHead, { paddingTop: insets.top + spacing.md }]}>
        <Pressable
          testID="azkar-back"
          onPress={() => setCat(null)}
          style={[s.back, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
        >
          <Feather name="chevron-right" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[s.sessionTitle, { color: accentOf(cat.id) }]}>{cat.title}</Text>
          <Text style={[s.progressTxt, { color: colors.muted }]}>{done ? "اكتمل" : `${idx + 1} من ${cat.items.length}`}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <View style={[s.barWrap, { backgroundColor: colors.surfaceTertiary }]}>
        <View style={[s.bar, { width: `${Math.round(progress * 100)}%`, backgroundColor: accentOf(cat.id) }]} />
      </View>

      {desktop && (
        <>
          <NavArrow testID="azkar-prev" side="left" color={accentOf(cat.id)} onPress={goPrev} />
          <NavArrow testID="azkar-next" side="right" color={accentOf(cat.id)} onPress={tap} />
        </>
      )}
      <View style={s.stage}>
        <Animated.View style={{ flex: 1, transform: [{ perspective: 1000 }, { rotateY }] }}>
          {done ? (
            <View testID="azkar-done" style={{ flex: 1 }}>
              <CardFace id={cat.id} art={0.35}>
                <View style={s.center}>
                  <View style={[s.doneIcon, { borderColor: accentOf(cat.id) }]}>
                    <Feather name="check" size={30} color={accentOf(cat.id)} />
                  </View>
                  <Text style={s.doneTitle}>تم، والحمد لله</Text>
                  <Text style={s.note}>تقبّل الله منا ومنكم</Text>
                  <View style={s.actions}>
                    <Pressable testID="azkar-restart" onPress={() => open(cat)} style={[s.btn, s.btnMain, { backgroundColor: accentOf(cat.id) }]}>
                      <Feather name="refresh-cw" size={15} color="#0A0A0B" />
                      <Text style={[s.btnTxt, { color: "#0A0A0B" }]}>إعادة</Text>
                    </Pressable>
                    <Pressable onPress={() => setCat(null)} style={[s.btn, s.btnGhost, { borderColor: withAlpha(accentOf(cat.id), 0.5) }]}>
                      <Text style={[s.btnTxt, { color: "#fff" }]}>البطاقات</Text>
                    </Pressable>
                  </View>
                </View>
              </CardFace>
            </View>
          ) : (
            <Pressable testID="azkar-card" onPress={tap} style={{ flex: 1 }}>
              <CardFace id={cat.id} art={0.35}>
                <ScrollView contentContainerStyle={s.dhikrScroll} showsVerticalScrollIndicator={false}>
                  {d.parts ? (
                    d.parts.map((p, pi) => (
                      <Text key={pi} style={[s.dhikr, { fontSize: 28, lineHeight: 52 }]}>
                        {p.text} <Text style={{ fontSize: 16, color: MUTED }}>({p.count})</Text>
                      </Text>
                    ))
                  ) : (
                    <Text style={[s.dhikr, { fontSize, lineHeight: Math.round(fontSize * 2) }]}>{d.text}</Text>
                  )}
                  {d.note ? <Text style={s.note}>{d.note}</Text> : null}
                </ScrollView>
                {total > 1 ? <Text style={[s.count, { color: accentOf(cat.id) }]}>{total} مرة</Text> : <View style={{ height: spacing.lg }} />}
              </CardFace>
            </Pressable>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1 },
  title: { fontFamily: fonts.displayBold, fontSize: 30, textAlign: "right" },
  subtitle: { fontFamily: fonts.body, fontSize: 13, marginTop: 2, textAlign: "right" },

  face: { flex: 1, borderRadius: 20, backgroundColor: CARD_BG, borderWidth: 1, borderColor: GOLD_SOFT, overflow: "hidden" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.md, padding: spacing.lg },

  catTitle: { fontFamily: fonts.displayBold, fontSize: 28, color: "#fff", textAlign: "center", lineHeight: 42 },
  catDesc: { fontFamily: fonts.body, fontSize: 13, color: MUTED, textAlign: "center", lineHeight: 20 },
  catCount: { fontFamily: fonts.bodySemi, fontSize: 12, color: GOLD, textAlign: "center", paddingBottom: spacing.lg },

  arrow: {
    position: "absolute", top: "50%", marginTop: -22, width: 44, height: 44, borderRadius: 22, borderWidth: 1,
    backgroundColor: "rgba(10,10,11,0.85)", alignItems: "center", justifyContent: "center", zIndex: 10,
  },
  sessionHead: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  back: { width: 40, height: 40, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  sessionTitle: { fontFamily: fonts.displayBold, fontSize: 24, color: GOLD, textAlign: "center" },
  progressTxt: { fontFamily: fonts.body, fontSize: 12, textAlign: "center", marginTop: 2 },
  barWrap: { height: 3, marginHorizontal: spacing.lg, borderRadius: 2 },
  bar: { height: 3, borderRadius: 2, backgroundColor: GOLD },
  stage: { flex: 1, padding: spacing.lg, paddingBottom: 110, maxWidth: 640, width: "100%", alignSelf: "center" },

  dhikrScroll: { flexGrow: 1, padding: spacing.lg, justifyContent: "center", gap: spacing.md },
  dhikr: { fontFamily: fonts.display, color: "#fff", textAlign: "center" },
  note: { fontFamily: fonts.body, fontSize: 12, color: MUTED, textAlign: "center", lineHeight: 20 },
  count: { fontFamily: fonts.bodySemi, fontSize: 14, color: GOLD, textAlign: "center", paddingBottom: spacing.lg, paddingTop: spacing.sm },

  doneIcon: { width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  doneTitle: { fontFamily: fonts.displayBold, fontSize: 30, color: "#fff", textAlign: "center" },
  actions: { flexDirection: "row-reverse", gap: spacing.md, marginTop: spacing.sm },
  btn: { flexDirection: "row-reverse", alignItems: "center", gap: 6, height: 42, paddingHorizontal: spacing.xl, borderRadius: 999 },
  btnMain: { backgroundColor: GOLD },
  btnGhost: { borderWidth: 1, borderColor: GOLD_SOFT },
  btnTxt: { fontFamily: fonts.bodyBold, fontSize: 14 },
});
