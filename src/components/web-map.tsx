import { useEffect, useImperativeHandle, useRef, useState, type ComponentType, type Ref } from 'react';
import { Linking, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { WebView as WebViewType, WebViewMessageEvent, WebViewProps } from 'react-native-webview';

import { buildMapHtml, DARK_MAP, LIGHT_MAP, type LatLng, type MapCommand, type MapEvent, type MapMarker, type Padding } from '@/lib/map-html';
import { useSettings } from '@/store/settings';

// The WebView has no web version, so the website never loads it (callers show their own message there).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const WebViewModule = Platform.OS === 'web' ? null : (require('react-native-webview') as typeof import('react-native-webview'));
// The library's class types don't line up with React 19's JSX types (Havenly needed the same cast).
const MapWebView = WebViewModule?.WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewType> }> | undefined;

export type WebMapHandle = {
  /** Moves the map to `center`, showing about `delta` degrees across. */
  flyTo: (center: LatLng, delta: number, animate: boolean) => void;
  /** Zooms so every point fits, kept clear of `padding`. */
  fit: (points: LatLng[], padding: Padding, animate: boolean) => void;
};

export type MapRegion = { center: LatLng; latitudeDelta: number; longitudeDelta: number };

type WebMapProps = {
  ref?: Ref<WebMapHandle>;
  initialCenter: LatLng;
  initialDelta: number;
  markers?: MapMarker[];
  /** Space covered by things floating over the map; the map centres between them. */
  padding?: Padding;
  interactive?: boolean;
  onMarkerPress?: (key: string) => void;
  onMapPress?: () => void;
  onRegion?: (region: MapRegion) => void;
  style?: StyleProp<ViewStyle>;
};

// The only links on the map page are the map credit's.
const CREDIT_HOSTS = ['openfreemap.org', 'openmaptiles.org', 'openstreetmap.org'];
function isCreditLink(url: string) {
  const match = /^https:\/\/([^/?#:]+)/i.exec(url);
  const host = match?.[1].toLowerCase();
  return !!host && CREDIT_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

const NO_PADDING: Padding = { top: 0, right: 0, bottom: 0, left: 0 };
const NO_MARKERS: MapMarker[] = [];

/**
 * PaGaraji's map: our own map page (lib/map-html) in a WebView, the way Havenly's
 * map worked. Looks the same on iPhone and Android and runs in Expo Go.
 */
export function WebMap({
  ref,
  initialCenter,
  initialDelta,
  markers = NO_MARKERS,
  padding = NO_PADDING,
  interactive = true,
  onMarkerPress,
  onMapPress,
  onRegion,
  style,
}: WebMapProps) {
  const { themeMode } = useSettings();
  const dark = themeMode === 'dark';
  const webRef = useRef<WebViewType>(null);
  // Where the map is looking, so switching light/dark reopens it on the same spot.
  const [view, setView] = useState({ center: initialCenter, delta: initialDelta });
  const [page, setPage] = useState(() => ({ dark, html: buildMapHtml({ center: initialCenter, delta: initialDelta, dark, interactive }) }));
  const [ready, setReady] = useState(false);
  if (page.dark !== dark) {
    setPage({ dark, html: buildMapHtml({ center: view.center, delta: view.delta, dark, interactive }) });
    setReady(false);
  }

  const send = (command: MapCommand) => {
    webRef.current?.injectJavaScript(`window.pgReceive && window.pgReceive(${JSON.stringify(command)}); true;`);
  };

  // A camera move asked for while the map is still loading waits here and runs once it's ready.
  const pendingCamera = useRef<MapCommand | null>(null);
  const moveCamera = (command: MapCommand) => {
    if (ready) send(command);
    else pendingCamera.current = command;
  };

  useImperativeHandle(ref, () => ({
    flyTo: (center, delta, animate) => moveCamera({ type: 'flyTo', center, delta, animate }),
    fit: (points, fitPadding, animate) => moveCamera({ type: 'fit', points, padding: fitPadding, animate }),
  }));

  const paddingKey = `${padding.top}|${padding.right}|${padding.bottom}|${padding.left}`;
  useEffect(() => {
    if (ready) send({ type: 'padding', padding });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- paddingKey stands for padding's values
  }, [ready, paddingKey]);
  useEffect(() => {
    if (ready) send({ type: 'markers', markers });
  }, [ready, markers]);

  const onMessage = (event: WebViewMessageEvent) => {
    let message: MapEvent;
    try {
      message = JSON.parse(event.nativeEvent.data) as MapEvent;
    } catch {
      return;
    }
    if (message.type === 'ready') {
      setReady(true);
      if (pendingCamera.current) {
        send(pendingCamera.current);
        pendingCamera.current = null;
      }
    }
    else if (message.type === 'marker' && typeof message.key === 'string') onMarkerPress?.(message.key);
    else if (message.type === 'mapPress') onMapPress?.();
    else if (message.type === 'region') {
      setView({ center: message.center, delta: message.longitudeDelta });
      onRegion?.({ center: message.center, latitudeDelta: message.latitudeDelta, longitudeDelta: message.longitudeDelta });
    } else if (message.type === 'error' && __DEV__) console.warn('[map]', message.message);
  };

  if (!MapWebView) return null;
  const land = (dark ? DARK_MAP : LIGHT_MAP).land;

  return (
    <View style={[styles.wrap, { backgroundColor: land }, style]}>
      <MapWebView
        key={page.dark ? 'dark' : 'light'}
        ref={webRef}
        source={{ html: page.html }}
        originWhitelist={['*']}
        onMessage={onMessage}
        // The page never leaves itself: links in the map credit open in the phone's browser instead.
        onShouldStartLoadWithRequest={(request) => {
          if (request.url.startsWith('about:') || request.url.startsWith('data:')) return true;
          if (isCreditLink(request.url)) void Linking.openURL(request.url);
          return false;
        }}
        setSupportMultipleWindows={false}
        javaScriptEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        allowsLinkPreview={false}
        style={[styles.web, { backgroundColor: land }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
  web: {
    flex: 1,
  },
});
