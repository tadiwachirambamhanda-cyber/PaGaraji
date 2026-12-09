import { Platform } from 'react-native';

import { useSettings } from '@/store/settings';

/**
 * A quiet base map for every map in the app, so our own pins are what stands out.
 * Both phones: no shop/restaurant icons and no 3D buildings; streets and area
 * names stay. Android (Google Maps) is also recoloured to the app's neutral
 * greys. Apple Maps can't be recoloured, so iPhone uses Apple's own muted
 * style instead, which fades its colours.
 */
type StyleRule = {
  featureType?: string;
  elementType?: string;
  stylers: Record<string, string | number>[];
};

const LIGHT: StyleRule[] = [
  { elementType: 'geometry', stylers: [{ color: '#ECEDEA' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#5A5C57' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#ECEDEA' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: '#D9E3D4' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#F7F7F5' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#D6D8D3' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#B9BCB5' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CBD5D8' }] },
];

const DARK: StyleRule[] = [
  { elementType: 'geometry', stylers: [{ color: '#1B1D1A' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#ABAEA7' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1B1D1A' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: '#1F2A20' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#34372F' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3D4038' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#4A4D45' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#151B1E' }] },
];

/** Props to spread onto a MapView. Follows the app's light/dark setting. */
export function useQuietMapProps() {
  const { themeMode } = useSettings();
  const dark = themeMode === 'dark';
  return {
    userInterfaceStyle: dark ? ('dark' as const) : ('light' as const),
    showsPointsOfInterests: false,
    showsBuildings: false,
    showsIndoors: false,
    ...(Platform.OS === 'android' ? { customMapStyle: dark ? DARK : LIGHT } : { mapType: 'mutedStandard' as const }),
  };
}
