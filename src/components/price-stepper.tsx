import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { tapLight } from '@/lib/haptics';
import { Fonts, Type, useColors, type ColorPalette } from '@/theme';

export const PRICE_STEP = 5;

/** Keeps what a price can hold: digits and one decimal point, two places at most. */
export function cleanPrice(text: string) {
  const [whole, ...rest] = text.replace(/,/g, '.').replace(/[^0-9.]/g, '').split('.');
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, 6);
  return rest.length > 0 ? `${digits || '0'}.${rest.join('').slice(0, 2)}` : digits;
}

type PriceStepperProps = {
  /** The price as typed, '' when empty. */
  value: string;
  onChange: (value: string) => void;
  /** Read out with the buttons and the field, e.g. "your offer". */
  label: string;
  placeholder?: string;
  onFocus?: () => void;
};

/** Home's price row: −5, the big price you can tap to type, +5. Never goes below zero. */
export function PriceStepper({ value, onChange, label, placeholder = '$0', onFocus }: PriceStepperProps) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const amount = Number(value) || 0;

  const step = (by: number) => {
    tapLight();
    const next = Math.round((amount + by) * 100) / 100;
    onChange(next > 0 ? cleanPrice(String(next)) : '');
  };

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Lower ${label} by ${PRICE_STEP} dollars`}
        accessibilityState={{ disabled: amount === 0 }}
        disabled={amount === 0}
        style={({ pressed }) => [styles.step, amount === 0 && styles.stepOff, pressed && styles.pressed]}
        onPress={() => step(-PRICE_STEP)}>
        <Text style={styles.stepText}>−{PRICE_STEP}</Text>
      </Pressable>
      <TextInput
        style={[styles.price, value.length > 4 && styles.priceLong]}
        accessibilityLabel={`${label} in US dollars`}
        placeholder={placeholder}
        placeholderTextColor={Colors.placeholder}
        keyboardType="decimal-pad"
        value={value === '' ? '' : `$${value}`}
        onChangeText={(text) => onChange(cleanPrice(text))}
        onFocus={onFocus}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Raise ${label} by ${PRICE_STEP} dollars`}
        style={({ pressed }) => [styles.step, pressed && styles.pressed]}
        onPress={() => step(PRICE_STEP)}>
        <Text style={styles.stepText}>+{PRICE_STEP}</Text>
      </Pressable>
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    step: {
      width: 56,
      height: 52,
      borderRadius: 14,
      backgroundColor: Colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepOff: {
      opacity: 0.45,
    },
    pressed: {
      opacity: 0.6,
    },
    stepText: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.title,
      color: Colors.ink,
    },
    price: {
      flex: 1,
      minWidth: 0,
      height: 52,
      borderRadius: 14,
      backgroundColor: Colors.background,
      paddingVertical: 0,
      textAlign: 'center',
      fontFamily: Fonts.display,
      fontSize: 30,
      color: Colors.ink,
    },
    priceLong: {
      fontSize: 24,
    },
  });
}
