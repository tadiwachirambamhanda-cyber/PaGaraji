import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, useColors, type ColorPalette } from '@/theme';

// Longer names get smaller letters, and a second line if they still don't fit.
const LONG_LABEL = 18;

type NumberPlateProps = {
  /** What's on the plate: a car such as "Toyota Hilux 2018", never a real registration. */
  label: string;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/** A yellow Zimbabwean-style number plate with the car's make, model and year on it. */
export function NumberPlate({ label, onPress, accessibilityLabel }: NumberPlateProps) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const plate = (
    <View style={styles.plate}>
      <Text style={[styles.text, label.length > LONG_LABEL && styles.textLong]} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return plate;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      onPress={onPress}>
      {plate}
    </Pressable>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    button: {
      flexShrink: 1,
    },
    pressed: {
      opacity: 0.7,
    },
    plate: {
      flexShrink: 1,
      alignSelf: 'flex-start',
      backgroundColor: Colors.plate,
      borderWidth: 2,
      borderColor: Colors.tagInk,
      borderRadius: 5,
      paddingHorizontal: 9,
      paddingVertical: 2,
    },
    text: {
      fontFamily: Fonts.plate,
      fontSize: 19,
      lineHeight: 25,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: Colors.tagInk,
    },
    textLong: {
      fontSize: 15,
      lineHeight: 20,
      letterSpacing: 0.5,
    },
  });
}
