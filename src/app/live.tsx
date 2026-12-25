import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { SessionParticipant } from "@/types/session";
import { calculateElapsedTime } from "@/utils/session";

function sampleRunner(id: string, now: number, seconds: number, distanceKm: number,
  paceSecondsPerKm: number | null): SessionParticipant {
  const startedAt = now - seconds * 1000;
  return {
    runnerId: id, sessionId: "preview", status: "running",
    joinedAt: startedAt, startedAt, finishedAt: null,
    stats: { distanceKm, paceSecondsPerKm },
  };
}

function clock(seconds: number | null) {
  if (seconds === null) return "—";
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

export default function LivePreview() {
  const [now, setNow] = useState(Date.now);
  const [you] = useState(() => sampleRunner("me", now, 1934, 6.42, 301));
  const [alex] = useState(() => sampleRunner("alex", now, 1072, 3.21, 334));
  const [reaction, setReaction] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const elapsed = calculateElapsedTime(you, now);
  // Both sample runners are still running, so the later start begins the overlap.
  const together = Math.min(elapsed, calculateElapsedTime(alex, now));

  return (
    <SafeAreaView style={s.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.row}>
          <Text style={s.brand}>{"// SideBySide"}</Text>
          <Text style={s.blue}>PREVIEW</Text>
        </View>

        <Text style={s.title}>{clock(together)} together</Text>
        <Text style={s.distance} adjustsFontSizeToFit numberOfLines={1}>
          {you.stats.distanceKm.toFixed(2)}<Text style={s.unit}> km</Text>
        </Text>
        <View style={s.row}>
          <Metric label="Pace /km" value={clock(you.stats.paceSecondsPerKm)} />
          <Metric label="Run time" value={clock(elapsed)} />
          <Metric label="Heart rate" value="—" />
        </View>

        <View style={s.card}>
          <View style={s.row}>
            <Text style={[s.title, s.blue]}>Alex</Text>
            <Text style={s.status}>● Running</Text>
          </View>
          <View style={s.row}>
            <Metric label="Distance" value={alex.stats.distanceKm.toFixed(2) + " km"} />
            <Metric label="Pace /km" value={clock(alex.stats.paceSecondsPerKm)} />
          </View>
        </View>
        <View style={s.row}>
          {["Nice!", "Keep it up", "Strong!"].map((message) => (
            <Pressable key={message} accessibilityRole="button"
              onPress={() => setReaction(message)}
              style={({ pressed }) => [s.button, pressed && s.pressed]}>
              <Text style={s.action}>{message}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.label} accessibilityLiveRegion="polite">
          {reaction ? "Preview only · " + reaction : "Sample stats · No recording"}
        </Text>
        <Pressable accessibilityRole="button" style={s.exit}
          onPress={() => router.canGoBack() ? router.back() : router.replace("/")}>
          <Text style={s.action}>Leave preview</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.metric}>
      <Text style={s.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={s.label}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0D0D0F" },
  content: { flexGrow: 1, justifyContent: "space-between", padding: 20, gap: 18 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  brand: { color: "white", fontSize: 23, fontWeight: "900", fontStyle: "italic" },
  blue: { color: "#91B4D5" },
  status: { color: "#A8CC98" },
  title: { color: "white", textAlign: "center", fontSize: 21, fontWeight: "700" },
  distance: { color: "white", textAlign: "center", fontSize: 88, fontWeight: "800" },
  unit: { fontSize: 32 },
  metric: { flex: 1, gap: 4 },
  value: { color: "white", textAlign: "center", fontSize: 26, fontWeight: "700",
    fontVariant: ["tabular-nums"] },
  label: { color: "#B5B5BF", textAlign: "center" },
  card: { backgroundColor: "#242426", borderRadius: 20, padding: 18, gap: 16 },
  button: { flex: 1, justifyContent: "center", backgroundColor: "#303033",
    borderRadius: 14, minHeight: 56, padding: 6 },
  pressed: { opacity: 0.6 },
  action: { color: "white", fontWeight: "600", textAlign: "center" },
  exit: { borderWidth: 1, borderColor: "#AAA", borderRadius: 14, padding: 16 },
});
