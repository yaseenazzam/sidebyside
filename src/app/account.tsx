import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/session/action-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useSession } from '@/context/session-context';

export default function AccountScreen() {
  const { user, signOut } = useAuth();
  const { runner, clearRun } = useSession();
  const isRunning = runner?.status === 'running';

  // Signing out replaces this screen with sign-in.
  function clearRunAndSignOut() {
    clearRun();
    signOut();
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.content}>
        {user ? (
          <>
            <ThemedText themeColor="textSecondary">Signed in as</ThemedText>
            <ThemedText selectable style={styles.email}>
              {user.email ?? 'Unknown email'}
            </ThemedText>
            <ActionButton
              label="Sign out"
              variant="outline"
              disabled={isRunning}
              onPress={clearRunAndSignOut}
            />
            {isRunning && (
              <ThemedText type="small" themeColor="textSecondary">
                Finish your run before signing out.
              </ThemedText>
            )}
          </>
        ) : (
          <ThemedText>You&apos;ve been signed out. You can sign in again after your run.</ThemedText>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  email: { fontSize: 20, lineHeight: 28, fontWeight: 700, marginBottom: Spacing.three },
});
