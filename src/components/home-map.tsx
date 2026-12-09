import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { ChevronRightIcon, LocationIcon, WrenchIcon } from '@/components/icons';
import { coordinateFor } from '@/data/city-coordinates';
import type { Listing } from '@/data/listings';
import { matchSuburb } from '@/data/suburb-coordinates';
import { selectionChange, tapLight } from '@/lib/haptics';
import { useDeviceLocation } from '@/lib/location';
import { clusterPoints, type MapPoint } from '@/lib/map-clusters';
import { useQuietMapProps } from '@/lib/map-style';
import { useReducedMotion } from '@/lib/reduced-motion';
import type { PartRequest } from '@/store/my-requests';
import { Fonts, Shadows, Spacing, Type, useColors, type ColorPalette } from '@/theme';

// react-native-maps has no web renderer — only require it off web, so the web
// bundle never tries to load the native module at all.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Maps = Platform.OS === 'web' ? null : (require('react-native-maps') as typeof import('react-native-maps'));

const FILTERS = ['All', 'For sale', 'Wanted'] as const;
type MapFilter = (typeof FILTERS)[number];

type Pin = { kind: 'listing'; listing: Listing } | { kind: 'request'; request: PartRequest };

const START_DELTA = 0.35;
const CHIPS_HEIGHT = 44;
const CARD_HEIGHT = 76;
// Tags stay dark with white text in both themes: they sit on the map, not on the app's background.
const TAG_INK = '#211D18';
const TAG_TEXT = '#FFFFFF';
// Every tag sits in an invisible 44 x 44 (or wider) tap area, with the tag at its bottom.
const TAG_HIT = 44;
// Half the tap area's height: Apple Maps centres a marker on its point, so this lifts the tag's tip onto it.
const TAG_LIFT = -TAG_HIT / 2;

type HomeMapProps = {
  listings: Listing[];
  /** Other people's open requests — shown as orange tags, tap to see and offer on one. */
  requests?: PartRequest[];
  /** Space taken by what floats over the map, so its own controls stay clear of it. */
  topInset: number;
  bottomInset: number;
};

