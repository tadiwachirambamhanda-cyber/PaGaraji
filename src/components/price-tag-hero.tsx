import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Fonts, useColors, type ColorPalette } from '@/theme';

/**
 * Two tilted price tags — a seller's $35 and the buyer's $30 offer — that show
 * "name your price" at a glance on the welcome screen. Decoration with one
 * spoken summary, so a screen reader hears a sentence instead of loose numbers.
 */
export function PriceTagHero() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Example: brake pads listed at 35 dollars, your offer 30 dollars">
      <View style={styles.tag}>
        <View style={styles.hole} />
        <Text style={styles.tagLabel}>Brake pads · Corolla</Text>
        <Text style={styles.tagPrice}>$35</Text>
      </View>
      <View style={styles.offer}>
        <Text style={styles.offerLabel}>YOUR OFFER</Text>
        <Text style={styles.offerPrice}>$30</Text>
      </View>
    </View>
  );
}

// The tags are printed things, so they keep their own fixed colours in both themes.
const TAG_INK = '#211D18';
const TAG_PAPER = '#FFFFFF';
const TAG_MUTED = '#5A5C57';

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    wrap: {
      height: 150,
    },
    tag: {
      position: 'absolute',
      left: 4,
      top: 10,
      transform: [{ rotate: '-6deg' }],
      backgroundColor: TAG_PAPER,
      borderWidth: 3,
      borderColor: TAG_INK,
      borderRadius: 16,
      paddingTop: 12,
      paddingBottom: 8,
      paddingLeft: 30,
      paddingRight: 18,
      // A hard offset shadow in the accent, like the mockup — `boxShadow` works on iOS, Android and web.
      boxShadow: `6px 6px 0px ${Colors.accent}`,
    },
    hole: {
      position: 'absolute',
      left: 10,
      top: 22,
      width: 10,
      height: 10,
      borderRadius: 5,
      borderWidth: 3,
      borderColor: TAG_INK,
    },
    tagLabel: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: 14,
      color: TAG_MUTED,
    },
    tagPrice: {
      fontFamily: Fonts.headingBold,
      fontSize: 44,
      lineHeight: 50,
      color: TAG_INK,
    },
    offer: {
      position: 'absolute',
      left: 196,
      top: 64,
      transform: [{ rotate: '5deg' }],
      backgroundColor: Colors.accent,
      borderRadius: 14,
      paddingVertical: 10,
      paddingHorizontal: 14,
      boxShadow: '4px 4px 0px rgba(0, 0, 0, 0.45)',
    },
    offerLabel: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: 13,
      color: Colors.accentInk,
    },
    offerPrice: {
      fontFamily: Fonts.headingBold,
      fontSize: 30,
      lineHeight: 36,
      color: Colors.accentInk,
    },
  });
}
