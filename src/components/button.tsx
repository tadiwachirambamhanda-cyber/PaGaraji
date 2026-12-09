import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { tapLight } from '@/lib/haptics';
import { Fonts, Spacing, useColors, type ColorPalette } from '@/theme';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'whatsapp';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: ReactNode;
};

export function Button({ label, onPress, variant = 'primary', icon }: ButtonProps) {
  const Colors = useColors();
  const { styles, variantStyles, variantLabelStyles } = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        pressed && styles.pressed,
      ]}
      onPress={() => {
        tapLight();
        onPress?.();
      }}>
      {icon}
      <Text style={[styles.label, variantLabelStyles[variant]]}>{label}</Text>
    </Pressable>
  );
}

function createStyles(Colors: ColorPalette) {
  const styles = StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      minHeight: 56,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.xl,
      borderRadius: 18,
    },
    pressed: {
      opacity: 0.85,
      transform: [{ scale: 0.98 }],
    },
    label: {
      fontFamily: Fonts.headingBold,
      fontSize: 17,
    },
  });

  const variantStyles = StyleSheet.create({
    // The main action everywhere is the brand orange, the same as Home's "Ask sellers".
    primary: { backgroundColor: Colors.accent },
    secondary: { backgroundColor: Colors.accent },
    outline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: Colors.ink },
    whatsapp: { backgroundColor: Colors.whatsapp },
  });

  const variantLabelStyles = StyleSheet.create({
    // Constant dark ink on the constant orange fill, in both themes.
    primary: { color: Colors.accentInk },
    // Sits on the constant accent fill, not the screen background — needs the
    // matching constant ink (`accentInk`), not `ink` (which now flips light in
    // dark mode and would wash out against the still-orange fill).
    secondary: { color: Colors.accentInk },
    outline: { color: Colors.ink },
    whatsapp: { color: Colors.accentInk },
  });

  return { styles, variantStyles, variantLabelStyles };
}
