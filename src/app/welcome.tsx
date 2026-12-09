import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChipSelect } from '@/components/chip-select';
import { ZIMBABWE_CITIES } from '@/components/location-sheet';
import { Logo } from '@/components/logo';
import { PriceTagHero } from '@/components/price-tag-hero';
import { saveProfile, useProfile } from '@/store/profile';
import { updateSettings } from '@/store/settings';
import { ForceDarkColors, Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

const CITY_OPTIONS = ZIMBABWE_CITIES.map((c) => ({ id: c, label: c }));

// The same charcoal as the splash (app.json), so opening the app is one continuous dark moment.
const CHARCOAL = '#211D18';
const PLATE_YELLOW = '#FFC91F';

/** Shown once, on first launch. Always dark, whatever the theme setting. */
export default function WelcomeScreen() {
  return (
    <ForceDarkColors>
      <Welcome />
    </ForceDarkColors>
  );
}

function Welcome() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useProfile();

  const points = [
    { dot: Colors.accent, text: 'Sellers across Zimbabwe, prices in US$' },
    { dot: PLATE_YELLOW, text: 'Imports from Dubai and China' },
    { dot: '#FFFFFF', text: 'Can’t find it? Post it, name your price' },
  ];

  const finish = (href: '/' | '/post?view=sell') => {
    updateSettings({ onboarded: true });
    router.replace(href);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.xxl, paddingBottom: insets.bottom + Spacing.xl }]}>
      <StatusBar style="light" />
      <Logo size={26} onDark />

      <Text style={styles.title} accessibilityRole="header">
        {'Every part.\nEvery corner\nof '}
        <Text style={styles.titleAccent}>Zim.</Text>
      </Text>

      <PriceTagHero />

      <View style={styles.points}>
        {points.map((point) => (
          <View key={point.text} style={styles.point}>
            <View style={[styles.dot, { backgroundColor: point.dot }]} />
            <Text style={styles.pointText}>{point.text}</Text>
          </View>
        ))}
      </View>

      <View style={styles.bottom}>
        <View style={styles.field}>
          <Text style={styles.label}>Where are you?</Text>
          <ChipSelect options={CITY_OPTIONS} value={profile.city} onChange={(city) => saveProfile({ ...profile, city })} />
        </View>

        <View style={styles.actions}>
          <Button label="Find a part" variant="secondary" onPress={() => finish('/')} />
          <Button label="I want to sell parts" variant="outline" onPress={() => finish('/post?view=sell')} />
        </View>
      </View>
    </ScrollView>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: CHARCOAL,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: Spacing.xl,
      gap: Spacing.lg,
    },
    title: {
      marginTop: Spacing.md,
      fontFamily: Fonts.headingBold,
      fontSize: 42,
      lineHeight: 44,
      letterSpacing: -1,
      color: '#FFFFFF',
    },
    titleAccent: {
      color: Colors.accent,
    },
    points: {
      gap: Spacing.md,
    },
    point: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    pointText: {
      flex: 1,
      fontFamily: Fonts.bodyRegular,
      fontSize: Type.body + 1,
      lineHeight: 21,
      color: Colors.ink,
    },
    // Pushed to the bottom on tall phones; on short ones the screen scrolls instead.
    bottom: {
      marginTop: 'auto',
      paddingTop: Spacing.sm,
      gap: Spacing.lg,
    },
    field: {
      gap: Spacing.sm,
    },
    label: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.small,
      color: Colors.muted,
    },
    actions: {
      gap: Spacing.md,
    },
  });
}
