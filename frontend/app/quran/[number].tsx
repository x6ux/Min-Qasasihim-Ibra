import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@react-native-vector-icons/feather";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { api } from "@/src/api";
import { audioStore, useAudioState } from "@/src/audio-store";
import MiniPlayer from "@/src/components/mini-player";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const RECITER_KEY = "qisas_reciter";
const DEFAULT_RECITER = "ar.alafasy";
const BISM = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

const useStyles = makeStyles((colors) => ({
  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerCenter: { flex: 1, alignItems: "center" },
  back: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.brandPrimary },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },

  // Reciter + play controls bar
  controlBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  reciterChip: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  reciterChipLabel: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, textAlign: "right" },
  reciterChipName: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.onSurface, textAlign: "right" },
  playSurahBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.brandPrimary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    height: 46,
  },
  playSurahText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.onBrand },

  bism: {
    fontFamily: fonts.displayBold, fontSize: 24, color: colors.brandPrimary,
    textAlign: "center", marginBottom: spacing.lg, marginTop: spacing.sm, lineHeight: 40,
  },
  page: { padding: spacing.lg, paddingBottom: 140 },

  mushaf: {
    fontFamily: fonts.display, fontSize: 26, color: colors.onSurface,
    lineHeight: 56, textAlign: "justify", writingDirection: "rtl",
  },
  ayahActive: { backgroundColor: "rgba(255, 214, 0, 0.35)" },
  ayahMark: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.brandSecondary },

  center: { flex: 1, alignItems: "center", justifyContent: "center" },

  // Reciter modal (bottom sheet)
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    maxHeight: "75%",
  },
  handle: {
    width: 44, height: 5, borderRadius: radius.pill,
    backgroundColor: colors.borderStrong, alignSelf: "center", marginBottom: spacing.md,
  },
  sheetTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.onSurface, textAlign: "right", marginBottom: spacing.sm },
  reciterItem: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  reciterItemLeft: { flexDirection: "row-reverse", alignItems: "center", gap: spacing.md, flex: 1 },
  reciterAvatar: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  reciterName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.onSurface, textAlign: "right" },
  reciterNameActive: { color: colors.brandPrimary },
}));

