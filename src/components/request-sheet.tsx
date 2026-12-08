import { useRouter } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ListingImage } from '@/components/listing-image';
import { NumberPlate } from '@/components/number-plate';
import type { Listing } from '@/data/listings';
import { showAlert } from '@/lib/alert';
import { success, tapLight } from '@/lib/haptics';
import { createRequest } from '@/lib/request-actions';
import { backendEnabled } from '@/lib/supabase';
import { useSession } from '@/store/auth';
import { useVehicle, vehicleLabel } from '@/store/vehicle';
import { Fonts, Shadows, Spacing, Type, useColors, type ColorPalette } from '@/theme';

const PRICE_STEP = 5;

/** Keeps what a price can hold: digits and one decimal point, two places at most. */
function cleanPrice(text: string) {
  const [whole, ...rest] = text.replace(/,/g, '.').replace(/[^0-9.]/g, '').split('.');
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, 6);
  return rest.length > 0 ? `${digits || '0'}.${rest.join('').slice(0, 2)}` : digits;
}

type RequestSheetProps = {
  /** Parts for sale, for the two thumbnails on the Browse link. */
  listings: Listing[];
  onHeight: (height: number) => void;
};

/** Home's form: name the part, name your price, ask sellers. */
export function RequestSheet({ listings, onHeight }: RequestSheetProps) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const session = useSession();
  const vehicle = useVehicle();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // A ref as well as state: two quick taps can both land before the state updates.
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [partName, setPartName] = useState('');
  const [price, setPrice] = useState('');

  const amount = Number(price) || 0;
  const thumbs = listings.filter((l) => !l.sold).slice(0, 2);

  const step = (by: number) => {
    tapLight();
    const next = Math.round((amount + by) * 100) / 100;
    setPrice(next > 0 ? cleanPrice(String(next)) : '');
  };

  const askSellers = async () => {
    if (sending.current) return;
    if (partName.trim().length < 2) {
      showAlert('Add a part name', 'Tell sellers what you’re looking for first.');
      return;
    }
    if (backendEnabled && !session) {
      showAlert('Sign in to ask sellers', 'Requests are saved on your account so they stay with you.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Sign in', onPress: () => router.push('/sign-in') },
      ]);
      return;
    }
    tapLight();
    Keyboard.dismiss();
    sending.current = true;
    setBusy(true);
    const result = await createRequest({
      partName: partName.trim(),
      vehicle: vehicle ? vehicleLabel(vehicle) : '',
      source: 'Any',
      categoryId: 'any',
      notes: '',
      photos: [],
      budget: amount > 0 ? amount : undefined,
    });
    sending.current = false;
    setBusy(false);
    if ('error' in result) {
      showAlert('Couldn’t post your request', result.error);
      return;
    }
    success();
    setPartName('');
    setPrice('');
    router.push(`/request/${result.id}`);
  };

  const addDetails = () => {
    Keyboard.dismiss();
    router.push({
      pathname: '/post',
      params: {
        partName: partName.trim(),
        vehicle: vehicle ? vehicleLabel(vehicle) : '',
        budget: amount > 0 ? String(amount) : '',
      },
    });
  };

  return (
    <View style={styles.sheet} onLayout={(e) => onHeight(e.nativeEvent.layout.height)}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title} accessibilityRole="header">
          What part do you need?
        </Text>

        <TextInput
          style={styles.part}
          accessibilityLabel="Part name"
          placeholder="e.g. Front brake pads"
          placeholderTextColor={Colors.placeholder}
          value={partName}
          onChangeText={setPartName}
          returnKeyType="done"
        />

        <View style={styles.carRow}>
          <Text style={styles.carLabel}>For</Text>
          <NumberPlate
            label={vehicle ? [vehicle.model, vehicle.year].filter(Boolean).join(' ') : 'Add your car'}
            accessibilityLabel={vehicle ? `Your car: ${vehicleLabel(vehicle)}. Change it` : 'Add your car'}
            onPress={() => router.push('/my-vehicle')}
          />
        </View>

        <View style={styles.priceRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Lower your price by ${PRICE_STEP} dollars`}
            accessibilityState={{ disabled: amount === 0 }}
            disabled={amount === 0}
            style={({ pressed }) => [styles.step, amount === 0 && styles.stepOff, pressed && styles.pressed]}
            onPress={() => step(-PRICE_STEP)}>
            <Text style={styles.stepText}>−{PRICE_STEP}</Text>
          </Pressable>
          <TextInput
            style={[styles.price, price.length > 4 && styles.priceLong]}
            accessibilityLabel="Your price in US dollars, optional"
            placeholder="Any"
            placeholderTextColor={Colors.placeholder}
            keyboardType="decimal-pad"
            value={price === '' ? '' : `$${price}`}
            onChangeText={(text) => setPrice(cleanPrice(text))}
            // On a small phone the keyboard leaves less room than the form needs: bring the
            // price and the Ask sellers button into view once it has opened.
            onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 300)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Raise your price by ${PRICE_STEP} dollars`}
            style={({ pressed }) => [styles.step, pressed && styles.pressed]}
            onPress={() => step(PRICE_STEP)}>
            <Text style={styles.stepText}>+{PRICE_STEP}</Text>
          </Pressable>
        </View>
        <Text style={styles.priceHint}>{price === '' ? 'Any price. Tap to name yours.' : 'Your price, tap to type'}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy }}
          style={({ pressed }) => [styles.ask, pressed && styles.pressed]}
          onPress={askSellers}>
          <Text style={styles.askText}>{busy ? 'One moment…' : 'Ask sellers'}</Text>
        </Pressable>

        <View style={styles.links}>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.link, pressed && styles.pressed]} onPress={addDetails}>
            <Text style={styles.linkText}>Add photos or details</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.link, pressed && styles.pressed]} onPress={() => router.push('/browse')}>
            {thumbs.map((listing, index) => (
              <View key={listing.id} style={[styles.thumb, index > 0 && styles.thumbOverlap]}>
                <ListingImage listing={listing} height={28} iconSize={16} />
              </View>
            ))}
            <Text style={styles.linkText}>Browse parts</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    sheet: {
      flexShrink: 1,
      backgroundColor: Colors.card,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      ...Shadows.sheet,
    },
    scroll: {
      flexGrow: 0,
    },
    content: {
      paddingHorizontal: Spacing.xl,
      paddingTop: Spacing.xl,
      paddingBottom: Spacing.xs,
    },
    title: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.heading,
      lineHeight: 30,
      letterSpacing: -0.4,
      color: Colors.ink,
    },
    part: {
      marginTop: Spacing.md,
      minHeight: 50,
      borderRadius: 14,
      paddingHorizontal: Spacing.lg,
      backgroundColor: Colors.background,
      fontFamily: Fonts.bodyMedium,
      fontSize: 17,
      color: Colors.ink,
    },
    carRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginTop: Spacing.md,
    },
    carLabel: {
      fontFamily: Fonts.bodyMedium,
      fontSize: Type.body,
      color: Colors.muted,
    },
    priceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginTop: Spacing.md,
    },
    step: {
      width: 60,
      height: 52,
      borderRadius: 16,
      backgroundColor: Colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepOff: {
      opacity: 0.45,
    },
    stepText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: Type.title,
      color: Colors.ink,
    },
    price: {
      flex: 1,
      minWidth: 0,
      height: 60,
      padding: 0,
      textAlign: 'center',
      fontFamily: Fonts.headingBold,
      fontSize: 50,
      color: Colors.ink,
    },
    priceLong: {
      fontSize: 34,
    },
    priceHint: {
      textAlign: 'center',
      fontFamily: Fonts.bodyMedium,
      fontSize: Type.small,
      color: Colors.muted,
    },
    ask: {
      marginTop: Spacing.md,
      minHeight: 56,
      borderRadius: 18,
      backgroundColor: Colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    askText: {
      fontFamily: Fonts.headingBold,
      fontSize: 19,
      color: Colors.accentInk,
    },
    links: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginTop: Spacing.xs,
    },
    link: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
    },
    linkText: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    thumb: {
      width: 28,
      height: 28,
      borderRadius: 8,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: Colors.card,
      marginRight: Spacing.sm,
    },
    thumbOverlap: {
      marginLeft: -18,
    },
    pressed: {
      opacity: 0.75,
    },
  });
}
