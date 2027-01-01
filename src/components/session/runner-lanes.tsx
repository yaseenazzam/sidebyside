import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RunningSession, SessionParticipant } from '@/types/session';
import { MAX_PARTICIPANTS } from '@/utils/session';

const STATUS_LABELS: Record<SessionParticipant['status'], string> = {
  not_started: 'Ready',
  running: 'Running',
  finished: 'Finished',
};

type RunnerLanesProps = {
  session: RunningSession;
  /** The runner using this device, shown as "You". */
  runnerId: string;
};

/** One lane per place in the session, side by side. Empty places are dashed. */
export function RunnerLanes({ session, runnerId }: RunnerLanesProps) {
  const theme = useTheme();

  return (
    <View style={styles.lanes}>
      {Array.from({ length: MAX_PARTICIPANTS }, (_, index) => {
        const participant = session.participants[index];

        if (!participant) {
          return (
            <View
              key={index}
              accessible
              style={[styles.lane, styles.emptyLane, { borderColor: theme.textSecondary }]}>
              <ThemedText style={styles.name}>Partner</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Not joined
              </ThemedText>
            </View>
          );
        }

        return (
          <ThemedView
            key={participant.runnerId}
            accessible
            type="backgroundElement"
            style={[styles.lane, styles.filledLane]}>
            <ThemedText style={styles.name}>
              {participant.runnerId === runnerId ? 'You' : 'Partner'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {STATUS_LABELS[participant.status]}
            </ThemedText>
          </ThemedView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lanes: { flexDirection: 'row', gap: Spacing.two },
  lane: {
    flex: 1,
    minHeight: 120,
    justifyContent: 'flex-end',
    padding: Spacing.three,
    borderRadius: 18,
    borderWidth: 2,
  },
  filledLane: { borderColor: Accent },
  emptyLane: { borderStyle: 'dashed' },
  name: { fontSize: 20, lineHeight: 28, fontWeight: 700 },
});
