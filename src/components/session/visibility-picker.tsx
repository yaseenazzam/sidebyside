import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { SessionVisibility } from '@/types/session';

const OPTIONS: { value: SessionVisibility; label: string; description: string }[] = [
  { value: 'closed', label: 'Closed', description: 'Only people you invite' },
  { value: 'open', label: 'Open', description: 'Anyone on SideBySide' },
];

type VisibilityPickerProps = {
  value: SessionVisibility;
  onChange: (value: SessionVisibility) => void;
};

export function VisibilityPicker({ value, onChange }: VisibilityPickerProps) {
  const theme = useTheme();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Who can join?" style={styles.group}>
      {OPTIONS.map((option) => {
        const checked = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            accessibilityLabel={`${option.label}. ${option.description}`}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              { backgroundColor: theme.backgroundElement },
              checked && styles.checkedOption,
              pressed && styles.pressed,
            ]}>
            <View style={[styles.radio, { borderColor: theme.textSecondary }]}>
              {checked && <View style={[styles.dot, { backgroundColor: theme.text }]} />}
            </View>
            <View style={styles.optionText}>
              <ThemedText style={styles.label}>{option.label}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {option.description}
              </ThemedText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 64,
    padding: Spacing.three,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  checkedOption: { borderColor: Accent },
  pressed: { opacity: 0.6 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  optionText: { flex: 1 },
  label: { fontWeight: 700 },
});
