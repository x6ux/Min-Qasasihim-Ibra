import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import ClipPlayer from "@/src/components/clip-player";
import { CLIPS, CLIPS_VIDEO_ID, CLIPS_VIDEO_URL, Clip, clipEmbedUrl, fmtClipTime } from "@/src/clips";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const useStyles = makeStyles((colors) => ({
  header: {
    flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  back: {
    width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center",
  },
  title: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.brandPrimary, textAlign: "center" },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: "center", marginTop: 2 },
  page: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, overflow: "hidden",
  },
  cardBody: { padding: spacing.md, gap: spacing.sm },
  nameRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  name: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.brandPrimary, textAlign: "right" },
  time: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  video: { height: 210, backgroundColor: "#000" },
  summary: { fontFamily: fonts.body, fontSize: 15, color: colors.onSurface, lineHeight: 26, textAlign: "right" },
  miracle: { fontFamily: fonts.body, fontSize: 14, color: colors.onSurfaceSecondary, lineHeight: 24, textAlign: "right" },
  more: {
    alignSelf: "flex-start", flexDirection: "row-reverse", alignItems: "center", gap: 6,
    backgroundColor: colors.brandPrimary, borderRadius: radius.pill, paddingHorizontal: spacing.lg, height: 38,
    marginTop: spacing.xs,
  },
  moreTxt: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.onBrand },
  credit: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: "center", lineHeight: 20 },
}));

function ClipCard({ clip, onWatch }: { clip: Clip; onWatch: (c: Clip) => void }) {
  const styles = useStyles();
  const router = useRouter();
  const q = useQuery({ queryKey: ["prophet", clip.prophetId], queryFn: () => api.getProphet(clip.prophetId) });
  const p = q.data;

  return (
    <View style={styles.card} testID={`clip-${clip.prophetId}`}>
      <View style={styles.cardBody}>
        {q.isLoading || !p ? (
          <ActivityIndicator />
        ) : (
          <>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{p.name_ar}</Text>
              <Text style={styles.time}>
                {fmtClipTime(clip.start)} – {fmtClipTime(clip.end)}
              </Text>
            </View>
            <Text style={styles.summary}>{p.summary}</Text>
            {p.miracles.slice(0, 3).map((m, i) => (
              <Text key={i} style={styles.miracle}>• {m}</Text>
            ))}
            <View style={{ flexDirection: "row-reverse", gap: spacing.sm }}>
              <Pressable
                testID={`clip-watch-${clip.prophetId}`}
                onPress={() => onWatch(clip)}
                style={styles.more}
              >
                <Feather name="play" size={15} color="#fff" />
                <Text style={styles.moreTxt}>شاهد هذا الجزء</Text>
              </Pressable>
              <Pressable
                testID={`clip-story-${clip.prophetId}`}
                onPress={() => router.push(`/story/${clip.prophetId}`)}
                style={styles.more}
              >
                <Feather name="book-open" size={15} color="#fff" />
                <Text style={styles.moreTxt}>القصة كاملة</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

export default function Clips() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const scrollRef = React.useRef<ScrollView>(null);
  // Top player: the whole video, or jumps to a prophet's part (autoplay).
  const [playerUri, setPlayerUri] = React.useState(
    `https://www.youtube.com/embed/${CLIPS_VIDEO_ID}?rel=0&playsinline=1`,
  );
  const watch = (c: Clip) => {
    setPlayerUri(`${clipEmbedUrl(c)}&autoplay=1`);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="clips-back" onPress={() => router.back()} style={styles.back}>
          <Feather name="chevron-right" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>معجزات الأنبياء</Text>
          <Text style={styles.subtitle}>مقاطع مختارة من فيديو</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={[styles.video, { borderRadius: radius.md, overflow: "hidden" }]} testID="clips-main-player">
          <ClipPlayer uri={playerUri} />
        </View>
        {CLIPS.map((c) => (
          <ClipCard key={c.prophetId} clip={c} onWatch={watch} />
        ))}
        <Pressable onPress={() => Linking.openURL(CLIPS_VIDEO_URL)}>
          <Text style={styles.credit}>
            المقاطع من فيديو «شرح جميع معجزات الأنبياء في 15 دقيقة» لقناة Bendia على يوتيوب.{"\n"}
            الفيديو للتثقيف العام وقد يبسّط بعض المعلومات، فلا يُعتمد عليه مصدراً وحيداً. اضغط لفتحه.
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
