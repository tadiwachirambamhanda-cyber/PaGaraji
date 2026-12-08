import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CategoryTabs } from '@/components/category-tabs';
import { applyFilters, EMPTY_FILTERS, FilterSheet, isFiltersActive, type Filters } from '@/components/filter-sheet';
import { BellIcon, ChevronDownIcon, LocationIcon, PlusIcon } from '@/components/icons';
import { HazardStripe } from '@/components/hazard-stripe';
import { HomeMap } from '@/components/home-map';
import { ListingCard } from '@/components/listing-card';
import { LocationSheet } from '@/components/location-sheet';
import { Logo } from '@/components/logo';
import { PageHeader } from '@/components/page-header';
import { SearchBar } from '@/components/search-bar';
import { SORT_SHORT, SortSheet, type SortKey } from '@/components/sort-sheet';
import { ToggleChip } from '@/components/toggle-chip';
import { categories } from '@/data/categories';
import { tapLight } from '@/lib/haptics';
import { refreshAll } from '@/lib/refresh';
import { useRemoteListingsFailed, useRemoteListingsHydrated } from '@/store/remote-listings';
import { useAllListings } from '@/store/my-listings';
import { useOpenRequests } from '@/store/open-requests';
import { initialsOf, saveProfile, useProfile } from '@/store/profile';
import { addRecentSearch, clearRecentSearches, useRecentSearches } from '@/store/recent-searches';
import { useSettings, useSettingsHydrated } from '@/store/settings';
import { openSidebar } from '@/store/sidebar';
import { useVehicle } from '@/store/vehicle';
import { Fonts, Radii, Spacing, Type, useColors, type ColorPalette } from '@/theme';

export default function HomeScreen() {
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
  const { onboarded } = useSettings();
  const hydrated = useSettingsHydrated();
  const vehicle = useVehicle();
  const profile = useProfile();
  const [locationVisible, setLocationVisible] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] = useState<Filters>(EMPTY_FILTERS);
  const listings = useAllListings();
  const listingsHydrated = useRemoteListingsHydrated();
  const listingsFailed = useRemoteListingsFailed();
  const openRequests = useOpenRequests();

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
  // every time you land back on Home rather than only when the app first opens.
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

  // First launch: show the welcome screen once. Wait until saved settings are read so
  // returning users never see it flash.
  if (hydrated && !onboarded) return <Redirect href="/welcome" />;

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
              title="What are you fixing today?"
              top={
                <View style={styles.topRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Refresh"
                    hitSlop={10}
                    onPress={() => {
                      tapLight();
                      handleRefresh();
                    }}>
                    <Logo size={20} />
                  </Pressable>
                  <View style={styles.topRowRight}>
                    <Pressable accessibilityRole="button" style={styles.location} hitSlop={8} onPress={() => setLocationVisible(true)}>
                      <LocationIcon size={16} color={Colors.ink} />
                      <Text style={styles.locationText}>{profile.city}</Text>
                      <ChevronDownIcon size={13} color={Colors.ink} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Notifications"
                      hitSlop={10}
                      onPress={() => router.push('/(tabs)/activity?mode=matches')}>
                      <BellIcon size={22} color={Colors.ink} />
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Menu" hitSlop={8} onPress={() => { tapLight(); openSidebar(); }}>
                      <View style={styles.menuAvatar}>
                        <Text style={styles.menuAvatarText}>{initialsOf(profile.name)}</Text>
                      </View>
                    </Pressable>
                  </View>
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

            <HazardStripe />
            <View style={styles.mapSection}>
              <HomeMap listings={sorted} requests={openRequests} height={340} />
            </View>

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
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nothing here yet</Text>
              <Text style={styles.emptyText}>Try another category or fewer filters.</Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <ActivityIndicator color={Colors.muted} />
            </View>
          )
        }
        renderItem={({ item }) => <ListingCard listing={item} half />}
      />

      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        accessibilityLabel="Post a request or a listing"
        onPress={() => {
          tapLight();
          router.push('/post');
        }}>
        <PlusIcon size={24} color="#FFFFFF" />
      </Pressable>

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
  topRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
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
  menuAvatar: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  menuAvatarText: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.caption,
    color: Colors.tagInk,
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
  mapSection: {
    marginTop: Spacing.lg,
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
  // Content-width, so the floating + never sits on top of it.
  retry: {
    alignSelf: 'flex-start',
    marginTop: Spacing.sm,
  },
  fab: {
    position: 'absolute',
    right: Spacing.xl,
    bottom: Spacing.xl,
    width: 56,
    height: 56,
    borderRadius: Radii.md,
    backgroundColor: Colors.header,
    borderWidth: 1.5,
    borderColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  fabPressed: {
    opacity: 0.85,
  },
});
}
