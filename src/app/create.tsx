import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/session/action-button';
import { RunnerLanes } from '@/components/session/runner-lanes';
import { VisibilityPicker } from '@/components/session/visibility-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useSession } from '@/context/session-context';

export default function CreateRunScreen() {
  const { session, runner, createRun, changeVisibility, startRun, clearRun } = useSession();
  const [isLeaving, setIsLeaving] = useState(false);

  if (!session || !runner) {
    return (
      <ThemedView style={styles.empty}>
        {/* Stay blank while the screen closes after cancelling. */}
        {!isLeaving && <ActionButton label="Create a Run" onPress={createRun} />}
      </ThemedView>
    );
  }

  // Starting the run moves the host on from setup.
  if (runner.status !== 'not_started') {
    return <Redirect href="/run" />;
  }

  function cancelRun() {
    setIsLeaving(true);
    clearRun();
    router.dismissTo('/');
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Your run is ready
          </ThemedText>
          <RunnerLanes session={session} runnerId={runner.runnerId} />

          <View style={styles.section}>
            <ThemedText style={styles.heading}>Who can join?</ThemedText>
            <VisibilityPicker value={session.visibility} onChange={changeVisibility} />
          </View>

          {session.visibility === 'closed' ? (
            <InviteCard inviteCode={session.inviteCode} />
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              Preview: your run isn&apos;t listed yet. People will be able to find open runs once
              online sessions launch.
            </ThemedText>
          )}

          <View style={styles.actions}>
            <ActionButton label="Start run" onPress={startRun} />
            <ActionButton label="Cancel run" variant="plain" onPress={cancelRun} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function InviteCard({ inviteCode }: { inviteCode: string }) {
  const [shareFailed, setShareFailed] = useState(false);

  async function shareInvite() {
    setShareFailed(false);
    try {
      // The result is ignored: Android reports "shared" even when dismissed.
      await Share.share({
        message: `Run with me on SideBySide. My invite code is ${inviteCode}. The app is still being built, so you can't join with it just yet.`,
      });
    } catch {
      setShareFailed(true);
    }
  }

  return (
    <View style={styles.section}>
      <View style={styles.inviteRow}>
        <View>
          <ThemedText type="small" themeColor="textSecondary">
            Invite code
          </ThemedText>
          <ThemedText selectable style={styles.code}>
            {inviteCode}
          </ThemedText>
        </View>
        <ActionButton label="Invite" variant="outline" onPress={shareInvite} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Preview: friends can&apos;t join with this code yet.
      </ThemedText>
      {shareFailed && (
        <ThemedText type="small" accessibilityLiveRegion="polite">
          Couldn&apos;t open sharing. You can still copy the code above.
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  empty: { flex: 1, justifyContent: 'center', padding: Spacing.four },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.four,
  },
  title: { fontSize: 28, lineHeight: 36, fontWeight: 700 },
  heading: { fontSize: 18, fontWeight: 700 },
  section: { gap: Spacing.two },
  inviteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  code: { fontSize: 26, lineHeight: 34, fontWeight: 700, letterSpacing: 2 },
  actions: { marginTop: 'auto', gap: Spacing.two },
});
