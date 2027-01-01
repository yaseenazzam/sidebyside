import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/session/action-button';
import { HoldButton } from '@/components/session/hold-button';
import { RunnerLanes } from '@/components/session/runner-lanes';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useSession } from '@/context/session-context';
import { calculateElapsedTime, formatClock } from '@/utils/session';

export default function RunScreen() {
  const { session, runner, finishRun, clearRun } = useSession();
  const [now, setNow] = useState(Date.now);
  const isRunning = runner?.status === 'running';

  // The tick only refreshes the display. Elapsed time comes from timestamps, so
  // it is still correct after the app has been in the background. Ticking twice a
  // second stops timer drift from skipping a displayed second.
  useEffect(() => {
    if (!isRunning) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [isRunning]);

  if (!session || !runner) {
    return <ReturnHome />;
  }

  if (runner.status === 'not_started') {
    return <Redirect href="/create" />;
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <RunnerLanes session={session} runnerId={runner.runnerId} />

          <View style={styles.timer}>
            <ThemedText themeColor="textSecondary">
              {isRunning ? 'Run time' : 'Final time'}
            </ThemedText>
            <ThemedText style={styles.time} numberOfLines={1} adjustsFontSizeToFit>
              {formatClock(calculateElapsedTime(runner, now))}
            </ThemedText>
          </View>

          <View style={styles.metrics}>
            <UnavailableMetric label="Distance" />
            <UnavailableMetric label="Pace /km" />
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
            Distance and pace aren&apos;t tracked yet.
          </ThemedText>

          <View style={styles.actions}>
            {isRunning ? (
              <HoldButton label="Hold to finish" accessibilityLabel="Finish run" onHold={finishRun} />
            ) : (
              // Clearing the session makes this screen return Home.
              <ActionButton label="Done" onPress={clearRun} />
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

/** Goes back to the existing Home screen instead of stacking a second one. */
function ReturnHome() {
  useFocusEffect(useCallback(() => router.dismissTo('/'), []));
  return <ThemedView style={styles.screen} />;
}

function UnavailableMetric({ label }: { label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: not available`} style={styles.metric}>
      <ThemedText style={styles.metricValue}>—</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.four,
  },
  timer: { alignItems: 'center', marginTop: Spacing.four },
  time: { fontSize: 80, lineHeight: 96, fontWeight: 800, fontVariant: ['tabular-nums'] },
  metrics: { flexDirection: 'row' },
  metric: { flex: 1, alignItems: 'center' },
  metricValue: { fontSize: 26, lineHeight: 34, fontWeight: 700 },
  centered: { textAlign: 'center' },
  actions: { marginTop: 'auto' },
});
