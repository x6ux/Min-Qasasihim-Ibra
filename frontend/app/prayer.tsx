import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@react-native-vector-icons/feather";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ADHAN_URL, api, PrayerTimings } from "@/src/api";
import { audioStore, useAudioState } from "@/src/audio-store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const PRAYER_ORDER: (keyof PrayerTimings)[] = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
const PRAYER_LABELS: Record<keyof PrayerTimings, string> = {
  Fajr: "الفجر", Sunrise: "الشروق", Dhuhr: "الظهر",
  Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء",
};
const PRAYER_ICONS: Record<keyof PrayerTimings, string> = {
  Fajr: "sunrise", Sunrise: "sun", Dhuhr: "sun",
  Asr: "cloud", Maghrib: "sunset", Isha: "moon",
};
const ADHAN_KEYS: (keyof PrayerTimings)[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const LOCATION_KEY = "qisas_last_location";

function toMinutes(hhmm: string): number {
  const [h, m] = (hhmm || "").split(":").map((x) => parseInt(x, 10));
  return (h || 0) * 60 + (m || 0);
}
function nowMinutes() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
function fmtCountdown(mins: number): string {
  if (mins < 0) mins = 0;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} س ${m} د` : `${m} دقيقة`;
}

const useStyles = makeStyles((colors) => ({
  header: {
    flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  back: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  headerMid: { flex: 1, alignItems: "center" },
  title: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.brandPrimary },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  countdownCard: {
    margin: spacing.lg, padding: spacing.xl,
    borderRadius: radius.lg, backgroundColor: colors.brandPrimary,
    alignItems: "center", gap: spacing.sm,
  },
  countdownLabel: {
    fontFamily: fonts.bodyBold, fontSize: 12, color: colors.brandSecondary,
    letterSpacing: 1, textTransform: "uppercase" as const,
  },
  countdownName: { fontFamily: fonts.displayBold, fontSize: 40, color: colors.onBrand },
  countdownTime: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.brandSecondary, marginTop: 4 },
  countdownRemaining: { fontFamily: fonts.body, fontSize: 15, color: "#F0EAD8", marginTop: spacing.sm },
  prayerRow: {
    flexDirection: "row-reverse", alignItems: "center", gap: spacing.md,
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  prayerRowActive: { borderColor: colors.brandSecondary, backgroundColor: colors.brandTertiary },
  prayerIcon: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
  },
  prayerIconActive: { backgroundColor: colors.brandSecondary },
  prayerName: { flex: 1, fontFamily: fonts.displayBold, fontSize: 22, color: colors.onSurface, textAlign: "right" },
  prayerTime: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.brandPrimary },
  section: { paddingHorizontal: spacing.lg },
  sectionLabel: {
    fontFamily: fonts.bodyBold, fontSize: 12, color: colors.muted,
    letterSpacing: 1, marginTop: spacing.md, marginBottom: spacing.sm,
    textAlign: "right", textTransform: "uppercase" as const,
  },
  locationCard: {
    marginHorizontal: spacing.lg, marginTop: spacing.md, padding: spacing.md,
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    flexDirection: "row-reverse", alignItems: "center", gap: spacing.md,
  },
  locationText: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceSecondary, textAlign: "right" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xxl, gap: spacing.md },
  errorTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.onSurface, textAlign: "center" },
  errorText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: "center", lineHeight: 22 },
  cta: { marginTop: spacing.md, backgroundColor: colors.brandPrimary,
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.pill },
  ctaTxt: { color: colors.onBrand, fontFamily: fonts.bodyBold },
  secondaryBtn: { marginTop: spacing.sm, backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.border },
  secondaryTxt: { color: colors.onSurface, fontFamily: fonts.bodySemi },
  adhanBar: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md,
    marginHorizontal: spacing.lg, marginTop: spacing.md, borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
  },
  adhanTxt: { flex: 1, fontFamily: fonts.body, color: colors.onBrandTertiary, fontSize: 13, textAlign: "right" },
  playBtn: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    alignItems: "center", justifyContent: "center",
  },
}));

export default function PrayerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const audio = useAudioState();

  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [status, setStatus] = useState<"idle" | "requesting" | "granted" | "denied" | "unavailable">("idle");
  const [tick, setTick] = useState(0);
  const playedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(LOCATION_KEY);
        if (raw) {
          const c = JSON.parse(raw);
          if (c && typeof c.latitude === "number") setCoords(c);
        }
      } catch {}
    })();
    requestLocation();
  }, []);

  const requestLocation = useCallback(async () => {
    setStatus("requesting");
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) { setStatus("denied"); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const c = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setCoords(c);
      setStatus("granted");
      try { await AsyncStorage.setItem(LOCATION_KEY, JSON.stringify(c)); } catch {}
    } catch {
      setStatus("unavailable");
    }
  }, []);

  const timesQ = useQuery({
    queryKey: ["prayer-times", coords?.latitude, coords?.longitude],
    queryFn: () => api.prayerTimes(coords!.latitude, coords!.longitude),
    enabled: !!coords,
    staleTime: 1000 * 60 * 60,
  });

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const timings = timesQ.data?.timings;

  const { nextKey, nextMinutesUntil } = useMemo(() => {
    if (!timings) return { nextKey: null as null | keyof PrayerTimings, nextMinutesUntil: 0 };
    const now = nowMinutes();
    for (const k of ADHAN_KEYS) {
      const m = toMinutes(timings[k] || "00:00");
      if (m > now) return { nextKey: k, nextMinutesUntil: m - now };
    }
    const fajr = toMinutes(timings.Fajr || "00:00");
    return { nextKey: "Fajr" as keyof PrayerTimings, nextMinutesUntil: 24 * 60 - now + fajr };
  }, [timings, tick]);

  const playAdhan = useCallback(async (prayerLabel: string) => {
    try { await audioStore.load(ADHAN_URL, `أذان ${prayerLabel}`, ""); } catch {}
  }, []);

  useEffect(() => {
    if (!timings) return;
    const now = new Date();
    const hhmm = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
    for (const k of ADHAN_KEYS) {
      if (timings[k] === hhmm) {
        const dayKey = `${now.toDateString()}|${k}`;
        if (!playedRef.current.has(dayKey)) {
          playedRef.current.add(dayKey);
          playAdhan(PRAYER_LABELS[k]);
        }
      }
    }
  }, [tick, timings, playAdhan]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", () => setTick((t) => t + 1));
    return () => sub.remove();
  }, []);

  const showPermissionDenied = status === "denied" && !coords;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="prayer-back" onPress={() => router.back()} style={styles.back}>
          <Feather name="chevron-right" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={styles.headerMid}>
          <Text style={styles.title}>مواقيت الصلاة</Text>
          {timesQ.data?.hijri ? (
            <Text style={styles.subtitle}>{timesQ.data.hijri} {timesQ.data.hijri_month_ar || ""} هـ</Text>
          ) : null}
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
        {showPermissionDenied ? (
          <View style={styles.center}>
            <Feather name="map-pin" size={48} color={colors.brandSecondary} />
            <Text style={styles.errorTitle}>نحتاج إذن الموقع</Text>
            <Text style={styles.errorText}>لعرض مواقيت الصلاة لمنطقتك، فعّل إذن الموقع.</Text>
            <Pressable testID="prayer-open-settings" onPress={() => Linking.openSettings()} style={styles.cta}>
              <Text style={styles.ctaTxt}>فتح الإعدادات</Text>
            </Pressable>
            <Pressable testID="prayer-retry" onPress={requestLocation} style={styles.secondaryBtn}>
              <Text style={styles.secondaryTxt}>حاول من جديد</Text>
            </Pressable>
          </View>
        ) : timesQ.isLoading || !timings ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brandPrimary} />
            <Text style={styles.errorText}>
              {status === "requesting" ? "جاري تحديد الموقع..." : "جاري تحميل المواقيت..."}
            </Text>
          </View>
        ) : (
          <>
            {nextKey && (
              <View style={styles.countdownCard} testID="prayer-countdown">
                <Text style={styles.countdownLabel}>الصلاة القادمة</Text>
                <Text style={styles.countdownName}>{PRAYER_LABELS[nextKey]}</Text>
                <Text style={styles.countdownTime}>{timings[nextKey]}</Text>
                <Text style={styles.countdownRemaining}>متبقي {fmtCountdown(nextMinutesUntil)}</Text>
              </View>
            )}

            <View style={styles.adhanBar}>
              <Pressable
                testID="prayer-test-adhan"
                onPress={() => {
                  if (audio.playing) audioStore.stopAndClear();
                  else playAdhan("تجربة");
                }}
                style={styles.playBtn}
              >
                <Feather name={audio.playing ? "square" : "play"} size={18} color={colors.onBrand} />
              </Pressable>
              <Text style={styles.adhanTxt}>عند حلول الوقت يُشغَّل الأذان تلقائيًا. اضغط للتجربة.</Text>
            </View>

            <Text style={styles.sectionLabel}>مواقيت اليوم</Text>
            <View style={styles.section}>
              {PRAYER_ORDER.map((k) => {
                const isNext = k === nextKey;
                return (
                  <View key={k} testID={`prayer-row-${k}`} style={[styles.prayerRow, isNext && styles.prayerRowActive]}>
                    <View style={[styles.prayerIcon, isNext && styles.prayerIconActive]}>
                      <Feather name={PRAYER_ICONS[k] as any} size={20}
                        color={isNext ? colors.onBrandSecondary : colors.brandSecondary} />
                    </View>
                    <Text style={styles.prayerName}>{PRAYER_LABELS[k]}</Text>
                    <Text style={styles.prayerTime}>{timings[k]}</Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.locationCard} testID="prayer-location">
              <Feather name="map-pin" size={16} color={colors.brandSecondary} />
              <Text style={styles.locationText}>
                {timesQ.data?.timezone || "غير معروف"} · {timesQ.data?.method_name}
              </Text>
              <Pressable onPress={requestLocation}>
                <Feather name="refresh-cw" size={16} color={colors.muted} />
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
