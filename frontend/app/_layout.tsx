import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as Font from "expo-font";
import { I18nManager, LogBox, View, Text, ActivityIndicator } from "react-native";
import { useEffect, useState } from "react";
import { Amiri_400Regular, Amiri_700Bold } from "@expo-google-fonts/amiri";
import { Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold } from "@expo-google-fonts/cairo";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { queryClient } from "@/src/query-client";
import { loadThemePref, useTheme } from "@/src/theme";

LogBox.ignoreAllLogs(true);

// Force RTL as early as possible (Arabic-first app)
try {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (I18nManager as any).swapLeftAndRightInRTL?.(true);
} catch {}

async function loadFonts() {
  try {
    // Bundled in the app (no network dependency)
    await Font.loadAsync({
      Amiri_400Regular,
      Amiri_700Bold,
      Cairo_400Regular,
      Cairo_600SemiBold,
      Cairo_700Bold,
    });
  } catch (e) {
    console.log("Font load fallback", e);
  }
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const { colors } = useTheme();

  useEffect(() => {
    Promise.all([loadFonts(), loadThemePref()]).finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View
        testID="app-loading"
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.surface,
        }}
      >
        <ActivityIndicator color={colors.brandPrimary} />
        <Text style={{ marginTop: 12, color: colors.muted }}>جارٍ التحميل...</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <KeyboardProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.surface },
                }}
              />
            </KeyboardProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
