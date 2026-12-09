import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

type EmptyStateProps = {
  /** A large icon from `icons.tsx`, drawn inside the round badge. */
  icon: ReactNode;
  title: string;
  text: string;
  /** The next step, shown as the orange button. */
  action?: { label: string; onPress: () => void };
};

/** What an empty list shows: a small drawing with the brand's price tag, a title, one line, and a next step. */
export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <View style={styles.wrap}>
      <View style={styles.badge} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {icon}
        <View style={styles.tag}>
          <View style={styles.tagHole} />
          <Text style={styles.tagText}>$</Text>
        </View>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.text}>{text}</Text>
      {action ? (
        <View style={styles.action}>
          <Button label={action.label} variant="primary" onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    wrap: {
      alignItems: 'center',
      paddingHorizontal: Spacing.xxl,
      paddingVertical: Spacing.xxxl,
      gap: Spacing.sm,
    },
    badge: {
      width: 112,
      height: 112,
      borderRadius: 56,
      backgroundColor: Colors.cardImage,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.sm,
    },
    tag: {
      position: 'absolute',
      right: 2,
      bottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingLeft: 7,
      paddingRight: 9,
      height: 28,
      borderRadius: 8,
      backgroundColor: Colors.accent,
      transform: [{ rotate: '-10deg' }],
    },
    tagHole: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: Colors.accentInk,
    },
    tagText: {
      fontFamily: Fonts.display,
      fontSize: 15,
      color: Colors.accentInk,
    },
    title: {
      fontFamily: Fonts.display,
      fontSize: 22,
      lineHeight: 28,
      color: Colors.ink,
      textAlign: 'center',
    },
    text: {
      fontFamily: Fonts.bodyRegular,
      fontSize: Type.body,
      lineHeight: 22,
      color: Colors.muted,
      textAlign: 'center',
      maxWidth: 300,
    },
    action: {
      marginTop: Spacing.md,
      alignSelf: 'stretch',
      maxWidth: 320,
      width: '100%',
    },
  });
}
