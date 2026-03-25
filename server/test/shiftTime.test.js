import test from 'node:test';
import assert from 'node:assert/strict';

import { isValidShiftTimeOrEmpty, parseTimeToMinutes } from '../src/utils/shiftTime.js';

test('parses a standard shift time', () => {
  assert.equal(parseTimeToMinutes('09:30'), 570);
});

test('accepts a single-digit hour', () => {
  assert.equal(parseTimeToMinutes('7:05'), 425);
});

test('rejects values without a separator', () => {
  assert.equal(parseTimeToMinutes('0930'), null);
});

test('rejects hours outside the clock range', () => {
  assert.equal(parseTimeToMinutes('24:00'), null);
  assert.equal(parseTimeToMinutes('-1:00'), null);
});

test('rejects minutes outside the clock range', () => {
  assert.equal(parseTimeToMinutes('09:60'), null);
  assert.equal(parseTimeToMinutes('09:-1'), null);
});

test('allows omitted shift overrides', () => {
  assert.equal(isValidShiftTimeOrEmpty(null), true);
  assert.equal(isValidShiftTimeOrEmpty(undefined), true);
  assert.equal(isValidShiftTimeOrEmpty(''), true);
});

test('treats whitespace as an empty override', () => {
  assert.equal(isValidShiftTimeOrEmpty('   '), true);
});

test('accepts a valid explicit shift time', () => {
  assert.equal(isValidShiftTimeOrEmpty('18:45'), true);
});

test('rejects non-string shift overrides', () => {
  assert.equal(isValidShiftTimeOrEmpty(945), false);
  assert.equal(isValidShiftTimeOrEmpty({}), false);
});

