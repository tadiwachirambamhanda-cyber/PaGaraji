import { useRouter } from 'expo-router';
import { useMemo, useRef, useState, type ComponentType } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { ChevronRightIcon, LocationIcon, WrenchIcon } from '@/components/icons';
import { WebMap, type WebMapHandle } from '@/components/web-map';
import { coordinateFor } from '@/data/city-coordinates';
import type { Listing } from '@/data/listings';
import { matchSuburb } from '@/data/suburb-coordinates';
import { selectionChange, tapLight } from '@/lib/haptics';
import { useDeviceLocation } from '@/lib/location';
import { clusterPoints, type MapCluster, type MapPoint } from '@/lib/map-clusters';
import type { MapMarker } from '@/lib/map-html';
import { useReducedMotion } from '@/lib/reduced-motion';
import type { PartRequest } from '@/store/my-requests';
import { Fonts, Shadows, Spacing, Type, useColors, type ColorPalette } from '@/theme';

const FILTERS = ['All', 'For sale', 'Wanted'] as const;
type MapFilter = (typeof FILTERS)[number];

type Pin = { kind: 'listing'; listing: Listing } | { kind: 'request'; request: PartRequest };

const START_DELTA = 0.35;
const CHIPS_HEIGHT = 44;
const CARD_HEIGHT = 76;

type HomeMapProps = {
  listings: Listing[];
  /** Other people's open requests — shown as orange tags, tap to see and offer on one. */
  requests?: PartRequest[];
  /** Space taken by what floats over the map, so its own controls stay clear of it. */
  topInset: number;
  bottomInset: number;
};

function tagMarker(point: MapPoint<Pin>, selected: boolean): MapMarker {
  const pin = point.item;
  if (pin.kind === 'request') {
    const label = pin.request.budget !== undefined ? `Wants $${pin.request.budget}` : 'Wanted';
    return { key: point.key, kind: 'tag', latitude: point.latitude, longitude: point.longitude, label, tone: 'accent', selected, a11y: `Buyer wants ${pin.request.partName}, ${label}` };
  }
  const label = `$${pin.listing.price}`;
  return { key: point.key, kind: 'tag', latitude: point.latitude, longitude: point.longitude, label, tone: 'ink', selected, a11y: `${pin.listing.title}, ${label}` };
}

function clusterMarker(cluster: MapCluster<Pin>): MapMarker {
  const allWanted = cluster.points.every((point) => point.item.kind === 'request');
  const allParts = cluster.points.every((point) => point.item.kind === 'listing');
  const n = cluster.points.length;
  return {
    key: `cluster:${cluster.key}`,
    kind: 'cluster',
    latitude: cluster.latitude,
    longitude: cluster.longitude,
    label: String(n),
    sub: allParts ? 'PARTS' : allWanted ? 'WANTED' : 'HERE',
    tone: allWanted ? 'accent' : 'ink',
    a11y: `${n} ${allWanted ? 'buyers' : allParts ? 'parts' : 'parts and buyers'} here. Zoom in`,
  };
}

/** Nearby-sellers-and-requests map that fills Home, behind the request sheet. A static, honestly-labeled placeholder on web. */
export function HomeMap({ listings, requests = [], topInset, bottomInset }: HomeMapProps) {
  const Colors = useColors();
  const reduceMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const { coordinate, granted } = useDeviceLocation();
  const mapRef = useRef<WebMapHandle>(null);
  const [filter, setFilter] = useState<MapFilter>('All');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [region, setRegion] = useState({ latitudeDelta: START_DELTA, longitudeDelta: START_DELTA });
  const [size, setSize] = useState({ width: 0, height: 0 });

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
  const markers = useMemo(() => {
    const list: MapMarker[] = clusters.map((cluster) =>
      cluster.points.length === 1 ? tagMarker(cluster.points[0], false) : clusterMarker(cluster),
    );
    if (selected) list.push(tagMarker(selected, true));
    if (granted) list.push({ key: 'you', kind: 'dot', tone: 'blue', ...coordinate, a11y: 'You are here', tappable: false });
    return list;
  }, [clusters, selected, granted, coordinate]);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.wrap, { paddingTop: topInset, paddingBottom: bottomInset }]}>
        <View style={styles.webFallback}>
          <Text style={styles.webFallbackTitle}>Map view</Text>
          <Text style={styles.webFallbackText}>Open PaGaraji on your phone to see sellers and requests plotted near you.</Text>
        </View>
      </View>
    );
  }

  const chipsTop = topInset + Spacing.sm;
  const mapTop = chipsTop + CHIPS_HEIGHT;
  const cardBottom = bottomInset + Spacing.md;
  const recenterBottom = cardBottom + (selected ? CARD_HEIGHT + Spacing.sm : 0);

  const open = (pin: Pin) =>
    router.push(pin.kind === 'listing' ? `/listing/${pin.listing.id}` : `/request/${pin.request.id}`);

  const onMarkerPress = (key: string) => {
    tapLight();
    if (key.startsWith('cluster:')) {
      const cluster = clusters.find((c) => `cluster:${c.key}` === key);
      if (cluster) {
        mapRef.current?.fit(cluster.points, { top: mapTop + 60, right: 60, bottom: bottomInset + 60, left: 60 }, !reduceMotion);
      }
      return;
    }
    setSelectedKey(key);
  };

  return (
    <View
      style={styles.wrap}
      onLayout={(event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}>
      <WebMap
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialCenter={coordinate}
        initialDelta={START_DELTA}
        markers={markers}
        // Centres the map on the part you can see, between the chips and the sheet.
        padding={{ top: mapTop, right: 0, bottom: bottomInset, left: 0 }}
        onMarkerPress={onMarkerPress}
        onMapPress={() => {
          Keyboard.dismiss();
          setSelectedKey(null);
        }}
        onRegion={(next) => setRegion({ latitudeDelta: next.latitudeDelta, longitudeDelta: next.longitudeDelta })}
      />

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
          mapRef.current?.flyTo(coordinate, START_DELTA, !reduceMotion);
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
      <View style={[styles.cardIcon, wanted && styles.cardIconWanted]}>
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
    cardIconWanted: {
      backgroundColor: Colors.accent,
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
