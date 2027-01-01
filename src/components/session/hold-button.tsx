import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';

const HOLD_DURATION_MS = 1000;
const RELEASE_DURATION_MS = 150;

type HoldButtonProps = {
  /** Visible text, which should tell the user to hold. */
  label: string;
  /** What the button does, for screen readers, which activate it without holding. */
  accessibilityLabel: string;
  onHold: () => void;
};

/**
 * Runs onHold only after being held down, so an accidental tap does nothing.
 *
 * The hold is timed here because Pressable's onLongPress cancels when the finger
 * moves more than 10 points, which is easy to do while running.
 */
export function HoldButton({ label, accessibilityLabel, onHold }: HoldButtonProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [progress] = useState(() => new Animated.Value(0));

  function animateTo(toValue: number, duration: number) {
    Animated.timing(progress, {
      toValue,
      duration,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }

  function cancelTimer() {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }

  function startHold() {
    cancelTimer();
    timer.current = setTimeout(onHold, HOLD_DURATION_MS);
    animateTo(1, HOLD_DURATION_MS);
  }

  function endHold() {
    cancelTimer();
    animateTo(0, RELEASE_DURATION_MS);
  }

  useEffect(() => cancelTimer, []);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      // A screen reader double tap arrives as a tap on iOS and an action on Android.
      onAccessibilityTap={onHold}
      accessibilityActions={[{ name: 'activate', label: accessibilityLabel }]}
      onAccessibilityAction={onHold}
      onPressIn={startHold}
      onPressOut={endHold}
      style={styles.button}>
      <Animated.View style={[styles.progress, { transform: [{ scaleX: progress }] }]} />
      <ThemedText style={styles.label}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 64,
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Accent,
  },
  progress: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0B2E8F',
    transformOrigin: 'left',
  },
  label: { textAlign: 'center', fontWeight: 600, color: '#FFFFFF' },
});
