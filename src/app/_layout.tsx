import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { SessionProvider, useSession } from "@/context/session-context";
import { canUseApp } from "@/utils/auth";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AuthProvider>
        <UserSession />
      </AuthProvider>
    </ThemeProvider>
  );
}

function UserSession() {
  const { user } = useAuth();
  return (
    <SessionProvider userId={user?.id ?? null}>
      <RootNavigator />
    </SessionProvider>
  );
}

function RootNavigator() {
  const { user } = useAuth();
  const { runner } = useSession();
  const isAllowed = canUseApp(user?.id ?? null, runner);

  return (
    // On iOS 26+ headers are transparent by default and cover the content.
    <Stack screenOptions={{ headerTransparent: false }}>
      {/* List every screen here: unlisted ones can be opened while signed out. */}
      <Stack.Protected guard={isAllowed}>
        {/* The title is hidden here but labels the back button on other screens. */}
        <Stack.Screen
          name="index"
          options={{ title: "Home", headerShown: false }}
        />
        <Stack.Screen name="create" options={{ title: "Create a Run" }} />
        <Stack.Screen name="run" options={{ title: "Your Run" }} />
        <Stack.Screen name="join" options={{ title: "Join a Run" }} />
        <Stack.Screen name="account" options={{ title: "Account" }} />
        <Stack.Screen name="live" />
        <Stack.Screen name="explore" />
      </Stack.Protected>
      <Stack.Protected guard={!isAllowed}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
