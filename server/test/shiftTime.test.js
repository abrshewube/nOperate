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

