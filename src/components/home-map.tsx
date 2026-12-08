import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { CheckIcon, ChevronDownIcon, LocationIcon } from '@/components/icons';
import { coordinateFor } from '@/data/city-coordinates';
import type { Listing } from '@/data/listings';
import { selectionChange, tapLight } from '@/lib/haptics';
import { useDeviceLocation } from '@/lib/location';
import { useReducedMotion } from '@/lib/reduced-motion';
import type { PartRequest } from '@/store/my-requests';
import { useSettings } from '@/store/settings';
import { Fonts, Shadows, Spacing, Type, useColors, type ColorPalette } from '@/theme';

// react-native-maps has no web renderer — only require it off web, so the web
// bundle never tries to load the native module at all.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Maps = Platform.OS === 'web' ? null : (require('react-native-maps') as typeof import('react-native-maps'));

// "All" plots every local seller, every import/Dubai-China seller, and every open request
// together — the actual "everything nearby" view. The other three narrow it down to just one
// kind, for whenever that's genuinely what someone's looking for.
const MAP_FILTERS = ['All', 'Local', 'Import', 'Requests'] as const;
type MapFilter = (typeof MAP_FILTERS)[number];

type HomeMapProps = {
  listings: Listing[];
  /** Other people's open requests — shown as a distinct pin, tap to go offer on one. */
  requests?: PartRequest[];
  /** Space taken by what floats over the map, so its own controls stay clear of it. */
  topInset: number;
  bottomInset: number;
};

