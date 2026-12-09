import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState, useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ListingGridSkeleton } from '@/components/skeleton';
import { CategoryTabs } from '@/components/category-tabs';
import { applyFilters, EMPTY_FILTERS, FilterSheet, isFiltersActive, type Filters } from '@/components/filter-sheet';
import { ArrowLeftIcon, ChevronDownIcon, LocationIcon, SearchIcon } from '@/components/icons';
import { ListingCard } from '@/components/listing-card';
import { LocationSheet } from '@/components/location-sheet';
import { PageHeader } from '@/components/page-header';
import { SearchBar } from '@/components/search-bar';
import { SORT_SHORT, SortSheet, type SortKey } from '@/components/sort-sheet';
import { ToggleChip } from '@/components/toggle-chip';
import { categories } from '@/data/categories';
import { refreshAll } from '@/lib/refresh';
import { useRemoteListingsFailed, useRemoteListingsHydrated } from '@/store/remote-listings';
import { useAllListings } from '@/store/my-listings';
import { saveProfile, useProfile } from '@/store/profile';
import { addRecentSearch, clearRecentSearches, useRecentSearches } from '@/store/recent-searches';
import { useVehicle } from '@/store/vehicle';
import { Fonts, Shadows, Spacing, Type, useColors, type ColorPalette } from '@/theme';

/** Every part for sale: search, categories, filters and sort. */
export default function BrowseScreen() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');
  const [sortVisible, setSortVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const recentSearches = useRecentSearches();
  const vehicle = useVehicle();
  const profile = useProfile();
  const [locationVisible, setLocationVisible] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS);
  const listings = useAllListings();
  const listingsHydrated = useRemoteListingsHydrated();
  const listingsFailed = useRemoteListingsFailed();

  useEffect(() => {
    if (params.category) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- mirrors a one-shot route param
      setSelectedCategory(params.category);
      // Consume the param immediately so it can't resurface later (e.g. on a
      // re-render or reload) and silently override a category the user picks
      // manually afterward.
      router.setParams({ category: undefined });
    }
  }, [params.category, router]);

  // Listings, requests and supplier status can change from outside this phone, so re-fetch them
  // every time you land back here rather than only when the app first opens.
  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, []),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  }, []);

  const query = search.trim().toLowerCase();
  const categoryAndSearchFiltered = listings.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.categoryId === selectedCategory;
    const matchesQuery =
      query === '' || item.title.toLowerCase().includes(query) || item.fitment.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });
  const filtered = applyFilters(categoryAndSearchFiltered, filters, vehicle);
  const sorted =
    sort === 'newest' ? filtered : [...filtered].sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price));
  const showRecents = searchFocused && search === '' && recentSearches.length > 0;

  return (
    <View style={styles.screen}>
      <FlatList
        data={sorted}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={Colors.ink} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          <>
            <PageHeader
              compact
              title="Browse parts"
              top={
                <View style={styles.topRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    style={({ pressed }) => [styles.back, pressed && styles.pressed]}
                    hitSlop={8}
                    onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
                    <ArrowLeftIcon size={20} color={Colors.ink} />
                  </Pressable>
                  <Pressable accessibilityRole="button" style={styles.location} hitSlop={8} onPress={() => setLocationVisible(true)}>
                    <LocationIcon size={16} color={Colors.ink} />
                    <Text style={styles.locationText}>{profile.city}</Text>
                    <ChevronDownIcon size={13} color={Colors.ink} />
                  </Pressable>
                </View>
              }>
              <View style={styles.search}>
                <SearchBar
                  placeholder="Part, make or model"
                  value={search}
                  onChangeText={setSearch}
                  filtersActive={isFiltersActive(filters)}
                  onFocus={() => setSearchFocused(true)}
                  // Wait a beat so a tap on a recent search still lands before the list hides.
                  onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                  onSubmit={() => addRecentSearch(search)}
                  onFilterPress={() => {
                    setDraftFilters(filters);
                    setFilterVisible(true);
                  }}
                />
              </View>
            </PageHeader>

            {showRecents && (
              <View style={styles.recents}>
                <Text style={styles.recentLabel}>Recent</Text>
                {recentSearches.map((q) => (
                  <ToggleChip
                    key={q}
                    label={q}
                    onPress={() => {
                      setSearch(q);
                      addRecentSearch(q);
                    }}
                  />
                ))}
                <Pressable accessibilityRole="button" hitSlop={8} onPress={clearRecentSearches}>
                  <Text style={styles.link}>Clear</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.tabs}>
              <CategoryTabs categories={categories} value={selectedCategory} onChange={setSelectedCategory} />
            </View>

            <View style={styles.controls}>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setSortVisible(true)}>
                <Text style={styles.link}>
                  {sorted.length} {sorted.length === 1 ? 'part' : 'parts'} · {SORT_SHORT[sort]}
                </Text>
              </Pressable>
            </View>
          </>
        }
        ListEmptyComponent={
          listingsHydrated && listingsFailed ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Can’t connect right now</Text>
              <Text style={styles.emptyText}>Check your internet, then try again.</Text>
              <View style={styles.retry}>
                <Button label={refreshing ? 'One moment…' : 'Try again'} variant="outline" onPress={handleRefresh} />
              </View>
            </View>
          ) : listingsHydrated ? (
            <EmptyState
              icon={<SearchIcon size={44} color={Colors.ink} />}
              title="No parts here yet"
              text="Try another category or fewer filters. Or post what you need and let sellers come to you."
              action={{ label: 'Post what you need', onPress: () => router.push('/post') }}
            />
          ) : (
            <ListingGridSkeleton />
          )
        }
        renderItem={({ item }) => <ListingCard listing={item} half />}
      />

      <SortSheet
        visible={sortVisible}
        value={sort}
        onSelect={(key) => {
          setSort(key);
          setSortVisible(false);
        }}
        onClose={() => setSortVisible(false)}
      />

      <LocationSheet
        visible={locationVisible}
        value={profile.city}
        onSelect={(c) => {
          saveProfile({ ...profile, city: c });
          setLocationVisible(false);
        }}
        onClose={() => setLocationVisible(false)}
      />

      <FilterSheet
        visible={filterVisible}
        draft={draftFilters}
        onChangeDraft={setDraftFilters}
        baseListings={categoryAndSearchFiltered}
        onApply={() => {
          setFilters(draftFilters);
          setFilterVisible(false);
        }}
        onClose={() => setFilterVisible(false)}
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
    paddingBottom: Spacing.xxxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },
  pressed: {
    opacity: 0.6,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  locationText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    color: Colors.ink,
  },
  search: {
    marginTop: Spacing.md,
  },
  recents: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.sm,
  },
  recentLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.small,
    color: Colors.muted,
  },
  tabs: {
    paddingLeft: Spacing.xl,
    marginTop: Spacing.lg,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  link: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    color: Colors.ink,
    textDecorationLine: 'underline',
  },
  gridRow: {
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  emptyState: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxxl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.title,
    color: Colors.ink,
  },
  emptyText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    lineHeight: 19,
    color: Colors.muted,
  },
  retry: {
    alignSelf: 'flex-start',
    marginTop: Spacing.sm,
  },
});
}
