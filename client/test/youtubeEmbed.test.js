import test from 'node:test';
import assert from 'node:assert/strict';

import { youtubeEmbedUrl } from '../src/utils/youtubeEmbed.js';

const videoId = 'dQw4w9WgXcQ';
const embedUrl = `https://www.youtube.com/embed/${videoId}`;

test('converts a YouTube watch URL', () => {
  assert.equal(youtubeEmbedUrl(`https://www.youtube.com/watch?v=${videoId}`), embedUrl);
});

test('converts a shortened YouTube URL', () => {
  assert.equal(youtubeEmbedUrl(`https://youtu.be/${videoId}`), embedUrl);
});

test('preserves a valid embed target', () => {
  assert.equal(youtubeEmbedUrl(embedUrl), embedUrl);
});

test('converts a YouTube Shorts URL', () => {
  assert.equal(youtubeEmbedUrl(`https://youtube.com/shorts/${videoId}`), embedUrl);
});

test('trims surrounding whitespace from URLs', () => {
  assert.equal(youtubeEmbedUrl(`  https://youtu.be/${videoId}  `), embedUrl);
});

test('rejects missing and unsupported URLs', () => {
  assert.equal(youtubeEmbedUrl('https://example.com/video'), null);
  assert.equal(youtubeEmbedUrl(''), null);
  assert.equal(youtubeEmbedUrl(null), null);
});

