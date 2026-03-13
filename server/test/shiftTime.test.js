import test from 'node:test';
import assert from 'node:assert/strict';

import { isValidShiftTimeOrEmpty, parseTimeToMinutes } from '../src/utils/shiftTime.js';

test('parses a standard shift time', () => {
  assert.equal(parseTimeToMinutes('09:30'), 570);
});

