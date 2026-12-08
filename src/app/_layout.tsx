// Keeps listings, requests and supplier status fresh whenever the app returns to the foreground.
import '@/lib/refresh';

import { Archivo_600SemiBold, Archivo_700Bold, Archivo_800ExtraBold } from '@expo-google-fonts/archivo';
import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black';
import { Barlow_400Regular, Barlow_500Medium, Barlow_700Bold } from '@expo-google-fonts/barlow';
import { BarlowSemiCondensed_700Bold } from '@expo-google-fonts/barlow-semi-condensed';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '@/lib/reduced-motion';
import { useSettings, useSettingsHydrated } from '@/store/settings';
import { useColors, type ColorPalette } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrated = useSettingsHydrated();
  const { themeMode } = useSettings();
  const reduceMotion = useReducedMotion();
  const slideRight = reduceMotion ? 'fade' : 'slide_from_right';
  const slideUp = reduceMotion ? 'fade' : 'slide_from_bottom';
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const [fontsLoaded] = useFonts({
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_800ExtraBold,
    ArchivoBlack_400Regular,
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_700Bold,
    BarlowSemiCondensed_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded && hydrated) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, hydrated]);

  if (!fontsLoaded || !hydrated) {
    return null;
  }

  return (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.backdrop}>
        <View style={styles.frame}>
          <Stack screenOptions={{ headerShown: false, animation: reduceMotion ? 'fade' : 'default' }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="browse" options={{ animation: slideRight }} />
            <Stack.Screen name="listing/[id]" options={{ animation: slideRight }} />
            <Stack.Screen name="request/[id]" options={{ animation: slideRight }} />
            <Stack.Screen name="chat/[id]" options={{ animation: slideRight }} />
            <Stack.Screen name="my-listings" options={{ animation: slideRight }} />
            <Stack.Screen name="saved-parts" options={{ animation: slideRight }} />
            <Stack.Screen name="edit-profile" options={{ animation: slideRight }} />
            <Stack.Screen name="settings" options={{ animation: slideRight }} />
            <Stack.Screen name="become-supplier" options={{ animation: slideRight }} />
            <Stack.Screen name="my-vehicle" options={{ animation: slideRight }} />
            <Stack.Screen name="sign-in" options={{ animation: slideUp }} />
            <Stack.Screen name="forgot-password" options={{ animation: slideRight }} />
            <Stack.Screen name="list-part" options={{ animation: slideUp }} />
            <Stack.Screen name="post" options={{ animation: slideUp }} />
          </Stack>
        </View>
      </View>
    </ThemeProvider>
  );
}

// In a desktop browser the app sits in a phone-width column instead of stretching edge to edge.
function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: Platform.OS === 'web' ? '#141513' : undefined,
    },
    frame: {
      flex: 1,
      width: '100%',
      maxWidth: Platform.OS === 'web' ? 480 : undefined,
      alignSelf: 'center',
      overflow: 'hidden',
      // Fills the gap during screen-transition animations so it matches the
      // current theme instead of flashing whatever the OS window default is.
      backgroundColor: Colors.background,
    },
  });
}
