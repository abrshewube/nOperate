import test from 'node:test';
import assert from 'node:assert/strict';

import { distanceInMeters, evaluateGeofenceMatch } from '../src/utils/geofence.js';

const center = { centerLat: 9.0108, centerLng: 38.7613 };

test('returns zero distance for identical coordinates', () => {
  assert.equal(distanceInMeters(9.0108, 38.7613, 9.0108, 38.7613), 0);
});

test('calculates a realistic distance for nearby coordinates', () => {
  const distance = distanceInMeters(9.0108, 38.7613, 9.0118, 38.7613);
  assert.ok(distance > 110 && distance < 112);
});

test('distance is symmetric between two points', () => {
  const forward = distanceInMeters(9.0108, 38.7613, 9.0208, 38.7713);
  const reverse = distanceInMeters(9.0208, 38.7713, 9.0108, 38.7613);
  assert.ok(Math.abs(forward - reverse) < 0.000001);
});

test('matches a user at the geofence center', () => {
  const result = evaluateGeofenceMatch({ userLat: center.centerLat, userLng: center.centerLng, ...center, radiusMeters: 25 });
  assert.equal(result.ok, true);
  assert.equal(result.reason, 'inside');
});

test('rejects a user well outside the geofence', () => {
  const result = evaluateGeofenceMatch({ userLat: 9.0208, userLng: 38.7613, ...center, radiusMeters: 25 });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'outside');
});

test('includes reported GPS accuracy in the allowed distance', () => {
  const withoutAccuracy = evaluateGeofenceMatch({ userLat: center.centerLat, userLng: center.centerLng, ...center, radiusMeters: 25 });
  const withAccuracy = evaluateGeofenceMatch({ userLat: center.centerLat, userLng: center.centerLng, ...center, radiusMeters: 25, accuracyMeters: 30 });
  assert.equal(withAccuracy.allowed - withoutAccuracy.allowed, 30);
});

test('caps excessive GPS accuracy buffers', () => {
  const capped = evaluateGeofenceMatch({ userLat: center.centerLat, userLng: center.centerLng, ...center, radiusMeters: 25, accuracyMeters: 10000 });
  const baseline = evaluateGeofenceMatch({ userLat: center.centerLat, userLng: center.centerLng, ...center, radiusMeters: 25 });
  assert.equal(capped.accuracyBufferMeters, capped.allowed - baseline.allowed);
  assert.ok(capped.accuracyBufferMeters < 10000);
});

test('ignores negative GPS accuracy', () => {
  const result = evaluateGeofenceMatch({ userLat: center.centerLat, userLng: center.centerLng, ...center, radiusMeters: 25, accuracyMeters: -20 });
  assert.equal(result.accuracyBufferMeters, 0);
});

test('reports invalid coordinate values', () => {
  const result = evaluateGeofenceMatch({ userLat: 'unknown', userLng: center.centerLng, ...center, radiusMeters: 25 });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'invalid_coordinates');
});

test('reports latitude and longitude outside valid ranges', () => {
  const latitude = evaluateGeofenceMatch({ userLat: 91, userLng: center.centerLng, ...center, radiusMeters: 25 });
  const longitude = evaluateGeofenceMatch({ userLat: center.centerLat, userLng: 181, ...center, radiusMeters: 25 });
  assert.equal(latitude.reason, 'lat_lng_out_of_range');
  assert.equal(longitude.reason, 'lat_lng_out_of_range');
});

