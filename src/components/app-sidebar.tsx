import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ChevronRightIcon } from '@/components/icons';
import { NumberPlate } from '@/components/number-plate';
import { SideSheet } from '@/components/side-sheet';
import { showAlert } from '@/lib/alert';
import { useSellerDemandRequestIds } from '@/lib/notifications';
import { refreshAll } from '@/lib/refresh';
import { backendEnabled } from '@/lib/supabase';
import { signOut, useSession } from '@/store/auth';
import { useMyListings } from '@/store/my-listings';
import { useMyRequests } from '@/store/my-requests';
import { initialsOf, useProfile } from '@/store/profile';
import { useSavedIds } from '@/store/saved-listings';
import { closeSidebar, useSidebarVisible } from '@/store/sidebar';
import { useSupplier } from '@/store/supplier';
import { useVehicle, vehicleLabel } from '@/store/vehicle';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

type Row = { label: string; detail?: string; count?: number; onPress: () => void };

function MenuRow({ label, detail, count = 0, onPress }: Row) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowDetail, count > 0 && styles.rowCount]} numberOfLines={1}>
        {count > 0 ? count : detail}
      </Text>
      <ChevronRightIcon size={16} color={Colors.muted} />
    </Pressable>
  );
}

function MenuGroup({ title, rows }: { title: string; rows: Row[] }) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <View>
      <Text style={styles.groupTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.card}>
        {rows.map((row, index) => (
          <View key={row.label} style={index > 0 && styles.rowDivider}>
            <MenuRow {...row} />
          </View>
        ))}
      </View>
    </View>
  );
}

const SUPPLIER_STATUS = { pending: 'Pending', rejected: 'Not approved' } as const;

/** The slide-out menu, opened from the initials badge on Home and Activity. */
export function AppSidebar() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const visible = useSidebarVisible();
  const router = useRouter();
  const profile = useProfile();
  const listingCount = useMyListings().filter((l) => !l.sold).length;
  const savedCount = useSavedIds().size;
  const openRequests = useMyRequests().filter((r) => r.status === 'Open').length;
  // Only buyers who want something you sell, the same number the Post screen shows.
  const matchingBuyers = useSellerDemandRequestIds().size;
  const supplier = useSupplier();
  const vehicle = useVehicle();
  const session = useSession();

  useEffect(() => {
    if (visible) refreshAll();
  }, [visible]);

  const go = (path: Parameters<typeof router.push>[0]) => {
    closeSidebar();
    router.push(path);
  };

  const confirmSignOut = () =>
    showAlert('Sign out?', 'You can sign back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          closeSidebar();
          signOut();
        },
      },
    ]);

  const supplierRow: Row[] = supplier
    ? [
        {
          label: 'Supplier details',
          detail: supplier.status === 'pending' || supplier.status === 'rejected' ? SUPPLIER_STATUS[supplier.status] : supplier.country,
          onPress: () => go('/become-supplier'),
        },
      ]
    : [];

  return (
    <SideSheet visible={visible} onClose={closeSidebar}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initialsOf(profile.name)}</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.name} numberOfLines={1}>
              {profile.name}
            </Text>
            <Text style={styles.details} numberOfLines={1}>
              {profile.phone ? `${profile.city} · +${profile.phone}` : profile.city}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
            onPress={() => go('/edit-profile')}>
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
        </View>

        <View style={styles.plate}>
          <NumberPlate
            label={vehicle ? vehicleLabel(vehicle) : 'Add your car'}
            accessibilityLabel={vehicle ? `Your car: ${vehicleLabel(vehicle)}. Change it` : 'Add your car'}
            onPress={() => go('/my-vehicle')}
          />
        </View>

        {backendEnabled && !session && <Button label="Sign in or create account" variant="secondary" onPress={() => go('/sign-in')} />}

        <MenuGroup
          title="Buying"
          rows={[
            { label: 'My requests', count: openRequests, onPress: () => go('/(tabs)/activity?mode=requests') },
            { label: 'Saved parts', count: savedCount, onPress: () => go('/saved-parts') },
            { label: 'Browse parts', onPress: () => go('/browse') },
          ]}
        />
        <MenuGroup
          title="Selling"
          rows={[
            { label: 'Sell a part', onPress: () => go('/post?view=sell') },
            { label: 'Buyers looking for parts', count: matchingBuyers, onPress: () => go('/post?view=browse') },
            { label: 'My listings', count: listingCount, onPress: () => go('/my-listings') },
          ]}
        />
        <MenuGroup
          title="Account"
          rows={[
            { label: 'Past deals', onPress: () => go('/(tabs)/activity?mode=deals') },
            ...supplierRow,
            { label: 'Settings', onPress: () => go('/settings') },
          ]}
        />

        {backendEnabled && session && (
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.card, styles.signOut, pressed && styles.pressed]} onPress={confirmSignOut}>
            <Text style={styles.signOutText}>Sign out</Text>
            <Text style={styles.details} numberOfLines={1}>
              {session.user.email || session.user.phone}
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </SideSheet>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    content: {
      gap: Spacing.lg,
      paddingBottom: Spacing.xl,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    headerText: {
      flex: 1,
      gap: 2,
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: Colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.title,
      color: Colors.accentInk,
    },
    name: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.title,
      lineHeight: 24,
      color: Colors.ink,
    },
    details: {
      fontFamily: Fonts.bodyRegular,
      fontSize: Type.small,
      color: Colors.muted,
    },
    edit: {
      minWidth: 56,
      minHeight: 44,
      borderRadius: 22,
      paddingHorizontal: Spacing.md,
      backgroundColor: Colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editText: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    plate: {
      flexDirection: 'row',
    },
    groupTitle: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: Type.body,
      color: Colors.muted,
      marginBottom: Spacing.sm,
    },
    card: {
      backgroundColor: Colors.card,
      borderRadius: 18,
      paddingHorizontal: Spacing.lg,
    },
    row: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    rowDivider: {
      borderTopWidth: 1,
      borderTopColor: Colors.border,
    },
    // A long label wraps onto a second line instead of pushing the number and arrow out.
    // A long detail is cut with "…"; a count never shrinks.
    rowLabel: {
      flexShrink: 1,
      paddingVertical: Spacing.sm,
      fontFamily: Fonts.bodyMedium,
      fontSize: Type.body,
      color: Colors.ink,
    },
    rowDetail: {
      flex: 1,
      textAlign: 'right',
      fontFamily: Fonts.bodyRegular,
      fontSize: Type.body,
      color: Colors.muted,
    },
    rowCount: {
      flexBasis: 'auto',
      flexShrink: 0,
      fontFamily: Fonts.headingBold,
      color: Colors.ink,
    },
    signOut: {
      minHeight: 56,
      justifyContent: 'center',
      paddingVertical: Spacing.sm,
      gap: 2,
    },
    signOutText: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    pressed: {
      opacity: 0.6,
    },
  });
}