/** Nearby-sellers-and-requests map that fills Home, behind the request sheet. A static, honestly-labeled placeholder on web. */
export function HomeMap({ listings, requests = [], topInset, bottomInset }: HomeMapProps) {
  const Colors = useColors();
  const reduceMotion = useReducedMotion();
  const { themeMode } = useSettings();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const { coordinate } = useDeviceLocation();
  const mapRef = useRef<import('react-native-maps').default>(null);
  const [filter, setFilter] = useState<MapFilter>('All');
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  const listingPins = useMemo(() => {
    let candidates: Listing[];
    if (filter === 'Requests') {
      candidates = [];
    } else if (filter === 'Local') {
      candidates = listings.filter((listing) => listing.origin === 'Local').slice(0, 60);
    } else if (filter === 'Import') {
      candidates = listings.filter((listing) => listing.origin !== 'Local').slice(0, 60);
    } else {
      // 'All': split the pin budget evenly across origins rather than one shared slice — otherwise
      // whichever origin happens to sort first in `listings` could crowd the other off the map
      // entirely, defeating the point of an "everything nearby" view.
      const local = listings.filter((listing) => listing.origin === 'Local').slice(0, 30);
      const imported = listings.filter((listing) => listing.origin !== 'Local').slice(0, 30);
      candidates = [...local, ...imported];
    }
    return candidates
      .map((listing) => ({ listing, coordinate: coordinateFor(listing) }))
      .filter((pin): pin is { listing: Listing; coordinate: NonNullable<typeof pin.coordinate> } => pin.coordinate !== null);
  }, [listings, filter]);
  const requestPins = useMemo(
    () =>
      (filter === 'All' || filter === 'Requests' ? requests : [])
        .slice(0, 40)
        .map((request) => ({ request, coordinate: coordinateFor(request) }))
        .filter((pin): pin is { request: PartRequest; coordinate: NonNullable<typeof pin.coordinate> } => pin.coordinate !== null),
    [requests, filter],
  );

  if (Platform.OS === 'web' || !Maps) {
    return (
      <View style={[styles.wrap, { paddingTop: topInset, paddingBottom: bottomInset }]}>
        <View style={styles.webFallback}>
          <Text style={styles.webFallbackTitle}>Map view</Text>
          <Text style={styles.webFallbackText}>Open PaGaraji on your phone to see sellers and requests plotted near you.</Text>
        </View>
      </View>
    );
  }

  const MapView = Maps.default;
  const { Marker, PROVIDER_DEFAULT } = Maps;

  return (
    <View style={styles.wrap}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        userInterfaceStyle={themeMode === 'dark' ? 'dark' : 'light'}
        // Centres the map on the part you can see, above the sheet.
        mapPadding={{ top: topInset, right: 0, bottom: bottomInset, left: 0 }}
        onPress={() => Keyboard.dismiss()}
        initialRegion={{ ...coordinate, latitudeDelta: 0.35, longitudeDelta: 0.35 }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}>
        {listingPins.map(({ listing, coordinate: pin }) => (
          <Marker
            key={`listing-${listing.id}`}
            coordinate={pin}
            onPress={() => {
              tapLight();
              router.push(`/listing/${listing.id}`);
            }}>
            <View style={styles.pin}>
              <Text style={styles.pinText}>${listing.price}</Text>
            </View>
          </Marker>
        ))}
        {requestPins.map(({ request, coordinate: pin }) => (
          <Marker
            key={`request-${request.id}`}
            coordinate={pin}
            onPress={() => {
              tapLight();
              router.push(`/request/${request.id}`);
            }}>
            <View style={[styles.pin, styles.requestPin]}>
              <Text style={[styles.pinText, styles.requestPinText]}>{request.budget !== undefined ? `Wants $${request.budget}` : 'Wanted'}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Show on map: ${filter}`}
        hitSlop={4}
        style={({ pressed }) => [styles.filterPill, { bottom: bottomInset + Spacing.md }, pressed && styles.recenterPressed]}
        onPress={() => {
          tapLight();
          setFilterSheetVisible(true);
        }}>
        <Text style={styles.filterPillText}>{filter}</Text>
        <ChevronDownIcon size={11} color={Colors.ink} />
      </Pressable>

      <BottomSheet visible={filterSheetVisible} onClose={() => setFilterSheetVisible(false)} gap={Spacing.xs}>
        <Text style={styles.sheetTitle}>Show on map</Text>
        {MAP_FILTERS.map((f) => {
          const active = f === filter;
          return (
            <Pressable
              accessibilityRole="button"
              key={f}
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.sheetRow, pressed && styles.recenterPressed]}
              onPress={() => {
                selectionChange();
                setFilter(f);
                setFilterSheetVisible(false);
              }}>
              <Text style={[styles.sheetRowText, active && styles.sheetRowTextActive]}>{f}</Text>
              {active && <CheckIcon size={18} color={Colors.ink} />}
            </Pressable>
          );
        })}
      </BottomSheet>

      <Pressable
        accessibilityRole="button"
        hitSlop={4}
        style={({ pressed }) => [styles.recenter, { bottom: bottomInset + Spacing.md }, pressed && styles.recenterPressed]}
        accessibilityLabel="Center on your location"
        onPress={() => {
          tapLight();
          mapRef.current?.animateToRegion({ ...coordinate, latitudeDelta: 0.35, longitudeDelta: 0.35 }, reduceMotion ? 0 : 300);
        }}>
        <LocationIcon size={17} color={Colors.ink} />
      </Pressable>
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.cardImage,
  },
  pin: {
    backgroundColor: Colors.tagInk,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pinText: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.small,
    color: '#FFFFFF',
  },
  // Orange, so "wants this" reads differently from a dark "has this" price at a glance.
  requestPin: {
    backgroundColor: Colors.accent,
  },
  requestPinText: {
    color: Colors.accentInk,
  },
  filterPill: {
    position: 'absolute',
    left: Spacing.lg,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    borderRadius: 19,
    paddingHorizontal: 14,
    ...Shadows.md,
  },
  filterPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    color: Colors.ink,
  },
  sheetTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.title,
    color: Colors.ink,
    marginBottom: Spacing.sm,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetRowText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.body,
    color: Colors.ink,
  },
  sheetRowTextActive: {
    fontFamily: Fonts.headingSemiBold,
    color: Colors.ink,
  },
  recenter: {
    position: 'absolute',
    right: Spacing.lg,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
  recenterPressed: {
    opacity: 0.75,
  },
  webFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.xl,
  },
  webFallbackTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.title,
    color: Colors.ink,
  },
  webFallbackText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    color: Colors.muted,
    textAlign: 'center',
  },
});
}
