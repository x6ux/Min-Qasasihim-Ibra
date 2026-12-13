import { Image } from "expo-image";
import { useRouter } from "expo-router";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@react-native-vector-icons/feather";
import { LinearGradient } from "expo-linear-gradient";

import { fonts, radius, spacing } from "@/src/theme";



// كل الألوان اختيارية، اللي ما تحطه ياخذ القيمة الافتراضية
type ProfileTheme = {
  cardBg?: string; // خلفية البروفايل
  cardBorder?: string; // حدود البروفايل
  infoBg?: string; // خلفية الكارد الداخلي
  infoBorder?: string; // حدود الكارد الداخلي
  divider?: string; // الخطوط الفاصلة
  name?: string; // لون الاسم
  username?: string; // لون @username
  sectionTitle?: string; // لون ABOUT ME / MEMBER SINCE
  text?: string; // لون البايو
  icon?: string; // لون أيقونة التاريخ
  badgeBg?: string; // خلفية البادجات
  badgeBorder?: string; // حدود البادجات
  badgeStar?: string; // لون أيقونة النجمة
  badgeShield?: string; // لون أيقونة الدرع
  statusDot?: string; // لون النقطة (الأونلاين)
};

type Glow = {
  enabled: boolean; // true = يشتغل الجلو / false = مطفي
  color?: string; // لون الجلو (hex مثل #FF00AA)، الافتراضي = accentColor
  intensity?: number; // القوة من 0 إلى 1 (الافتراضي 0.6)
  radius?: number; // انتشار الجلو (الافتراضي 24)
  border?: boolean; // يلوّن حدود الكارد بلون الجلو (الافتراضي true)
};

type Member = {
  name: string;
  username?: string; // اليوزر اللي يطلع تحت الاسم (إذا ما حطيته ياخذ الاسم)
  role: string;
  bio: string;
  logo?: string;
  bannerColors?: [string, string];
  bannerImage?: string;
  accentColor?: string;
  joinDate?: string;
  theme?: ProfileTheme;
  glow?: Glow;
};

/* ───────────────────────── Config ───────────────────────── */

