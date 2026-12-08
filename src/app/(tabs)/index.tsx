import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeMap } from '@/components/home-map';
import { BellIcon } from '@/components/icons';
import { Logo } from '@/components/logo';
import { RequestSheet } from '@/components/request-sheet';
import { tapLight } from '@/lib/haptics';
import { refreshAll } from '@/lib/refresh';
import { useAllListings } from '@/store/my-listings';
import { useOpenRequests } from '@/store/open-requests';
import { initialsOf, useProfile } from '@/store/profile';
import { useSettings, useSettingsHydrated } from '@/store/settings';
import { openSidebar } from '@/store/sidebar';
import { Fonts, Shadows, Spacing, Type, useColors, type ColorPalette } from '@/theme';

const TOP_BUTTON = 44;

/** Home: sellers and requests on the map, and a sheet to name a part and a price. */
export default function HomeScreen() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { onboarded } = useSettings();
  const hydrated = useSettingsHydrated();
  const profile = useProfile();
  const listings = useAllListings();
  const openRequests = useOpenRequests();
  const [sheetHeight, setSheetHeight] = useState(0);

  // Listings, requests and supplier status can change from outside this phone, so re-fetch them
  // every time you land back on Home rather than only when the app first opens.
  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, []),
  );

  // The sheet gets shorter while the keyboard is open. Keep its full height, so the map
  // behind it doesn't jump around as you type.
  const keepTallest = useCallback((height: number) => setSheetHeight((current) => Math.max(current, height)), []);

  // First launch: show the welcome screen once. Wait until saved settings are read so
  // returning users never see it flash.
  if (hydrated && !onboarded) return <Redirect href="/welcome" />;

  const top = insets.top + Spacing.sm;

  return (
    <View style={styles.screen}>
      <HomeMap listings={listings} requests={openRequests} topInset={top + TOP_BUTTON} bottomInset={sheetHeight} />

      <View style={[styles.topBar, { top }]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Menu"
          style={({ pressed }) => [styles.round, pressed && styles.pressed]}
          onPress={() => {
            tapLight();
            openSidebar();
          }}>
          <Text style={styles.initials}>{initialsOf(profile.name)}</Text>
        </Pressable>
        <View style={styles.logo}>
          <Logo size={19} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={({ pressed }) => [styles.round, pressed && styles.pressed]}
          onPress={() => router.push('/(tabs)/activity?mode=matches')}>
          <BellIcon size={22} color={Colors.ink} />
        </Pressable>
      </View>

      {/* Outside the map, so opening the keyboard lifts the sheet without resizing the map. */}
      <KeyboardAvoidingView behavior="padding" style={[styles.lift, { paddingTop: top }]} pointerEvents="box-none">
        <RequestSheet listings={listings} onHeight={keepTallest} />
      </KeyboardAvoidingView>
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: Colors.cardImage,
    },
    topBar: {
      position: 'absolute',
      left: Spacing.lg,
      right: Spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    round: {
      width: TOP_BUTTON,
      height: TOP_BUTTON,
      borderRadius: TOP_BUTTON / 2,
      backgroundColor: Colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      ...Shadows.md,
    },
    initials: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    logo: {
      height: TOP_BUTTON,
      justifyContent: 'center',
      paddingHorizontal: Spacing.lg,
      borderRadius: TOP_BUTTON / 2,
      backgroundColor: Colors.card,
      ...Shadows.md,
    },
    lift: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    pressed: {
      opacity: 0.75,
    },
  });
}
