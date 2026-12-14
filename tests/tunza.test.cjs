const test = require('node:test');
const assert = require('node:assert/strict');

const {
  isFacebookUrl,
  extractFacebookId,
  canonicalFacebookUrl,
  facebookEmbedUrl
} = require('../server/lib/facebook');

test('isFacebookUrl accepts facebook hosts and fb.watch, rejects others', () => {
  assert.equal(isFacebookUrl('https://www.facebook.com/reel/4126643430971059'), true);
  assert.equal(isFacebookUrl('https://web.facebook.com/video.php?v=4126643430971059'), true);
  assert.equal(isFacebookUrl('https://fb.watch/abc123/'), true);
  assert.equal(isFacebookUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), false);
  assert.equal(isFacebookUrl(''), false);
  assert.equal(isFacebookUrl(null), false);
});

test('extractFacebookId reads reel, videos, watch and video.php URLs', () => {
  assert.equal(extractFacebookId('https://www.facebook.com/reel/4126643430971059'), '4126643430971059');
  assert.equal(extractFacebookId('https://www.facebook.com/videos/123456789'), '123456789');
  assert.equal(extractFacebookId('https://www.facebook.com/watch/?v=987654321'), '987654321');
  assert.equal(extractFacebookId('https://www.facebook.com/video.php?v=555555555'), '555555555');
  assert.equal(extractFacebookId('https://www.facebook.com/reel/nope'), '');
});

test('canonicalFacebookUrl keeps reels as reels and other videos as video.php', () => {
  assert.equal(
    canonicalFacebookUrl('https://www.facebook.com/reel/4126643430971059', '4126643430971059'),
    'https://www.facebook.com/reel/4126643430971059'
  );
  assert.equal(
    canonicalFacebookUrl('https://www.facebook.com/video.php?v=42', '42'),
    'https://www.facebook.com/video.php?v=42'
  );
});

test('facebookEmbedUrl uses the official plugin with autoplay=1', () => {
  const url = facebookEmbedUrl('https://www.facebook.com/reel/4126643430971059', '4126643430971059');
  assert.match(url, /^https:\/\/www\.facebook\.com\/plugins\/video\.php\?href=/);
  assert.match(url, /autoplay=1/);
  assert.match(url, /width=640/);
  assert.ok(url.includes(encodeURIComponent('https://www.facebook.com/reel/4126643430971059')));
});