const TEAM: Member[] = [
  {
    name: "itsUae",
    // username: "itsuae",
    role: "Developer & Web Creator",
        // bannerImage:"https://i.pinimg.com/originals/90/70/32/9070324cdfc07c68d60eed0c39e77573.gif",
      bannerImage: "https://i.pinimg.com/1200x/89/a1/c9/89a1c91da8da5980579809ae60c4eb47.jpg",
    bio: "The developer and designer of the app, experienced in HTML, CSS, JavaScript, and Lua, with a focus on game development and building simple, beautiful digital experiences. if you need just call",
    logo: "https://media.discordapp.net/attachments/1391138054311252018/1554556801054412800/itsuae.png?backend=b2&ex=6abd5157&is=6abbffd7&hm=b2d0c87c0293f4a764cf9eedfd6c724d9b5b270c9255c54e81df97b650a208a6&=&format=webp&quality=lossless",
    bannerColors: ["#5865F2", "#3A45C4"],
    accentColor: "#ececec",
    joinDate: "2026",
    glow: { enabled: true, color: "#ffffff", intensity: 0.35, radius: 28 },
  },
  
  {
    name: "Jana AlSindi",
    username: "2nn9.6", // ← شيل التعليق عشان يتغير اليوزر
    role: "The Queen",
    bannerImage: "https://i.pinimg.com/1200x/03/a0/6f/03a06fc163ae2eab7cee95bd77ff1119.jpg",
    bio: "Big Suppoter He Get The Idea And a Partner",
    logo: "https://i.pinimg.com/736x/08/25/d4/0825d4dad158a328dc30b7d84ba45322.jpg",
    joinDate: "2026",
    bannerColors: ["#B85C8E", "#7A3A5F"],
    accentColor: "#D98BB5",
    theme: {
      cardBg: "#160C12",
      cardBorder: "#33202B",
      infoBg: "#1E1219",
      infoBorder: "#33202B",
      divider: "#33202B",
      name: "#F3DDE8",
      username: "#A98598",
      sectionTitle: "#D98BB5",
      text: "#C4A6B6",
      icon: "#D98BB5",
      badgeBg: "#26161F", // (كان #262616 وهو أخضر زيتوني، صححته)
      badgeBorder: "#45293A",
      badgeStar: "#E9A9C8",
      badgeShield: "#D98BB5",
      statusDot: "#D98BB5",
    },
    glow: { enabled: true, color: "#D98BB5", intensity: 0.25, radius: 22 },
  },
  {
    name: "Maryam",
    role: "Suppoter",
    bio: "I am a Suppoter Team call me for help",
    logo: "https://i.pinimg.com/736x/47/69/3e/47693e9d2f4f80760d98564cad780ac1.jpg",
    bannerColors: ["#EB459E", "#B8367C"],
    accentColor: "#EB459E",
     bannerImage:"  https://i.pinimg.com/originals/08/7b/fb/087bfb3a72c8f5af8a14c7b20352dafd.gif",
    joinDate: "2026",
    glow: { enabled: true, color: "#D98BB5", intensity: 0.25, radius: 22 },
  },
  {
    name: "hanin",
    role: "Suppoter",
    bio: "I am a Suppoter Team call me for help",
    logo: "https://i.pinimg.com/736x/47/69/3e/47693e9d2f4f80760d98564cad780ac1.jpg",
    bannerColors: ["#EB459E", "#B8367C"],
    accentColor: "#EB459E",
     bannerImage:"  https://i.pinimg.com/originals/08/7b/fb/087bfb3a72c8f5af8a14c7b20352dafd.gif",
    joinDate: "2026",
    glow: { enabled: true, color: "#D98BB5", intensity: 0.25, radius: 22 },
  },
  {
    name: "Fatima",
    role: "Suppoter",
    bio: "I am a Suppoter Team call me for help",
    logo: "https://i.pinimg.com/736x/47/69/3e/47693e9d2f4f80760d98564cad780ac1.jpg",
     bannerImage:"  https://i.pinimg.com/originals/08/7b/fb/087bfb3a72c8f5af8a14c7b20352dafd.gif",
    bannerColors: ["#EB459E", "#B8367C"],
    accentColor: "#EB459E",
    joinDate: "2026",
    glow: { enabled: true, color: "#D98BB5", intensity: 0.25, radius: 22 },
  },
   {
    name: "Fatima",
    role: "Suppoter",
    bio: "I am a Suppoter Team call me for help",
    logo: "https://i.pinimg.com/736x/47/69/3e/47693e9d2f4f80760d98564cad780ac1.jpg",
     bannerImage:"  https://i.pinimg.com/originals/08/7b/fb/087bfb3a72c8f5af8a14c7b20352dafd.gif",
    bannerColors: ["#EB459E", "#B8367C"],
    accentColor: "#EB459E",
    joinDate: "2026",
    glow: { enabled: true, color: "#D98BB5", intensity: 0.25, radius: 22 },
  },
];

// ── Default Palette ──
const BG = "#050505";
const CARD_BG = "#111214";
const CARD_BORDER = "#1E1F22";
const PROFILE_BG = "#0A0A0B";
const TEXT = "#FFFFFF";
const TEXT_DIM = "#7A7A7A";
const TEXT_MUTED = "#949BA4";
const SECTION_BG = "#0E0F11";
const DIVIDER = "#1E1F22";

const DEFAULT_THEME: Required<ProfileTheme> = {
  cardBg: PROFILE_BG,
  cardBorder: CARD_BORDER,
  infoBg: SECTION_BG,
  infoBorder: DIVIDER,
  divider: DIVIDER,
  name: TEXT,
  username: TEXT_MUTED,
  sectionTitle: TEXT,
  text: TEXT_MUTED,
  icon: TEXT_MUTED,
  badgeBg: "#1A1B1E",
  badgeBorder: "#2A2B2F",
  badgeStar: "#FEE75C",
  badgeShield: "#5865F2",
  statusDot: "#23A559",
};

// ── Breakpoints ──
const TABLET_BREAKPOINT = 768;
const DESKTOP_BREAKPOINT = 1024;
const CONTENT_MAX_WIDTH = 1200;

/* ───────────────────────── Helpers ───────────────────────── */

