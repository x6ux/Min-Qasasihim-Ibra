import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@react-native-vector-icons/feather";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { api, PrayerTimings } from "@/src/api";
import {
  fonts,
  makeStyles,
  radius,
  setThemePref,
  spacing,
  useTheme,
} from "@/src/theme";

const HERO_IMG =
  "https://images.unsplash.com/photo-1772289935653-f5a7950205cf?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODF8MHwxfHNlYXJjaHwzfHxEZXNlcnQlMjBtb3VudGFpbnMlMjBzdGFycnklMjBza3klMjBjYWxtJTIwbGFuZHNjYXBlfGVufDB8fHx8MTc5MDYyODY3OXww&ixlib=rb-4.1.0&q=85";

const KIDS_IMG =
  "https://images.unsplash.com/photo-1657260745787-25e32c977056?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzN8MHwxfHNlYXJjaHwyfHxJc2xhbWljJTIwZ2VvbWV0cmljJTIwcGF0dGVybiUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzkwNjI4Njc1fDA&ixlib=rb-4.1.0&q=85";

const PRAYER_LABELS: Record<keyof PrayerTimings, string> = {
  Fajr: "الفجر", Sunrise: "الشروق", Dhuhr: "الظهر",
  Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء",
};
const HOME_LOCATION_KEY = "qisas_last_location";
const RATING_PROMPT_KEY = "qisas_rating_prompt_shown";

