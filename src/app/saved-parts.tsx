import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { ListingCard } from '@/components/listing-card';
import { refreshAll } from '@/lib/refresh';
import { useAllListings } from '@/store/my-listings';
import { useRemoteListingsHydrated } from '@/store/remote-listings';
import { useSavedIds } from '@/store/saved-listings';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';
import { HeartIcon } from '@/components/icons';
import { EmptyState } from '@/components/empty-state';
import { ListingGridSkeleton } from '@/components/skeleton';

export default function SavedPartsScreen() {
  const router = useRouter();
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const savedIds = useSavedIds();
  const allListings = useAllListings();
  const hydrated = useRemoteListingsHydrated();
  const saved = allListings.filter((item) => savedIds.has(item.id));
  // Something's saved but the listing data behind it hasn't loaded yet — don't flash
  // "Nothing saved yet" while that first fetch is still in flight.
  const stillResolving = !hydrated && savedIds.size > 0;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, []),
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Saved parts" />

      <FlatList
        data={saved}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={Colors.ink}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshAll();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          stillResolving ? (
            <ListingGridSkeleton />
          ) : (
            <EmptyState
              icon={<HeartIcon size={44} color={Colors.ink} />}
              title="Nothing saved yet"
              text="Tap the heart on any listing to keep it here."
              action={{ label: 'Browse parts', onPress: () => router.push('/browse') }}
            />
          )
        }
        renderItem={({ item }) => <ListingCard listing={item} half />}
      />
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.xl,
    flexGrow: 1,
  },
  gridRow: {
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: Type.title,
    color: Colors.ink,
  },
  emptyText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    color: Colors.muted,
    textAlign: 'center',
  },
});
}
