import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';

type ActionButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: 'primary' | 'outline' | 'plain';
};

export function ActionButton({ label, variant = 'primary', ...rest }: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, styles[variant], (pressed || rest.disabled) && styles.pressed]}
      {...rest}>
      <ThemedText style={[styles.label, variant === 'primary' && styles.primaryLabel]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: 14,
  },
  primary: { backgroundColor: Accent },
  outline: { borderWidth: 2, borderColor: Accent },
  plain: {},
  pressed: { opacity: 0.6 },
  label: { textAlign: 'center', fontWeight: 600 },
  primaryLabel: { color: '#FFFFFF' },
});
