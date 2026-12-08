import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { StarIcon } from '@/components/icons';
import { showAlert } from '@/lib/alert';
import { tapLight } from '@/lib/haptics';
import type { RequestOffer } from '@/lib/offers';
import { presenceLabel } from '@/lib/presence';
import { initialsOf } from '@/store/profile';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

type OfferCardProps = {
  offer: RequestOffer;
  /** The first offer you can still accept gets the orange button. */
  lead: boolean;
  onAccept: () => void;
  onCounter: (price: number) => void;
  accepting: boolean;
  countering: boolean;
};

/** What a settled offer says instead of its buttons. */
function settledText(offer: RequestOffer) {
  switch (offer.status) {
    case 'accepted':
      return '✓ Accepted';
    case 'declined':
      return 'Declined';
    case 'withdrawn':
      return 'Withdrawn';
    case 'cancelled':
      return 'Match cancelled';
    case 'countered':
      return `You countered $${offer.counterPrice}. Waiting for a reply.`;
    default:
      return null;
  }
}

/** One seller's price on your request: accept it, or counter with your own. */
export function OfferCard({ offer, lead, onAccept, onCounter, accepting, countering }: OfferCardProps) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const [counterOpen, setCounterOpen] = useState(false);
  const [counterPrice, setCounterPrice] = useState('');
  const over = offer.status === 'declined' || offer.status === 'withdrawn' || offer.status === 'cancelled';
  const activeNow = presenceLabel(offer.sellerLastActiveAt) === 'Active now';
  const settled = settledText(offer);
  const stats = [
    offer.avgResponseMinutes !== undefined ? `Responds in ~${offer.avgResponseMinutes}m` : null,
    offer.winRate !== undefined ? `Wins ${offer.winRate}%` : null,
  ].filter(Boolean);

  const sendCounter = () => {
    if (countering) return;
    const value = Number(counterPrice.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      showAlert('Add a price', 'Enter what you’d pay for this.');
      return;
    }
    onCounter(value);
  };

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={[styles.price, over && styles.priceOver]}>${offer.price}</Text>
        <View style={styles.seller}>
          <Text style={styles.name} numberOfLines={1}>
            {offer.sellerName}
          </Text>
          <View style={styles.meta}>
            {offer.verified ? (
              <Text style={styles.verified}>✓ Verified</Text>
            ) : offer.sellerRating !== undefined ? (
              <>
                <StarIcon size={12} />
                <Text style={styles.metaText}>
                  {offer.sellerRating.toFixed(1)}
                  {offer.sellerReviewCount !== undefined ? ` (${offer.sellerReviewCount})` : ''}
                </Text>
              </>
            ) : (
              <Text style={styles.metaText}>New seller</Text>
            )}
          </View>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initialsOf(offer.sellerName ?? '')}</Text>
          {activeNow && <View style={styles.activeDot} accessibilityLabel="Active now" />}
        </View>
      </View>

      {stats.length > 0 && <Text style={styles.metaText}>{stats.join(' · ')}</Text>}
      {offer.message !== '' && <Text style={styles.message}>{offer.message}</Text>}

      {settled !== null ? (
        <Text style={[styles.settled, over && styles.settledOver]}>{settled}</Text>
      ) : counterOpen ? (
        <View style={styles.actions}>
          <TextInput
            style={styles.input}
            accessibilityLabel="Your counter price in US dollars"
            placeholder="Your price"
            placeholderTextColor={Colors.placeholder}
            keyboardType="decimal-pad"
            value={counterPrice}
            onChangeText={setCounterPrice}
            autoFocus
          />
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.button, styles.grey, pressed && styles.pressed]} onPress={() => setCounterOpen(false)}>
            <Text style={styles.greyText}>Back</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.button, styles.dark, pressed && styles.pressed]} onPress={sendCounter}>
            <Text style={styles.darkText}>{countering ? '…' : 'Send'}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.grey, styles.counter, pressed && styles.pressed]}
            onPress={() => setCounterOpen(true)}>
            <Text style={styles.greyText}>Counter</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: accepting }}
            disabled={accepting}
            style={({ pressed }) => [styles.button, styles.accept, lead ? styles.orange : styles.dark, pressed && styles.pressed]}
            onPress={() => {
              tapLight();
              onAccept();
            }}>
            <Text style={lead ? styles.orangeText : styles.darkText}>{accepting ? 'One moment…' : `Accept $${offer.price}`}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  const label = { fontFamily: Fonts.headingSemiBold, fontSize: 16 } as const;
  return StyleSheet.create({
    card: {
      backgroundColor: Colors.card,
      borderRadius: 22,
      padding: Spacing.lg,
      gap: Spacing.sm,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    price: {
      fontFamily: Fonts.headingBold,
      fontSize: 38,
      lineHeight: 44,
      letterSpacing: -1,
      color: Colors.ink,
    },
    priceOver: {
      color: Colors.muted,
      textDecorationLine: 'line-through',
    },
    seller: {
      flex: 1,
      alignItems: 'flex-end',
      gap: 2,
    },
    name: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    metaText: {
      fontFamily: Fonts.bodyMedium,
      fontSize: Type.small,
      color: Colors.muted,
    },
    verified: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.small,
      color: Colors.ink,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: Colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.small,
      color: Colors.ink,
    },
    activeDot: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: Colors.success,
      borderWidth: 2,
      borderColor: Colors.card,
    },
    message: {
      fontFamily: Fonts.bodyRegular,
      fontSize: Type.body,
      lineHeight: 21,
      color: Colors.ink,
    },
    settled: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    settledOver: {
      color: Colors.muted,
    },
    actions: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginTop: Spacing.xs,
    },
    button: {
      minHeight: 50,
      borderRadius: 16,
      paddingHorizontal: Spacing.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    counter: {
      flex: 1,
    },
    accept: {
      flex: 2,
    },
    grey: {
      backgroundColor: Colors.background,
    },
    greyText: {
      ...label,
      color: Colors.ink,
    },
    orange: {
      backgroundColor: Colors.accent,
    },
    orangeText: {
      ...label,
      color: Colors.accentInk,
    },
    dark: {
      backgroundColor: Colors.header,
    },
    darkText: {
      ...label,
      color: '#FFFFFF',
    },
    input: {
      flex: 1,
      minWidth: 0,
      minHeight: 50,
      borderRadius: 16,
      paddingHorizontal: Spacing.lg,
      backgroundColor: Colors.background,
      fontFamily: Fonts.bodyMedium,
      fontSize: 17,
      color: Colors.ink,
    },
    pressed: {
      opacity: 0.75,
    },
  });
}