function toMinutes(hhmm: string): number {
  const [h, m] = (hhmm || "").split(":").map((x) => parseInt(x, 10));
  return (h || 0) * 60 + (m || 0);
}

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function fmtCountdown(mins: number): string {
  if (mins < 0) mins = 0;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} س ${m} د` : `${m} دقيقة`;
}

function usePrayerCard() {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HOME_LOCATION_KEY);
        if (raw) {
          const c = JSON.parse(raw);
          if (c && typeof c.latitude === "number") {
            setCoords(c);
            return;
          }
        }
      } catch {}
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.granted) {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Lowest,
          });
          const c = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          setCoords(c);
          try { await AsyncStorage.setItem(HOME_LOCATION_KEY, JSON.stringify(c)); } catch {}
        }
      } catch {}
    })();
    const id = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const q = useQuery({
    queryKey: ["home-prayer-times", coords?.latitude, coords?.longitude],
    queryFn: () => api.prayerTimes(coords!.latitude, coords!.longitude),
    enabled: !!coords,
    staleTime: 1000 * 60 * 30,
  });

  const next = useMemo(() => {
    if (!q.data?.timings) return null;
    const t = q.data.timings;
    const now = nowMinutes();
    const order: (keyof PrayerTimings)[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    for (const k of order) {
      const m = toMinutes(t[k]);
      if (m > now) return { key: k, time: t[k], remaining: m - now };
    }
    const fajr = toMinutes(t.Fajr);
    return { key: "Fajr" as const, time: t.Fajr, remaining: 24 * 60 - now + fajr };
  }, [q.data]);

  return next;
}

function StarRow({ value, size = 16, color }: { value: number; size?: number; color: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Feather
          key={i}
          name="star"
          size={size}
          color={color}
          style={{ opacity: i <= Math.round(value) ? 1 : 0.25 }}
        />
      ))}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  moonLogo: {
    width: 52, height: 52, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: colors.brandSecondary,
  },
  appTitle: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.brandPrimary, textAlign: "right" },
  appSubtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2, textAlign: "right" },
  headerBtns: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  iconBtn: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  hero: {
    marginHorizontal: spacing.lg, height: 240, borderRadius: radius.lg,
    overflow: "hidden", justifyContent: "flex-end",
  },
  heroContent: { padding: spacing.lg },
  heroBadge: {
    alignSelf: "flex-start", color: colors.brandSecondary,
    fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1,
    marginBottom: spacing.sm, textTransform: "uppercase" as const,
  },
  heroTitle: { fontFamily: fonts.displayBold, fontSize: 30, color: "#FDFBF7", textAlign: "right" },
  heroSummary: { fontFamily: fonts.body, fontSize: 14, color: "#F0EAD8", marginTop: spacing.xs, textAlign: "right", lineHeight: 22 },
  heroCta: {
    marginTop: spacing.md, flexDirection: "row", alignItems: "center", gap: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(253,251,247,0.15)",
    borderColor: "rgba(253,251,247,0.3)", borderWidth: 1,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill,
  },
  heroCtaText: { color: "#FDFBF7", fontFamily: fonts.bodySemi, fontSize: 13 },
  
  // --- تمت إضافة ستايلات قسم الصلاة المفقودة هنا ---
  prayerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSecondary,
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  prayerIconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  prayerCardTitle: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, textAlign: "right" },
  prayerCardName: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.onSurface, textAlign: "right" },
  prayerCardSub: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brandSecondary, textAlign: "right", marginTop: 4 },
  prayerCardArrow: { padding: spacing.xs, opacity: 0.5 },
  // --------------------------------------------------

  quickRow: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  quick: {
    flex: 1,
    height: 110,
    borderRadius: radius.lg,
    overflow: "hidden",
    justifyContent: "space-between",
    padding: spacing.md,
  },
  quickQuran: { backgroundColor: colors.brandPrimary },
  quickBookmarks: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickIconLight: {
    width: 34, height: 34, borderRadius: radius.pill,
    backgroundColor: "rgba(253,251,247,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  quickIconDark: {
    width: 34, height: 34, borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  quickTitleOn: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.onBrand, textAlign: "right" },
  quickTitleOff: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.onSurface, textAlign: "right" },
  quickSubOn: { fontFamily: fonts.body, fontSize: 11, color: "rgba(253,251,247,0.75)", marginTop: 2, textAlign: "right" },
  quickSubOff: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, marginTop: 2, textAlign: "right" },
  section: { paddingHorizontal: spacing.lg, marginTop: spacing.xl },
  sectionTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.onSurface, marginBottom: spacing.md, textAlign: "right" },
  miracleCard: {
    flexDirection: "row", gap: spacing.md,
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.md,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  miracleIcon: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
  },
  miracleTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.brandPrimary, textAlign: "right" },
  miracleText: { fontFamily: fonts.body, fontSize: 14, color: colors.onSurfaceSecondary, marginTop: spacing.xs, lineHeight: 24, textAlign: "right" },
  miracleLink: { marginTop: spacing.sm, alignSelf: "flex-end" },
  miracleLinkText: { fontFamily: fonts.bodySemi, color: colors.brandPrimary, fontSize: 13 },
  copyrightText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.muted,
    textAlign: "center",
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    opacity: 0.7,
  },
  pCard: {
    width: 140, height: 160, borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, justifyContent: "space-between", flexShrink: 0,
  },
  pCardBadge: {
    width: 32, height: 32, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center",
  },
  pCardOrder: { color: colors.onBrand, fontFamily: fonts.bodyBold, fontSize: 13 },
  pCardName: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.onSurface, textAlign: "right" },
  pCardEra: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: "right" },
  kidsCta: {
    marginHorizontal: spacing.lg, marginTop: spacing.xl, height: 150,
    borderRadius: radius.lg, overflow: "hidden", justifyContent: "flex-end",
  },
  kidsTitle: { fontFamily: fonts.displayBold, fontSize: 26, color: "#FDFBF7", textAlign: "right" },
  kidsText: { fontFamily: fonts.body, fontSize: 13, color: "#F0EAD8", marginTop: 2, textAlign: "right" },
  kidsCtaBtn: {
    alignSelf: "flex-start", marginTop: spacing.md, backgroundColor: colors.brandSecondary,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill,
  },
  kidsCtaText: { fontFamily: fonts.bodyBold, color: colors.onBrandSecondary, fontSize: 13 },

  // --- Ratings ---
  ratingCard: {
    marginHorizontal: spacing.lg,
    alignSelf: "center",          // يوسّط البطاقة على الشاشات العريضة
    width: "100%",
    maxWidth: 560,                // يمنع التمدد الزايد
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  ratingTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",     // كل المحتوى بالنص بدل ما يتفرق
    gap: spacing.xl,
    paddingBottom: spacing.lg,
  },
  ratingAvgBox: { alignItems: "center", minWidth: 96 },
  ratingAvgNum: {
    fontFamily: fonts.displayBold,
    fontSize: 52,
    color: colors.brandPrimary,
    lineHeight: 58,
  },
  ratingCount: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
    textAlign: "center",
  },
  ratingRightCol: { alignItems: "center", gap: spacing.sm },
  ratingCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.brandSecondary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    minWidth: 160,
    marginTop: spacing.xs,
  },
  ratingCtaText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.onBrandSecondary,
  },

  // --- Reviews ---
  reviewItem: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    gap: 6,
  },
  reviewHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",  // الاسم والنجوم جنب بعض
    gap: spacing.sm,
  },
  reviewName: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.onSurface,
    textAlign: "right",
  },
  reviewComment: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.onSurfaceSecondary,
    textAlign: "right",
    lineHeight: 22,
  },
  emptyReview: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
  },
  allRatingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.lg,
    marginTop: spacing.lg,
  },
  allRatingsText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.brandPrimary },


  // --- Rating modal ---
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  modalTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 22,
    color: colors.onSurface,
    textAlign: "center",
  },
  modalSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  starPickRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  input: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.onSurface,
    textAlign: "right",
    marginBottom: spacing.md,
    minHeight: 48,
  },
  modalBtns: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  modalSubmit: {
    flex: 1,
    height: 50,
    backgroundColor: colors.brandPrimary,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSubmitText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.onBrand },
  modalSkip: {
    height: 50,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSkipText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.muted },
}));
export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const isDark = scheme === "dark";
  const nextPrayer = usePrayerCard();
  const queryClient = useQueryClient();

  const storyQ = useQuery({ queryKey: ["story-of-day"], queryFn: api.storyOfDay });
  const miracleQ = useQuery({ queryKey: ["miracle-of-day"], queryFn: api.miracleOfDay });
  const chronoQ = useQuery({
    queryKey: ["prophets", "chrono"],
    queryFn: () => api.listProphets("chrono"),
  });
  const ratingsQ = useQuery({ queryKey: ["ratings"], queryFn: api.getRatings });

  // Rating popup state
  const [ratingModal, setRatingModal] = useState(false);
  const [rName, setRName] = useState("");
  const [rStars, setRStars] = useState(0);
  const [rComment, setRComment] = useState("");

  const openRatingModal = () => {
    setRName("");
    setRStars(0);
    setRComment("");
    setRatingModal(true);
  };

  // Auto-show once after 30 seconds
 useEffect(() => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancelled = false;
  (async () => {
    try {
      const shown = await AsyncStorage.getItem(RATING_PROMPT_KEY);
      if (shown) return;
    } catch {}
    if (cancelled) return;
    timer = setTimeout(openRatingModal, 30000);
  })();
  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
}, []);

  const submitMutation = useMutation({
    mutationFn: () => api.submitRating(rName.trim(), rStars, rComment.trim()),
    onSuccess: () => {
      AsyncStorage.setItem(RATING_PROMPT_KEY, "1").catch(() => {}); // rated: never auto-prompt again
      setRatingModal(false);
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
    },
  });

  const canSubmit = rName.trim().length > 0 && rStars > 0 && !submitMutation.isPending;

  const toggleTheme = () => setThemePref(isDark ? "light" : "dark");

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View>
              <Text style={styles.appTitle}>من قصصهم عبرة</Text>
              <Text style={styles.appSubtitle}>سِيَر المرسلين والمصحف الشريف</Text>
            </View>
          </View>

          <View style={styles.headerBtns}>
            <Pressable
              testID="home-bookmarks-btn"
              onPress={() => router.push("/bookmarks")}
              style={styles.iconBtn}
            >
              <Feather name="bookmark" size={18} color={colors.brandSecondary} />
            </Pressable>
            <Pressable
              testID="home-theme-toggle"
              onPress={toggleTheme}
              style={styles.iconBtn}
            >
              <Feather
                name={isDark ? "sun" : "moon"}
                size={18}
                color={colors.brandSecondary}
              />
            </Pressable>
          </View>
        </View>

        <Pressable
          testID="hero-story-of-day"
          onPress={() => storyQ.data && router.push(`/story/${storyQ.data.id}`)}
          style={styles.hero}
        >
          <Image source={{ uri: HERO_IMG }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={["rgba(0,0,0,0.1)", "rgba(0,0,0,0.9)"]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroContent}>
            <Text style={styles.heroBadge}>قصة اليوم</Text>
            {storyQ.isLoading ? (
              <ActivityIndicator color={colors.brandSecondary} />
            ) : (
              <>
                <Text style={styles.heroTitle}>{storyQ.data?.name_ar}</Text>
                <Text style={styles.heroSummary} numberOfLines={2}>{storyQ.data?.summary}</Text>
                <View style={styles.heroCta}>
                  <Text style={styles.heroCtaText}>اقرأ القصة</Text>
                  <Feather name="chevron-left" size={16} color="#FDFBF7" />
                </View>
              </>
            )}
          </View>
        </Pressable>

        <Pressable
          testID="home-prayer-card"
          onPress={() => router.push("/prayer")}
          style={[styles.prayerCard, { marginTop: spacing.lg }]}
        >
          <View style={styles.prayerIconCircle}>
            <Feather name="clock" size={22} color={colors.brandSecondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.prayerCardTitle}>الصلاة القادمة</Text>
            {nextPrayer ? (
              <>
                <Text style={styles.prayerCardName}>
                  {PRAYER_LABELS[nextPrayer.key]} · {nextPrayer.time}
                </Text>
                <Text style={styles.prayerCardSub}>
                  متبقي {fmtCountdown(nextPrayer.remaining)}
                </Text>
              </>
            ) : (
              <Text style={styles.prayerCardSub}>
                فعّل الموقع لعرض المواقيت والأذان
              </Text>
            )}
          </View>
          <View style={styles.prayerCardArrow}>
            <Feather name="chevron-left" size={16} color={colors.onSurface} />
          </View>
        </Pressable>

        <View style={styles.quickRow}>
          <Pressable
            testID="home-quran-cta"
            onPress={() => router.push("/(tabs)/quran")}
            style={[styles.quick, styles.quickQuran]}
          >
            <View style={styles.quickIconLight}>
              <Feather name="book" size={18} color={colors.onBrand} />
            </View>
            <View>
              <Text style={styles.quickTitleOn}>المصحف</Text>
              <Text style={styles.quickSubOn}>114 سورة بالرسم العثماني</Text>
            </View>
          </Pressable>
          <Pressable
            testID="home-prophets-cta"
            onPress={() => router.push("/(tabs)/stories")}
            style={[styles.quick, styles.quickBookmarks]}
          >
            <View style={styles.quickIconDark}>
              <Feather name="book-open" size={18} color={colors.brandSecondary} />
            </View>
            <View>
              <Text style={styles.quickTitleOff}>الأنبياء</Text>
              <Text style={styles.quickSubOff}>25 نبيًا وقصصهم</Text>
            </View>
          </Pressable>
        </View>

        <Pressable
          testID="home-clips-card"
          onPress={() => router.push("/clips" as any)}
          style={[styles.prayerCard, { marginTop: spacing.lg }]}
        >
          <View style={styles.prayerIconCircle}>
            <Feather name="play-circle" size={22} color={colors.brandSecondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.prayerCardTitle}>معجزات الأنبياء</Text>
            <Text style={styles.prayerCardSub}>مقاطع نوح وصالح وإبراهيم وموسى وداود وسليمان</Text>
          </View>
          <View style={styles.prayerCardArrow}>
            <Feather name="chevron-left" size={16} color={colors.onSurface} />
          </View>
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>معجزة اليوم</Text>
          <View style={styles.miracleCard} testID="miracle-of-day-card">
            {miracleQ.isLoading ? (
              <ActivityIndicator color={colors.brandPrimary} />
            ) : (
              <>
                <View style={styles.miracleIcon}>
                  <Feather name="star" size={20} color={colors.brandSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.miracleTitle}>{miracleQ.data?.title}</Text>
                  <Text style={styles.miracleText}>{miracleQ.data?.text}</Text>
                  <Pressable
                    onPress={() => miracleQ.data && router.push(`/story/${miracleQ.data.prophet_id}`)}
                    style={styles.miracleLink}
                  >
                    <Text style={styles.miracleLinkText}>إلى قصة {miracleQ.data?.prophet_name}</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>

        <View style={[styles.section, { paddingHorizontal: 0 }]}>
          <Text style={[styles.sectionTitle, { paddingHorizontal: spacing.lg }]}>تصفّح الأنبياء</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          >
            {(chronoQ.data ?? []).slice(0, 10).map((p) => (
              <Pressable
                key={p.id}
                testID={`home-prophet-${p.id}`}
                onPress={() => router.push(`/story/${p.id}`)}
                style={styles.pCard}
              >
                <View style={styles.pCardBadge}>
                  <Text style={styles.pCardOrder}>{p.order}</Text>
                </View>
                <Text style={styles.pCardName}>{p.name_short}</Text>
                <Text style={styles.pCardEra} numberOfLines={1}>{p.era}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {}
        <Pressable
          testID="home-kids-cta"
          onPress={() => router.push("/(tabs)/kids")}
          style={styles.kidsCta}
        >
          <Image source={{ uri: KIDS_IMG }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={["rgba(179,138,88,0.25)", "rgba(0,0,0,0.85)"]} style={StyleSheet.absoluteFill} />
          <View style={{ padding: spacing.lg }}>
            <Text style={styles.kidsTitle}>قسم الأطفال</Text>
            <Text style={styles.kidsText}>قصص مبسّطة وأسئلة تفاعلية</Text>
            <View style={styles.kidsCtaBtn}>
              <Text style={styles.kidsCtaText}>ادخل الآن</Text>
            </View>
          </View>
        </Pressable>

        {/* ----- تقييمات الناس ----- */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>تقييمات المستخدمين</Text>
          <View style={styles.ratingCard} testID="ratings-card">
            <View style={styles.ratingTop}>
              <View style={styles.ratingRightCol}>
                <StarRow value={ratingsQ.data?.average ?? 0} size={20} color={colors.brandSecondary} />
                <Pressable
                  testID="open-rating-modal"
                  onPress={openRatingModal}
                  style={styles.ratingCtaBtn}
                >
                  <Feather name="edit-3" size={14} color={colors.onBrandSecondary} />
                  <Text style={styles.ratingCtaText}>قيّم التطبيق</Text>
                </Pressable>
              </View>
              <View style={styles.ratingAvgBox}>
                <Text style={styles.ratingAvgNum}>{(ratingsQ.data?.average ?? 0).toFixed(1)}</Text>
                <Text style={styles.ratingCount}>{ratingsQ.data?.count ?? 0} تقييم</Text>
              </View>
            </View>

            {(ratingsQ.data?.items?.length ?? 0) === 0 ? (
              <Text style={styles.emptyReview}>رايك يهمنا ❤️</Text>
            ) : (
              (ratingsQ.data?.items ?? []).slice(0, 5).map((rv, idx) => (
                <View key={idx} style={styles.reviewItem}>
                  <View style={styles.reviewHead}>
                    <StarRow value={rv.stars} size={13} color={colors.brandSecondary} />
                    <Text style={styles.reviewName}>{rv.name}</Text>
                  </View>
                  {rv.comment ? (
                    <Text style={styles.reviewComment}>{rv.comment}</Text>
                  ) : null}
                </View>
              ))
            )}

            {(ratingsQ.data?.count ?? 0) > 5 && (
              <Pressable
                testID="view-all-ratings"
                onPress={() => router.push("/ratings")}
                style={styles.allRatingsBtn}
              >
                <Text style={styles.allRatingsText}>
                  عرض كل التقييمات ({ratingsQ.data?.count ?? 0})
                </Text>
                <Feather name="chevron-left" size={18} color={colors.brandPrimary} />
              </Pressable>
            )}
          </View>
        </View>

        {/* ----- الحقوق في نهاية الصفحة ----- */}
        <Pressable onPress={() => router.push("/about")}>
          <Text style={styles.copyrightText}>
            © {new Date().getFullYear()} Made By Team Click to See The Team
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={ratingModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRatingModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard} testID="rating-modal">
              <Text style={styles.modalTitle}>قيّم تجربتك</Text>
              <Text style={styles.modalSub}>رأيك يهمنا، شاركنا تقييمك للتطبيق</Text>

              <View style={styles.starPickRow}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Pressable
                    key={i}
                    testID={`rating-star-${i}`}
                    onPress={() => setRStars(i)}
                    hitSlop={8}
                  >
                    <Feather
                      name="star"
                      size={38}
                      color={colors.brandSecondary}
                      style={{ opacity: i <= rStars ? 1 : 0.25 }}
                    />
                  </Pressable>
                ))}
              </View>

              <TextInput
                testID="rating-name-input"
                style={styles.input}
                placeholder="اسمك"
                placeholderTextColor={colors.muted}
                value={rName}
                onChangeText={setRName}
                maxLength={40}
              />
              <TextInput
                testID="rating-comment-input"
                style={[styles.input, { height: 90, textAlignVertical: "top" }]}
                placeholder="تعليقك (اختياري)"
                placeholderTextColor={colors.muted}
                value={rComment}
                onChangeText={setRComment}
                multiline
                maxLength={300}
              />

              <View style={styles.modalBtns}>
                <Pressable
                  testID="rating-submit-btn"
                  disabled={!canSubmit}
                  onPress={() => submitMutation.mutate()}
                  style={[styles.modalSubmit, { opacity: canSubmit ? 1 : 0.5 }]}
                >
                  {submitMutation.isPending ? (
                    <ActivityIndicator color={colors.onBrand} />
                  ) : (
                    <Text style={styles.modalSubmitText}>إرسال التقييم</Text>
                  )}
                </Pressable>
                <Pressable
                  testID="rating-skip-btn"
                  onPress={() => setRatingModal(false)}
                  style={styles.modalSkip}
                >
                  <Text style={styles.modalSkipText}>لاحقًا</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}