import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { PlusIcon, WrenchIcon } from '@/components/icons';
import { ScreenHeader } from '@/components/screen-header';
import { ListingCard } from '@/components/listing-card';
import { refreshAll } from '@/lib/refresh';
import { useMyListings } from '@/store/my-listings';
import { useRemoteListingsHydrated } from '@/store/remote-listings';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';
import { EmptyState } from '@/components/empty-state';
import { ListingGridSkeleton } from '@/components/skeleton';

export default function MyListingsScreen() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const myListings = useMyListings();
  const hydrated = useRemoteListingsHydrated();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, []),
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Your listings"
        right={
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.postButton, pressed && styles.postButtonPressed]} hitSlop={8} onPress={() => router.push('/list-part')}>
            <PlusIcon size={16} color={Colors.ink} />
            <Text style={styles.postButtonText}>List a part</Text>
          </Pressable>
        }
      />

      <FlatList
        data={myListings}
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
          hydrated ? (
            <EmptyState
              icon={<WrenchIcon size={44} color={Colors.ink} />}
              title="Nothing listed yet"
              text="Post your first part, local or imported, and buyers across Zim can find it."
              action={{ label: 'List a part', onPress: () => router.push('/list-part') }}
            />
          ) : (
            <ListingGridSkeleton />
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
  postButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  postButtonPressed: {
    opacity: 0.85,
  },
  postButtonText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    color: Colors.ink,
    textDecorationLine: 'underline',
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
