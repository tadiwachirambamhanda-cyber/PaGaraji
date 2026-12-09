import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

/** Height of the pinned bar without the phone's bottom inset; forms pad their scroll area by this. */
export const BOTTOM_BAR_HEIGHT = 56 + Spacing.md * 2;

/** A white rounded group of fields, like the request sheet on Home. */
export function FormCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Pins the screen's main action at the bottom, near the thumb. */
export function BottomBar({ children }: { children: ReactNode }) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const insets = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>{children}</View>;
}

/** Shared label, filled text box and hint styles for every form. */
export function useFormStyles() {
  const Colors = useColors();
  return useMemo(() => createFieldStyles(Colors), [Colors]);
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    card: {
      backgroundColor: Colors.card,
      borderRadius: 20,
      padding: Spacing.lg,
      gap: Spacing.md,
    },
    bar: {
      paddingHorizontal: Spacing.xl,
      paddingTop: Spacing.md,
      backgroundColor: Colors.card,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Colors.border,
      gap: Spacing.sm,
    },
  });
}

function createFieldStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    field: {
      gap: Spacing.sm,
    },
    label: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    input: {
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: Colors.background,
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.md,
      fontFamily: Fonts.bodyRegular,
      fontSize: 17,
      color: Colors.ink,
    },
    inputMultiline: {
      minHeight: 104,
      textAlignVertical: 'top',
    },
    hint: {
      fontFamily: Fonts.bodyRegular,
      fontSize: Type.small,
      lineHeight: 18,
      color: Colors.muted,
    },
  });
}