function hexToRgba(hex: string, alpha: number) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return hex;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function getGlowStyle(glow: Glow | undefined, fallbackColor: string) {
  if (!glow?.enabled) return null;
  const color = glow.color ?? fallbackColor;
  const intensity = Math.min(Math.max(glow.intensity ?? 0.6, 0), 1);
  const blur = glow.radius ?? 24;

  return Platform.select<any>({
    web: {
      boxShadow: `0 0 ${blur}px ${Math.round(blur / 4)}px ${hexToRgba(
        color,
        intensity
      )}`,
    },
    ios: {
      shadowColor: color,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: intensity,
      shadowRadius: blur,
    },
    android: {
      elevation: Math.max(4, Math.round(blur / 2)),
      shadowColor: color,
    },
    default: {},
  });
}

// يجهّز اليوزر: يشيل @ والمسافات ويحوله لحروف صغيرة
function formatUsername(m: Member) {
  return (m.username ?? m.name)
    .trim()
    .replace(/^@/, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/* ───────────────────────── Screen ───────────────────────── */

export default function About() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();

  const isDesktop = screenWidth >= DESKTOP_BREAKPOINT;
  const isTablet =
    screenWidth >= TABLET_BREAKPOINT && screenWidth < DESKTOP_BREAKPOINT;

  const columns = isDesktop ? 3 : isTablet ? 2 : 1;
  const contentPadding = isDesktop ? 40 : spacing.lg;
  const cardGap = isDesktop ? 20 : isTablet ? 16 : 0;

  const effectiveWidth =
    Math.min(screenWidth, CONTENT_MAX_WIDTH) - contentPadding * 2;
  const cardWidth =
    columns > 1
      ? (effectiveWidth - cardGap * (columns - 1)) / columns
      : undefined;

  return (
    <View
      style={[
        styles.root,
        Platform.OS === "web" ? ({ minHeight: "100vh" } as any) : null,
      ]}
    >
      <LinearGradient
        colors={["rgba(255,255,255,0.03)", "transparent"]}
        style={styles.topGlow}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + spacing.md,
          paddingBottom: spacing.xxl + 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            width: "100%",
            maxWidth: CONTENT_MAX_WIDTH,
            alignSelf: "center",
          }}
        >
          {/* ── Top Bar ── */}
          <View style={[styles.topBar, { paddingHorizontal: contentPadding }]}>
            <Pressable
              testID="about-back-btn"
              onPress={() => router.back()}
              style={({ pressed }) => [
                styles.backBtn,
                pressed && styles.backBtnPressed,
              ]}
            >
              <Feather name="arrow-left" size={20} color={TEXT} />
            </Pressable>
          </View>

          {/* ── Header ── */}
          <View
            style={[styles.headerBlock, { paddingHorizontal: contentPadding }]}
          >
            <Text
              style={[
                styles.title,
                isDesktop && { fontSize: 52 },
                isTablet && { fontSize: 46 },
              ]}
            >
              Our Team
            </Text>
            <View
              style={[
                styles.titleUnderline,
                isDesktop && { width: 60, height: 4 },
              ]}
            />
            <Text style={[styles.subtitle, isDesktop && { fontSize: 17 }]}>
              The people behind the app.
            </Text>
          </View>

          {/* ── Cards Grid ── */}
          <View
            style={[
              { paddingHorizontal: contentPadding },
              columns > 1 && {
                flexDirection: "row",
                flexWrap: "wrap",
                gap: cardGap,
                alignItems: "flex-start", // كل كارد ياخذ طوله الفعلي (يشيل الفراغ تحت)
              },
            ]}
          >
            {TEAM.map((m, i) => {
              const t: Required<ProfileTheme> = {
                ...DEFAULT_THEME,
                ...(m.theme ?? {}),
              };
              const accent = m.accentColor ?? "#5865F2";
              const glowStyle = getGlowStyle(m.glow, accent);
              const glowColor = m.glow?.color ?? accent;
              const glowBorder = m.glow?.enabled && (m.glow.border ?? true);
              const borderColor = glowBorder
                ? hexToRgba(glowColor, 0.55)
                : t.cardBorder;

              return (
                // الغلاف الخارجي: هنا يتحط الجلو (لأن الكارد الداخلي overflow hidden)
                <View
                  key={i}
                  testID={`team-card-${i}`}
                  style={[
                    styles.cardOuter,
                    columns > 1
                      ? { width: cardWidth, marginBottom: cardGap }
                      : { marginBottom: spacing.lg + 4 },
                    glowStyle ?? styles.defaultShadow,
                  ]}
                >
                  <View
                    style={[
                      styles.profileCard,
                      { backgroundColor: t.cardBg, borderColor },
                    ]}
                  >
                    {/* ── Banner ── */}
                    {m.bannerImage ? (
                      <View style={styles.banner}>
                        <Image
                          source={{ uri: m.bannerImage }}
                          style={StyleSheet.absoluteFill}
                          contentFit="cover"
                        />
                        <LinearGradient
                          colors={["transparent", "rgba(0,0,0,0.25)"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 0, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                      </View>
                    ) : (
                      <LinearGradient
                        colors={m.bannerColors ?? ["#5865F2", "#3A45C4"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.banner}
                      >
                        <LinearGradient
                          colors={["transparent", "rgba(0,0,0,0.15)"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 0, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                      </LinearGradient>
                    )}

                    {/* ── Avatar ── */}
                    <View style={styles.avatarSection}>
                      <View
                        style={[
                          styles.avatarOuterRing,
                          { borderColor: t.cardBg, backgroundColor: t.cardBg },
                        ]}
                      >
                        <View
                          style={[
                            styles.avatarInnerRing,
                            { borderColor: accent },
                          ]}
                        >
                          <View style={styles.avatar}>
                            {m.logo ? (
                              <Image
                                source={{ uri: m.logo }}
                                style={{ width: "100%", height: "100%" }}
                                contentFit="cover"
                              />
                            ) : (
                              <LinearGradient
                                colors={
                                  m.bannerColors ?? ["#5865F2", "#3A45C4"]
                                }
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.avatarGradientBg}
                              >
                                <Text style={styles.avatarLetter}>
                                  {m.name.trim().charAt(0).toUpperCase()}
                                </Text>
                              </LinearGradient>
                            )}
                          </View>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.statusDotOuter,
                          { backgroundColor: t.cardBg },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: t.statusDot },
                          ]}
                        />
                      </View>
                    </View>

                    {/* ── Body ── */}
                    <View style={styles.profileBody}>
                      <View style={styles.badgesRow}>
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor: t.badgeBg,
                              borderColor: t.badgeBorder,
                            },
                          ]}
                        >
                          <Feather name="star" size={12} color={t.badgeStar} />
                        </View>
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor: t.badgeBg,
                              borderColor: t.badgeBorder,
                            },
                          ]}
                        >
                          <Feather
                            name="shield"
                            size={12}
                            color={t.badgeShield}
                          />
                        </View>
                      </View>

                      <View
                        style={[
                          styles.infoCard,
                          {
                            backgroundColor: t.infoBg,
                            borderColor: t.infoBorder,
                          },
                        ]}
                      >
                        <Text style={[styles.displayName, { color: t.name }]}>
                          {m.name}
                        </Text>
                        <Text style={[styles.username, { color: t.username }]}>
                          @{formatUsername(m)}
                        </Text>

                        <View style={styles.roleTagContainer}>
                          <View
                            style={[
                              styles.roleTag,
                              {
                                backgroundColor: `${accent}20`,
                                borderColor: `${accent}40`,
                              },
                            ]}
                          >
                            <View
                              style={[
                                styles.roleTagDot,
                                { backgroundColor: accent },
                              ]}
                            />
                            <Text
                              style={[styles.roleTagText, { color: accent }]}
                            >
                              {m.role}
                            </Text>
                          </View>
                        </View>

                        <View
                          style={[
                            styles.sectionDivider,
                            { backgroundColor: t.divider },
                          ]}
                        />

                        <View>
                          <Text
                            style={[
                              styles.sectionTitle,
                              { color: t.sectionTitle },
                            ]}
                          >
                            ABOUT ME
                          </Text>
                          <Text style={[styles.sectionText, { color: t.text }]}>
                            {m.bio}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.sectionDivider,
                            { backgroundColor: t.divider },
                          ]}
                        />

                        <View>
                          <Text
                            style={[
                              styles.sectionTitle,
                              { color: t.sectionTitle },
                            ]}
                          >
                            MEMBER SINCE
                          </Text>
                          <View style={styles.memberSinceRow}>
                            <Feather name="calendar" size={14} color={t.icon} />
                            <Text
                              style={[styles.memberSinceText, { color: t.text }]}
                            >
                              {m.joinDate ?? "2024"}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>

          {/* ── Footer ── */}
          <View style={styles.footerBlock}>
            <View style={styles.footerLine} />
            <Text style={styles.footer}>
              © {new Date().getFullYear()} Made By itsUae
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const AVATAR_SIZE = 80;
const BANNER_HEIGHT = 100;
const AVATAR_OVERLAP = AVATAR_SIZE / 2;

