import { Tabs } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { Platform, View, useWindowDimensions } from "react-native";
import { fonts, useTheme } from "@/src/theme";
import MiniPlayer from "@/src/components/mini-player";

export default function TabsLayout() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();

  // تحديد ما إذا كان الجهاز شاشة كبيرة (PC / Tablet)
  const isLargeScreen = width >= 768;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarLabelPosition: "below-icon", // keeps labels from truncating with 5 tabs
          tabBarActiveTintColor: colors.brandPrimary,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: {
            fontFamily: fonts.bodySemi,
            fontSize: isLargeScreen ? 13 : 11,
          },
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            width: "100%", // الشاشة كاملة
            height: isLargeScreen ? 65 : Platform.OS === "ios" ? 88 : 60,
            paddingBottom: isLargeScreen ? 8 : Platform.OS === "ios" ? 28 : 8,
            paddingTop: 8,
            justifyContent: "center",
            alignItems: "center",
          },
          // منع تمدد العناصر بشكل مشوه على البيسي
          tabBarItemStyle: {
            minWidth: isLargeScreen ? 110 : 68, // حتى لا تُقطع الأسماء (5 تبويبات)
            maxWidth: isLargeScreen ? 180 : undefined, // تحديد حد أقصى لكل زر على البيسي
            alignSelf: "center",
          },
        }}
      >
        <Tabs.Screen
          name="about"
          options={{
            href: null, // إخفاء من شريط التبويب
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: "الرئيسية",
            tabBarIcon: ({ color, size }) => (
              <Feather name="home" size={isLargeScreen ? 22 : size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="stories"
          options={{
            title: "الأنبياء",
            tabBarIcon: ({ color, size }) => (
              <Feather name="book-open" size={isLargeScreen ? 22 : size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="quran"
          options={{
            title: "المصحف",
            tabBarIcon: ({ color, size }) => (
              <Feather name="book" size={isLargeScreen ? 22 : size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="azkar"
          options={{
            title: "الأذكار",
            tabBarIcon: ({ color, size }) => (
              <Feather name="sunrise" size={isLargeScreen ? 22 : size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="kids"
          options={{
            title: "الأطفال",
            tabBarIcon: ({ color, size }) => (
              <Feather name="smile" size={isLargeScreen ? 22 : size} color={color} />
            ),
          }}
        />
      </Tabs>

      {/* الـ MiniPlayer يبقى في الأسفل بعرض الشاشة كاملة */}
      <MiniPlayer />
    </View>
  );
}