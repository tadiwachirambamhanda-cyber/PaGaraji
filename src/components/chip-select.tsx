import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { selectionChange } from '@/lib/haptics';
import { Fonts, Type, useColors, type ColorPalette } from '@/theme';

type ChipOption = { id: string; label: string };

type ChipSelectProps = {
  options: readonly ChipOption[];
  value: string;
  onChange: (id: string) => void;
};

/** Pill choices that wrap onto more rows, so none is ever cut off at the screen edge. */
export function ChipSelect({ options, value, onChange }: ChipSelectProps) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const active = value === option.id;
        return (
          <Pressable
            accessibilityRole="button"
            key={option.id}
            accessibilityState={{ selected: active }}
            // The chip is 40 tall; this makes the tap area 44 without changing how it looks.
            hitSlop={{ top: 2, bottom: 2 }}
            style={({ pressed }) => [styles.chip, active ? styles.chipActive : styles.chipInactive, pressed && styles.pressed]}
            onPress={() => {
              selectionChange();
              onChange(option.id);
            }}>
            <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      minHeight: 40,
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderRadius: 20,
      borderWidth: 1.5,
    },
    // `ink` flips with the theme: a charcoal pill in light mode, a light pill in dark mode.
    chipActive: {
      backgroundColor: Colors.ink,
      borderColor: Colors.ink,
    },
    chipInactive: {
      borderColor: Colors.line,
    },
    pressed: {
      opacity: 0.8,
    },
    label: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
    },
    labelActive: {
      color: Colors.background,
    },
    labelInactive: {
      color: Colors.ink,
    },
  });
}
