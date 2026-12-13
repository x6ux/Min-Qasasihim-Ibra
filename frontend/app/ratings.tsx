import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@react-native-vector-icons/feather";

import { api, RatingItem } from "@/src/api";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

function StarRow({ value, size = 14, color }: { value: number; size?: number; color: string }) {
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
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  back: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.brandPrimary },
  summary: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xl,
    paddingVertical: spacing.xl,
  },
  avgNum: { fontFamily: fonts.displayBold, fontSize: 52, color: colors.brandPrimary, lineHeight: 58 },
  count: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2, textAlign: "center" },
  avgBox: { alignItems: "center" },
  item: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  itemHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  name: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.onSurface, textAlign: "right" },
  comment: { fontFamily: fonts.body, fontSize: 14, color: colors.onSurfaceSecondary, textAlign: "right", lineHeight: 22 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xxl },
  empty: { fontFamily: fonts.body, color: colors.muted },
}));

export default function AllRatings() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();

  const q = useQuery({ queryKey: ["ratings", "all"], queryFn: api.getAllRatings });

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="ratings-back" onPress={() => router.back()} style={styles.back}>
          <Feather name="chevron-right" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>كل التقييمات</Text>
        <View style={{ width: 40 }} />
      </View>

      {q.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brandPrimary} />
        </View>
      ) : (
        <FlatList
          data={q.data?.items ?? []}
          keyExtractor={(_, idx) => String(idx)}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          ListHeaderComponent={
            <View style={styles.summary}>
              <View style={styles.avgBox}>
                <StarRow value={q.data?.average ?? 0} size={20} color={colors.brandSecondary} />
                <Text style={[styles.count, { marginTop: spacing.sm }]}>متوسط التقييم</Text>
              </View>
              <View style={styles.avgBox}>
                <Text style={styles.avgNum}>{(q.data?.average ?? 0).toFixed(1)}</Text>
                <Text style={styles.count}>{q.data?.count ?? 0} تقييم</Text>
              </View>
            </View>
          }
          renderItem={({ item }: { item: RatingItem }) => (
            <View style={styles.item}>
              <View style={styles.itemHead}>
                <StarRow value={item.stars} size={14} color={colors.brandSecondary} />
                <Text style={styles.name}>{item.name}</Text>
              </View>
              {item.comment ? <Text style={styles.comment}>{item.comment}</Text> : null}
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.empty}>لا توجد تقييمات بعد</Text>
            </View>
          }
        />
      )}
    </View>
  );
}
