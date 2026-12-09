import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { selectionChange } from '@/lib/haptics';
import { Fonts, Shadows, Type, useColors, type ColorPalette } from '@/theme';

type SegmentedControlProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  /** Content-width choices, left-aligned, for secondary controls. */
  compact?: boolean;
};

/** A soft pill switch: the chosen option sits on a raised card inside a grey track. */
export function SegmentedControl<T extends string>({ options, value, onChange, compact }: SegmentedControlProps<T>) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <View style={[styles.track, compact && styles.trackCompact]}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            accessibilityRole="button"
            key={option}
            accessibilityState={{ selected: active }}
            style={[styles.option, compact ? styles.optionCompact : styles.optionFill, active && styles.optionActive]}
            onPress={() => {
              selectionChange();
              onChange(option);
            }}>
            <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    track: {
      flexDirection: 'row',
      padding: 4,
      gap: 4,
      borderRadius: 16,
      backgroundColor: Colors.cardImage,
    },
    trackCompact: {
      alignSelf: 'flex-start',
    },
    option: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
    },
    // Equal-width choices share the row. Don't combine `flex` with basis overrides:
    // on iOS `flex: 1` wins and squeezes the label to zero width.
    optionFill: {
      flex: 1,
    },
    optionCompact: {
      paddingHorizontal: 18,
    },
    optionActive: {
      backgroundColor: Colors.card,
      ...Shadows.sm,
    },
    label: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.body,
    },
    labelActive: {
      color: Colors.ink,
    },
    labelInactive: {
      color: Colors.muted,
    },
  });
}