/** Nearby-sellers-and-requests map that fills Home, behind the request sheet. A static, honestly-labeled placeholder on web. */
export function HomeMap({ listings, requests = [], topInset, bottomInset }: HomeMapProps) {
  const Colors = useColors();
  const reduceMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const quietMap = useQuietMapProps();
  const { coordinate } = useDeviceLocation();
  const mapRef = useRef<import('react-native-maps').default>(null);
  const [filter, setFilter] = useState<MapFilter>('All');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [region, setRegion] = useState({ latitudeDelta: START_DELTA, longitudeDelta: START_DELTA });
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Android draws custom markers as pictures: let a new set draw, then stop redrawing so panning stays smooth.
  const [settledKey, setSettledKey] = useState('');

  const listingPoints = useMemo(
    () =>
      listings.slice(0, 150).flatMap((listing): MapPoint<Pin>[] => {
        const point = coordinateFor(listing);
        return point ? [{ key: `listing-${listing.id}`, ...point, item: { kind: 'listing', listing } }] : [];
      }),
    [listings],
  );
  const requestPoints = useMemo(
    () =>
      requests.slice(0, 60).flatMap((request): MapPoint<Pin>[] => {
        const point = coordinateFor(request);
        return point ? [{ key: `request-${request.id}`, ...point, item: { kind: 'request', request } }] : [];
      }),
    [requests],
  );
  const counts: Record<MapFilter, number> = {
    All: listingPoints.length + requestPoints.length,
    'For sale': listingPoints.length,
    Wanted: requestPoints.length,
  };
  const shown = useMemo(
    () => (filter === 'For sale' ? listingPoints : filter === 'Wanted' ? requestPoints : [...listingPoints, ...requestPoints]),
    [filter, listingPoints, requestPoints],
  );
  const selected = shown.find((point) => point.key === selectedKey) ?? null;
  // The tapped tag stays a tag even when it would merge, so its card always has a pin to point at.
  const clusters = useMemo(
    () => clusterPoints(shown.filter((point) => point.key !== selectedKey), region, size),
    [shown, selectedKey, region, size],
  );
  const markersKey = `${clusters.map((c) => `${c.key}:${c.points.length}`).join('|')}#${selectedKey}`;

  const tracking = settledKey !== markersKey;
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const timer = setTimeout(() => setSettledKey(markersKey), 600);
    return () => clearTimeout(timer);
  }, [markersKey]);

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
  const chipsTop = topInset + Spacing.sm;
  const mapTop = chipsTop + CHIPS_HEIGHT;
  const cardBottom = bottomInset + Spacing.md;
  const recenterBottom = cardBottom + (selected ? CARD_HEIGHT + Spacing.sm : 0);

  const open = (pin: Pin) =>
    router.push(pin.kind === 'listing' ? `/listing/${pin.listing.id}` : `/request/${pin.request.id}`);

  const renderTag = (point: MapPoint<Pin>, isSelected: boolean) => {
    const pin = point.item;
    const wanted = pin.kind === 'request';
    const label = wanted ? (pin.request.budget !== undefined ? `Wants $${pin.request.budget}` : 'Wanted') : `$${pin.listing.price}`;
    return (
      <Marker
        key={`${point.key}-${isSelected ? 'on' : 'off'}`}
        coordinate={point}
        anchor={{ x: 0.5, y: 1 }}
        centerOffset={{ x: 0, y: TAG_LIFT }}
        tracksViewChanges={tracking}
        zIndex={isSelected ? 10 : wanted ? 2 : 1}
        onPress={() => {
          tapLight();
          setSelectedKey(point.key);
        }}>
        <View
          style={styles.tagWrap}
          accessible
          accessibilityRole="button"
          accessibilityLabel={wanted ? `Buyer wants ${pin.request.partName}, ${label}` : `${pin.listing.title}, ${label}`}>
          <View style={[styles.tag, wanted && styles.tagWanted, isSelected && styles.tagSelected]}>
            <Text style={[styles.tagText, wanted && styles.tagTextWanted]}>{label}</Text>
          </View>
          <View style={[styles.tagPoint, wanted && styles.tagWanted]} />
        </View>
      </Marker>
    );
  };

  return (
    <View
      style={styles.wrap}
      onLayout={(event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        {...quietMap}
        // Centres the map on the part you can see, between the chips and the sheet.
        mapPadding={{ top: mapTop, right: 0, bottom: bottomInset, left: 0 }}
        onPress={(event) => {
          if (event.nativeEvent.action === 'marker-press') return;
          Keyboard.dismiss();
          setSelectedKey(null);
        }}
        onRegionChangeComplete={(next) => setRegion({ latitudeDelta: next.latitudeDelta, longitudeDelta: next.longitudeDelta })}
        initialRegion={{ ...coordinate, latitudeDelta: START_DELTA, longitudeDelta: START_DELTA }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}>
        {clusters.map((cluster) => {
          if (cluster.points.length === 1) return renderTag(cluster.points[0], false);
          const allWanted = cluster.points.every((point) => point.item.kind === 'request');
          const allParts = cluster.points.every((point) => point.item.kind === 'listing');
          const noun = allParts ? 'PARTS' : allWanted ? 'WANTED' : 'HERE';
          return (
            <Marker
              key={`cluster-${cluster.key}-${cluster.points.length}`}
              coordinate={cluster}
              tracksViewChanges={tracking}
              zIndex={5}
              onPress={() => {
                tapLight();
                mapRef.current?.fitToCoordinates(cluster.points, {
                  edgePadding: { top: mapTop + 60, right: 60, bottom: bottomInset + 60, left: 60 },
                  animated: !reduceMotion,
                });
              }}>
              <View
                style={[styles.cluster, allWanted && styles.tagWanted]}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`${cluster.points.length} ${allWanted ? 'buyers' : allParts ? 'parts' : 'parts and buyers'} here. Zoom in`}>
                <Text style={[styles.clusterCount, allWanted && styles.tagTextWanted]}>{cluster.points.length}</Text>
                <Text style={[styles.clusterNoun, allWanted && styles.tagTextWanted]}>{noun}</Text>
              </View>
            </Marker>
          );
        })}
        {selected && renderTag(selected, true)}
      </MapView>

      <View style={[styles.chips, { top: chipsTop }]}>
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <Pressable
              key={f}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${f}, ${counts[f]}`}
              style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.pressed]}
              onPress={() => {
                selectionChange();
                setFilter(f);
                setSelectedKey(null);
              }}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f}</Text>
              <Text style={[styles.chipCount, active && styles.chipTextActive]}>{counts[f]}</Text>
            </Pressable>
          );
        })}
      </View>

      {selected && <PinCard pin={selected.item} bottom={cardBottom} onPress={() => open(selected.item)} />}

      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.recenter, { bottom: recenterBottom }, pressed && styles.pressed]}
        accessibilityLabel="Center on your location"
        onPress={() => {
          tapLight();
          mapRef.current?.animateToRegion({ ...coordinate, latitudeDelta: START_DELTA, longitudeDelta: START_DELTA }, reduceMotion ? 0 : 300);
        }}>
        <LocationIcon size={18} color={Colors.ink} />
      </Pressable>
    </View>
  );
}

/** The card above the sheet for the tapped tag. Tapping it opens the full page. */
function PinCard({ pin, bottom, onPress }: { pin: Pin; bottom: number; onPress: () => void }) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  let title: string;
  let meta: string;
  let price: string;
  let Icon: ComponentType<{ size?: number; color?: string }> = WrenchIcon;
  if (pin.kind === 'listing') {
    const { listing } = pin;
    const area = matchSuburb(listing.location)?.suburb ?? listing.location;
    title = listing.title;
    meta = [listing.origin === 'Local' ? 'Local' : `Import from ${listing.origin}`, area].filter(Boolean).join(' · ');
    price = `$${listing.price}`;
    Icon = listing.Icon;
  } else {
    const { request } = pin;
    title = request.partName;
    meta = ['Buyer looking', request.vehicle].filter(Boolean).join(' · ');
    price = request.budget !== undefined ? `$${request.budget}` : 'Any';
  }
  const wanted = pin.kind === 'request';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${meta}, ${price}. Open`}
      style={({ pressed }) => [styles.card, { bottom }, pressed && styles.pressed]}
      onPress={onPress}>
      <View style={[styles.cardIcon, wanted && styles.tagWanted]}>
        <Icon size={26} color={wanted ? Colors.accentInk : Colors.muted} />
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.cardMeta} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <Text style={styles.cardPrice}>{price}</Text>
      <ChevronRightIcon size={16} color={Colors.muted} />
    </Pressable>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
    wrap: {
      ...StyleSheet.absoluteFill,
      backgroundColor: Colors.cardImage,
    },
    tagWrap: {
      minWidth: TAG_HIT,
      minHeight: TAG_HIT,
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingHorizontal: 4,
    },
    tag: {
      minHeight: 28,
      justifyContent: 'center',
      backgroundColor: TAG_INK,
      borderWidth: 2,
      borderColor: TAG_TEXT,
      borderRadius: 14,
      paddingHorizontal: 10,
      ...Shadows.sm,
    },
    tagWanted: {
      backgroundColor: Colors.accent,
    },
    tagSelected: {
      borderColor: Colors.accent,
      transform: [{ scale: 1.12 }],
    },
    tagText: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.small,
      color: TAG_TEXT,
    },
    tagTextWanted: {
      color: Colors.accentInk,
    },
    tagPoint: {
      width: 10,
      height: 10,
      marginTop: -6,
      backgroundColor: TAG_INK,
      borderRightWidth: 2,
      borderBottomWidth: 2,
      borderColor: TAG_TEXT,
      transform: [{ rotate: '45deg' }],
    },
    cluster: {
      width: 58,
      height: 58,
      margin: 6,
      borderRadius: 29,
      borderWidth: 3,
      borderColor: TAG_TEXT,
      backgroundColor: TAG_INK,
      alignItems: 'center',
      justifyContent: 'center',
      ...Shadows.md,
    },
    clusterCount: {
      fontFamily: Fonts.headingBold,
      fontSize: 19,
      lineHeight: 21,
      color: TAG_TEXT,
    },
    clusterNoun: {
      fontFamily: Fonts.bodyBold,
      fontSize: 10,
      letterSpacing: 0.5,
      color: TAG_TEXT,
    },
    chips: {
      position: 'absolute',
      left: Spacing.lg,
      right: Spacing.lg,
      flexDirection: 'row',
      gap: Spacing.sm,
    },
    chip: {
      height: CHIPS_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      borderRadius: CHIPS_HEIGHT / 2,
      backgroundColor: Colors.card,
      ...Shadows.sm,
    },
    chipActive: {
      backgroundColor: Colors.ink,
    },
    chipText: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    chipCount: {
      fontFamily: Fonts.headingBold,
      fontSize: Type.small,
      color: Colors.muted,
    },
    chipTextActive: {
      color: Colors.background,
    },
    card: {
      position: 'absolute',
      left: Spacing.lg,
      right: Spacing.lg,
      height: CARD_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      paddingHorizontal: Spacing.md,
      borderRadius: 18,
      backgroundColor: Colors.card,
      ...Shadows.md,
    },
    cardIcon: {
      width: 52,
      height: 52,
      borderRadius: 12,
      backgroundColor: Colors.cardImage,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardText: {
      flex: 1,
      gap: 2,
    },
    cardTitle: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: Type.body,
      color: Colors.ink,
    },
    cardMeta: {
      fontFamily: Fonts.bodyMedium,
      fontSize: Type.small,
      color: Colors.muted,
    },
    cardPrice: {
      fontFamily: Fonts.headingBold,
      fontSize: 20,
      color: Colors.ink,
    },
    recenter: {
      position: 'absolute',
      right: Spacing.lg,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: Colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      ...Shadows.md,
    },
    pressed: {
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
