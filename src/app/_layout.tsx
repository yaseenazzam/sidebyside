import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { SessionProvider } from "@/context/session-context";

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <SessionProvider>
        {/* On iOS 26+ headers are transparent by default and cover the content. */}
        <Stack screenOptions={{ headerTransparent: false }}>
          {/* The title is hidden here but labels the back button on other screens. */}
          <Stack.Screen
            name="index"
            options={{ title: "Home", headerShown: false }}
          />
          <Stack.Screen name="create" options={{ title: "Create a Run" }} />
          <Stack.Screen name="run" options={{ title: "Your Run" }} />
          <Stack.Screen name="join" options={{ title: "Join a Run" }} />
        </Stack>
      </SessionProvider>
    </ThemeProvider>
  );
}
