/**
 * Groups map pins that would overlap on screen at the current zoom into one
 * cluster, so a busy area shows a count circle instead of a pile of tags.
 * Plain arithmetic, no map library: degrees are turned into on-screen points
 * with the visible region's size, which is close enough at city zoom.
 */
export type MapPoint<T> = { key: string; latitude: number; longitude: number; item: T };

export type MapCluster<T> = {
  key: string;
  latitude: number;
  longitude: number;
  points: MapPoint<T>[];
};

type Region = { latitudeDelta: number; longitudeDelta: number };
type Size = { width: number; height: number };

/** How close two pins can sit, in screen points, before they merge. A tag is wider than it is tall. */
export const CLUSTER_GAP = { x: 64, y: 34 };

export function clusterPoints<T>(points: MapPoint<T>[], region: Region, size: Size, gap = CLUSTER_GAP): MapCluster<T>[] {
  if (size.width <= 0 || size.height <= 0 || region.longitudeDelta <= 0 || region.latitudeDelta <= 0) {
    return points.map((point) => ({ key: point.key, latitude: point.latitude, longitude: point.longitude, points: [point] }));
  }
  const xPerDegree = size.width / region.longitudeDelta;
  const yPerDegree = size.height / region.latitudeDelta;
  const clusters: MapCluster<T>[] = [];
  // Sorted so the same pins always group the same way, whatever order they arrive in.
  const sorted = [...points].sort((a, b) => a.key.localeCompare(b.key));
  for (const point of sorted) {
    const near = clusters.find(
      (cluster) =>
        Math.abs((cluster.longitude - point.longitude) * xPerDegree) < gap.x &&
        Math.abs((cluster.latitude - point.latitude) * yPerDegree) < gap.y,
    );
    if (!near) {
      clusters.push({ key: point.key, latitude: point.latitude, longitude: point.longitude, points: [point] });
      continue;
    }
    near.points.push(point);
    const n = near.points.length;
    near.latitude += (point.latitude - near.latitude) / n;
    near.longitude += (point.longitude - near.longitude) / n;
  }
  return clusters;
}
