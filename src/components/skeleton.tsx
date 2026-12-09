import { useEffect, useMemo, useState } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';

import { useReducedMotion } from '@/lib/reduced-motion';
import { Radii, Spacing, useColors, type ColorPalette } from '@/theme';

/** A slow, gentle pulse so the outlines read as "loading". Holds still when the phone asks for less motion. */
function usePulse() {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduced]);
  return opacity;
}

function Bar({ width, height = 12, color }: { width: DimensionValue; height?: number; color: string }) {
  return <View style={{ width, height, borderRadius: 6, backgroundColor: color }} />;
}

/** Grey outlines of listing cards, two to a row, shown while a grid of parts loads. */
export function ListingGridSkeleton({ rows = 2 }: { rows?: number }) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const opacity = usePulse();
  return (
    <Animated.View style={[styles.grid, { opacity }]} accessibilityLabel="Loading parts" accessibilityRole="progressbar">
      {Array.from({ length: rows * 2 }, (_, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.image} />
          <View style={styles.cardBody}>
            <Bar width="80%" height={14} color={Colors.cardImage} />
            <Bar width="60%" color={Colors.cardImage} />
            <Bar width="45%" color={Colors.cardImage} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

/** Grey outlines of list rows (chats, offers, alerts, deals), shown while a list loads. */
export function RowListSkeleton({ rows = 4 }: { rows?: number }) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const opacity = usePulse();
  return (
    <Animated.View style={[styles.rows, { opacity }]} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.row}>
          <View style={styles.avatar} />
          <View style={styles.rowBody}>
            <Bar width="55%" height={14} color={Colors.cardImage} />
            <Bar width="85%" color={Colors.cardImage} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: Spacing.md,
      paddingHorizontal: Spacing.xl,
      paddingTop: Spacing.sm,
    },
    card: {
      width: '47.5%',
      backgroundColor: Colors.card,
      borderRadius: Radii.md,
      overflow: 'hidden',
    },
    image: {
      height: 108,
      backgroundColor: Colors.cardImage,
    },
    cardBody: {
      padding: Spacing.md,
      gap: Spacing.sm,
    },
    rows: {
      paddingHorizontal: Spacing.xl,
      paddingTop: Spacing.md,
      gap: Spacing.md,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      backgroundColor: Colors.card,
      borderRadius: 16,
      padding: Spacing.lg,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: Colors.cardImage,
    },
    rowBody: {
      flex: 1,
      gap: Spacing.sm,
    },
  });
}
