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

test('returns an empty name for an invalid month', () => {
  assert.equal(getEthiopianMonthName(14), '');
});

test('uses thirty days for regular Ethiopian months', () => {
  assert.equal(getEthiopianMonthDays(2016, 1), 30);
  assert.equal(getEthiopianMonthDays(2016, 12), 30);
});

test('handles Pagume leap-day rules', () => {
  assert.equal(getEthiopianMonthDays(2015, 13), 6);
  assert.equal(getEthiopianMonthDays(2016, 13), 5);
});

test('converts Western clock time to Ethiopian time', () => {
  assert.equal(westernToEthiopianTime('09:30'), '03:30');
});

test('wraps clock conversions across midnight', () => {
  assert.equal(westernToEthiopianTime('03:15'), '21:15');
  assert.equal(ethiopianToWesternTime('21:15'), '03:15');
});

test('converts Ethiopian clock time to Western time', () => {
  assert.equal(ethiopianToWesternTime('03:30'), '09:30');
});

test('passes invalid clock input through unchanged', () => {
  assert.equal(westernToEthiopianTime('not-a-time'), 'not-a-time');
  assert.equal(ethiopianToWesternTime(''), '');
});

test('handles invalid date input without throwing', () => {
  assert.equal(formatGregorian('not-a-date'), '');
  assert.equal(toEthiopian('not-a-date'), null);
});

