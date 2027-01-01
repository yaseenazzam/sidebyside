import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/session/action-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';
import { getSignInErrorMessage, isRateLimited } from '@/utils/auth';

// Supabase sends at most one code per address in this time.
const RESEND_DELAY_MS = 60_000;

export default function SignInScreen() {
  const { isSigningOut } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isEnteringCode, setIsEnteringCode] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(Date.now);

  const secondsUntilResend = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const isWaiting = secondsUntilResend > 0;

  // Uses timestamps so the wait is still right after switching to the mail app.
  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isWaiting]);

  function waitForCode() {
    const startedAt = Date.now();
    setNow(startedAt);
    setResendAt(startedAt + RESEND_DELAY_MS);
    setIsEnteringCode(true);
  }

  async function sendCode() {
    setIsPending(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
      if (error) {
        throw error;
      }
      setCode('');
      waitForCode();
    } catch (error) {
      setMessage(getSignInErrorMessage(error));
      // An earlier code may have arrived, so let them enter it.
      if (isRateLimited(error)) {
        waitForCode();
      }
    }
    setIsPending(false);
  }

  async function verifyCode() {
    setIsPending(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.replace(/\s/g, ''),
        type: 'email',
      });
      if (error) {
        throw error;
      }
      // Signing in replaces this screen with Home.
    } catch (error) {
      setMessage(getSignInErrorMessage(error));
    }
    setIsPending(false);
  }

  function changeEmail() {
    setIsEnteringCode(false);
    setCode('');
    setMessage(null);
  }

  if (isSigningOut) {
    return (
      <ThemedView style={[styles.screen, styles.signingOut]}>
        <ThemedText accessibilityLiveRegion="polite">Signing out…</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets>
          <ThemedText accessibilityRole="header" style={styles.title}>
            {isEnteringCode ? 'Enter your code' : 'Sign in to SideBySide'}
          </ThemedText>

          {isEnteringCode ? (
            <>
              <ThemedText themeColor="textSecondary">
                Use the latest code sent to {email.trim()}. It may be in your spam folder.
              </ThemedText>
              <Field
                key="code"
                accessibilityLabel="Sign-in code"
                placeholder="Code"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                autoFocus
              />
            </>
          ) : (
            <>
              <ThemedText themeColor="textSecondary">
                We&apos;ll email you a code. New here? This creates your account.
              </ThemedText>
              <Field
                key="email"
                accessibilityLabel="Email address"
                placeholder="Email address"
                value={email}
                onChangeText={setEmail}
                editable={!isPending}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
              />
            </>
          )}

          {message && <ThemedText accessibilityLiveRegion="polite">{message}</ThemedText>}

          {isEnteringCode ? (
            <>
              <ActionButton
                label="Sign in"
                disabled={isPending || code.trim() === ''}
                onPress={verifyCode}
              />
              <ActionButton
                label={isWaiting ? `Send a new code in ${secondsUntilResend}s` : 'Send a new code'}
                variant="outline"
                disabled={isPending || isWaiting}
                onPress={sendCode}
              />
              <ActionButton
                label="Change email"
                variant="plain"
                disabled={isPending}
                onPress={changeEmail}
              />
            </>
          ) : (
            <ActionButton
              label={isPending ? 'Sending…' : 'Email me a code'}
              disabled={isPending || email.trim() === ''}
              onPress={sendCode}
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function Field(props: TextInputProps) {
  const theme = useTheme();

  return (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      style={[
        styles.field,
        { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.textSecondary },
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  signingOut: { alignItems: 'center', justifyContent: 'center' },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  title: { fontSize: 28, lineHeight: 36, fontWeight: 700 },
  field: {
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 18,
  },
});