export default function SurahDetail() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { number } = useLocalSearchParams<{ number: string }>();
  const n = parseInt(number || "1", 10);
  const styles = useStyles();
  const { colors } = useTheme();
  const audio = useAudioState();

  const [reciter, setReciter] = useState<string>(DEFAULT_RECITER);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(RECITER_KEY);
        if (saved) setReciter(saved);
      } catch {}
    })();
  }, []);

  const recitersQ = useQuery({ queryKey: ["reciters"], queryFn: api.listReciters });
  const surahQ = useQuery({
    queryKey: ["surah", n, reciter],
    queryFn: () => api.getSurah(n, reciter),
    enabled: !!n,
  });

  // If a persisted reciter is no longer available, fall back to the default.
  useEffect(() => {
    if (recitersQ.data && reciter && !recitersQ.data.some((r) => r.id === reciter)) {
      setReciter(DEFAULT_RECITER);
      AsyncStorage.setItem(RECITER_KEY, DEFAULT_RECITER).catch(() => {});
    }
  }, [recitersQ.data, reciter]);

  const currentReciter = useMemo(
    () => recitersQ.data?.find((r) => r.id === reciter),
    [recitersQ.data, reciter],
  );
  const currentReciterName = currentReciter?.name ?? "مشاري راشد العفاسي";
  const isSurahMode = currentReciter?.type === "surah";
  const surahKey = `surah:${n}`;

  const showBism = n !== 1 && n !== 9;

  const queueItems = useMemo(() => {
    if (!surahQ.data) return [];
    return surahQ.data.ayahs
      .filter((a) => !!a.audio)
      .map((a) => ({
        url: a.audio as string,
        title: `${surahQ.data!.name} · آية ${a.number}`,
        text: "",
        key: `${n}:${a.number}`,
      }));
  }, [surahQ.data, n]);

  const chooseReciter = async (id: string) => {
    setReciter(id);
    setPickerOpen(false);
    try { await AsyncStorage.setItem(RECITER_KEY, id); } catch {}
    audioStore.stopAndClear();
  };

  const playWholeSurah = async () => {
    // Already playing/paused this surah: just toggle.
    if (audioStore.currentKey === surahKey || audioStore.currentKey?.startsWith(`${n}:`)) {
      audioStore.toggle();
      return;
    }
    if (isSurahMode) {
      if (!surahQ.data?.surah_audio) return;
      if (audioStore.currentKey === surahKey) {
        audioStore.toggle();
        return;
      }
      await audioStore.loadQueue(
        [{ url: surahQ.data.surah_audio, title: surahQ.data.name, text: "", key: surahKey }],
        0,
      );
      return;
    }
    if (queueItems.length) await audioStore.loadQueue(queueItems, 0);
  };

  if (surahQ.isError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
          <Pressable testID="surah-back" onPress={() => router.back()} style={styles.back}>
            <Feather name="chevron-right" size={22} color={colors.onSurface} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.title}>السورة</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
        <View style={[styles.center, { gap: spacing.lg }]}>
          <Feather name="wifi-off" size={44} color={colors.brandSecondary} />
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: colors.onSurface }}>
            تعذّر تحميل السورة
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted, textAlign: "center" }}>
            تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.
          </Text>
          <Pressable
            testID="surah-retry"
            onPress={() => surahQ.refetch()}
            style={styles.playSurahBtn}
          >
            <Feather name="refresh-cw" size={16} color={colors.onBrand} />
            <Text style={styles.playSurahText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (surahQ.isLoading || !surahQ.data) {
    return (
      <View style={[styles.center, { paddingTop: insets.top + spacing.xl, backgroundColor: colors.surface }]}>
        <ActivityIndicator color={colors.brandPrimary} />
      </View>
    );
  }

  const s = surahQ.data;
  const thisSurahActive =
    audioStore.currentKey === surahKey || !!audioStore.currentKey?.startsWith(`${n}:`);

  // Ayah currently being recited. Per-ayah reciters: exact (queue key).
  // Whole-surah file reciters: estimated from position, weighted by text length.
  let activeAyah = 0;
  if (thisSurahActive) {
    if (audioStore.currentKey === surahKey) {
      if (s.timings) {
        // Exact: the last ayah that has started by the current position.
        const pos = audio.positionMillis;
        for (const a of s.ayahs) {
          const t = s.timings[String(a.number)];
          if (t && pos >= t[0]) activeAyah = a.number;
        }
      } else if (audio.durationMillis > 0) {
        const total = s.ayahs.reduce((t, a) => t + a.text.length, 0);
        let acc = 0;
        const target = (audio.positionMillis / audio.durationMillis) * total;
        for (const a of s.ayahs) {
          acc += a.text.length;
          if (target <= acc) { activeAyah = a.number; break; }
        }
      }
    } else {
      activeAyah = parseInt(audioStore.currentKey!.split(":")[1], 10);
    }
  }
  const type =s.revelationType === "Meccan" ? "مكية" : "مدنية";

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="surah-back" onPress={() => router.back()} style={styles.back}>
          <Feather name="chevron-right" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{s.name}</Text>
          <Text style={styles.subtitle}>{s.englishName} · {type} · {s.ayahs.length} آيات</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.controlBar}>
        <Pressable
          testID="reciter-chip"
          onPress={() => setPickerOpen(true)}
          style={styles.reciterChip}
        >
          <Feather name="mic" size={18} color={colors.brandSecondary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.reciterChipLabel}>القارئ</Text>
            <Text style={styles.reciterChipName} numberOfLines={1}>{currentReciterName}</Text>
          </View>
          <Feather name="chevron-down" size={18} color={colors.muted} />
        </Pressable>

        <Pressable testID="play-surah" onPress={playWholeSurah} style={styles.playSurahBtn}>
          <Feather
            name={thisSurahActive && audio.playing ? "pause" : "play"}
            size={16}
            color={colors.onBrand}
          />
          <Text style={styles.playSurahText}>السورة</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        {showBism && <Text style={styles.bism}>{BISM}</Text>}

        {/* Mushaf-style: one continuous flow of ayahs, each ended by its number */}
        <Text testID="surah-text" style={styles.mushaf}>
          {s.ayahs.map((a, i) => {
            let text = a.text;
            if (i === 0 && showBism && text.startsWith(BISM)) {
              text = text.slice(BISM.length).trim();
            }
            return (
              <Text key={a.number} style={a.number === activeAyah ? styles.ayahActive : undefined}>
                {text}
                <Text style={styles.ayahMark}> {"۝"}{toArabicDigits(a.number)} </Text>
              </Text>
            );
          })}
        </Text>
      </ScrollView>

      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setPickerOpen(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>اختر القارئ</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {(recitersQ.data ?? []).map((r) => {
                const active = r.id === reciter;
                return (
                  <Pressable
                    key={r.id}
                    testID={`reciter-${r.id}`}
                    onPress={() => chooseReciter(r.id)}
                    style={styles.reciterItem}
                  >
                    <View style={styles.reciterItemLeft}>
                      <View style={styles.reciterAvatar}>
                        <Feather name="user" size={18} color={colors.brandSecondary} />
                      </View>
                      <Text style={[styles.reciterName, active && styles.reciterNameActive]} numberOfLines={1}>
                        {r.name}
                      </Text>
                    </View>
                    {active && <Feather name="check-circle" size={20} color={colors.brandPrimary} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <MiniPlayer />
    </View>
  );
}
