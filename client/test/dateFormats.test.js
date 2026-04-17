import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ethiopianToWesternTime,
  formatGregorian,
  getEthiopianMonthDays,
  getEthiopianMonthName,
  toEthiopian,
  westernToEthiopianTime,
} from '../src/utils/dateFormats.js';

test('returns Ethiopian month names by calendar index', () => {
  assert.equal(getEthiopianMonthName(1), 'Meskerem');
  assert.equal(getEthiopianMonthName(13), 'Pagume');
});