const styles = StyleSheet.create({
  root: { flex: 1, height: "100%", backgroundColor: BG },

  topGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 300,
    zIndex: 0,
  },

  topBar: { marginBottom: spacing.xl, zIndex: 1 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  backBtnPressed: { opacity: 0.6, transform: [{ scale: 0.94 }] },

  headerBlock: { marginBottom: spacing.xl },
  title: {
    fontFamily: fonts.displayBold,
    fontSize: 42,
    color: TEXT,
    textAlign: "left",
    letterSpacing: -1,
    ...Platform.select({
      ios: {
        textShadowColor: "rgba(255,255,255,0.15)",
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 20,
      },
      android: {},
    }),
  },
  titleUnderline: {
    width: 48,
    height: 3,
    borderRadius: 2,
    backgroundColor: TEXT,
    marginTop: 10,
    opacity: 0.25,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: TEXT_DIM,
    marginTop: 10,
    textAlign: "left",
    letterSpacing: 0.2,
  },

  // الغلاف الخارجي (بدون overflow hidden عشان الجلو ما ينقص)
  cardOuter: { borderRadius: 16 },
  defaultShadow: {
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 24,
      },
      android: { elevation: 8 },
    }),
  },

  profileCard: {
    borderRadius: 16,
    backgroundColor: PROFILE_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    overflow: "hidden",
  },

  banner: { height: BANNER_HEIGHT, width: "100%", overflow: "hidden" },

  avatarSection: {
    position: "relative",
    marginTop: -AVATAR_OVERLAP,
    paddingLeft: spacing.lg,
    zIndex: 2,
    alignSelf: "flex-start",
  },
  avatarOuterRing: {
    width: AVATAR_SIZE + 10,
    height: AVATAR_SIZE + 10,
    borderRadius: (AVATAR_SIZE + 10) / 2,
    borderWidth: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInnerRing: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatar: {
    width: AVATAR_SIZE - 6,
    height: AVATAR_SIZE - 6,
    borderRadius: (AVATAR_SIZE - 6) / 2,
    backgroundColor: "#1A1A1A",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarGradientBg: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    fontFamily: fonts.displayBold,
    fontSize: 28,
    color: TEXT,
    ...Platform.select({
      ios: {
        textShadowColor: "rgba(0,0,0,0.3)",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
      },
      android: {},
    }),
  },

  statusDotOuter: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  statusDot: { width: 14, height: 14, borderRadius: 7 },

  profileBody: {
    paddingHorizontal: spacing.lg,
    paddingTop: 6,
    paddingBottom: spacing.lg,
  },

  badgesRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: -AVATAR_OVERLAP + 8,
    marginBottom: spacing.sm,
    gap: 4,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  infoCard: {
    borderRadius: 12,
    padding: spacing.md + 2,
    borderWidth: 1,
  },

  displayName: {
    fontFamily: fonts.displayBold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  username: { fontFamily: fonts.body, fontSize: 13, marginTop: 2 },

  roleTagContainer: { flexDirection: "row", marginTop: spacing.sm + 2 },
  roleTag: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  roleTagDot: { width: 8, height: 8, borderRadius: 4 },
  roleTagText: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },

  sectionDivider: { height: 1, marginVertical: spacing.md },

  sectionTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  sectionText: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 20,
    letterSpacing: 0.1,
  },

  memberSinceRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  memberSinceText: { fontFamily: fonts.body, fontSize: 13 },

  footerBlock: {
    alignItems: "center",
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  footerLine: {
    width: 40,
    height: 2,
    borderRadius: 1,
    backgroundColor: TEXT,
    opacity: 0.08,
    marginBottom: spacing.md,
  },
  footer: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: TEXT_DIM,
    textAlign: "center",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});