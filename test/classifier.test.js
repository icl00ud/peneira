const test = require('node:test');
const assert = require('node:assert');
const { createClassifier, normalizeTitle } = require('../src/content/classifier.js');

test('XP / bonus / boost rewards are always junk', () => {
  const c = createClassifier();
  for (const title of [
    'Bônus +15% XP PokeIdle',
    'Bônus +15% XP PokeIdle (10h)',
    'Bônus de +15% Capture Boost',
    '+10% EXP',
    'XP x2 por 1 hora',
    'Shiny boost',
  ]) {
    assert.strictEqual(c.classify({ title, user: 'a' }).junk, true, title);
  }
});

test('normal, rare redeems stay visible', () => {
  const c = createClassifier();
  for (const title of ['Escolher a próxima música', 'Hidratar o streamer', 'Mandar recado na tela', 'Highlight My Message']) {
    assert.strictEqual(c.classify({ title, user: 'a' }).junk, false, title);
  }
});

test('a new reward redeemed by many people in a burst gets learned as junk', () => {
  const c = createClassifier();
  const t0 = 1_000_000;
  assert.strictEqual(c.classify({ title: 'Pegar pokébola', user: 'a', now: t0 }).junk, false);
  assert.strictEqual(c.classify({ title: 'Pegar pokébola', user: 'b', now: t0 + 1000 }).junk, false);
  assert.strictEqual(c.classify({ title: 'Pegar pokébola', user: 'c', now: t0 + 2000 }).junk, true);
  assert.ok(c.learned.has('pegar pokébola'));
});

test('the same reward spread over a long time is not a burst', () => {
  const c = createClassifier();
  const t0 = 1_000_000;
  for (let i = 0; i < 6; i++) {
    assert.strictEqual(c.classify({ title: 'Escolher a próxima música', user: 'u' + i, now: t0 + i * 120_000 }).junk, false);
  }
});

test('user keywords', () => {
  const c = createClassifier();
  c.setKeywords(['dança']);
  assert.strictEqual(c.classify({ title: 'Streamer dança', user: 'a' }).junk, true);
});

test('normalizeTitle strips duration and cost', () => {
  assert.strictEqual(normalizeTitle('Bônus +15% XP PokeIdle (10h)'), 'bônus +15% xp pokeidle');
  assert.strictEqual(normalizeTitle('Hidratar 1.000'), 'hidratar');
});
