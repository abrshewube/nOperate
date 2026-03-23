import { ENV } from '../config/env.js';

/**
 * Haversine distance between two WGS84 coordinates in meters.
 */
export function distanceInMeters(lat1, lon1, lat2, lon2) {
  const toRad = (val) => (val * Math.PI) / 180;
  const R = 6371000;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Decide if the user position is within the geofence.
 * Effective allowed distance = radius + slack + min(reported accuracy, cap).
 * This avoids false "outside" results when GPS jitters near the edge.
 */
export function evaluateGeofenceMatch({
  userLat,
  userLng,
  centerLat,
  centerLng,
  radiusMeters,
  accuracyMeters,
}) {
  const slack = ENV.GEOFENCE_SLACK_METERS;
  const maxAcc = ENV.GEOFENCE_MAX_ACCURACY_BUFFER_METERS;

  const ulat = Number(userLat);
  const ulng = Number(userLng);
  const clat = Number(centerLat);
  const clng = Number(centerLng);
  const r = Number(radiusMeters);

  const numsOk = [ulat, ulng, clat, clng, r].every((n) => Number.isFinite(n));

  if (!numsOk) {
    return {
      ok: false,
      dist: NaN,
      allowed: NaN,
      reason: 'invalid_coordinates',
      slackMeters: slack,
      accuracyBufferMeters: 0,
      userLat: ulat,
      userLng: ulng,
      centerLat: clat,
      centerLng: clng,
      radiusMeters: r,
    };
  }

  if (Math.abs(ulat) > 90 || Math.abs(clat) > 90 || Math.abs(ulng) > 180 || Math.abs(clng) > 180) {
    return {
      ok: false,
      dist: NaN,
      allowed: NaN,
      reason: 'lat_lng_out_of_range',
      slackMeters: slack,
      accuracyBufferMeters: 0,
      userLat: ulat,
      userLng: ulng,
      centerLat: clat,
      centerLng: clng,
      radiusMeters: r,
    };
  }

  const dist = distanceInMeters(ulat, ulng, clat, clng);

  const accRaw = Number(accuracyMeters);
  const accBuffer = Number.isFinite(accRaw)
    ? Math.min(Math.max(0, accRaw), maxAcc)
    : 0;

  const allowed = r + slack + accBuffer;
  const ok = Number.isFinite(dist) && dist <= allowed;

  return {
    ok,
    dist,
    allowed,
    reason: ok ? 'inside' : 'outside',
    slackMeters: slack,
    accuracyBufferMeters: accBuffer,
    userLat: ulat,
    userLng: ulng,
    centerLat: clat,
    centerLng: clng,
    radiusMeters: r,
  };
}
