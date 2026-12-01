import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { themeForTime, DAY_START, DAY_END } from '../src/utils/theme.js';

const at = (h, m = 0) => new Date(2026, 10, 30, h, m);

test('themeForTime: 9:00–19:59 светлая, остальное тёмная', () => {
  assert.equal(themeForTime(at(8, 59)), 'dark');
  assert.equal(themeForTime(at(9, 0)), 'light');
  assert.equal(themeForTime(at(14)), 'light');
  assert.equal(themeForTime(at(19, 59)), 'light');
  assert.equal(themeForTime(at(20, 0)), 'dark');
  assert.equal(themeForTime(at(0)), 'dark');
});

test('index.html и configurator/index.html используют те же часы, что и theme.js', async () => {
  for (const f of ['../index.html', '../configurator/index.html']) {
    const html = await readFile(new URL(f, import.meta.url), 'utf8');
    assert.ok(html.includes(`h >= ${DAY_START} && h < ${DAY_END}`), f);
  }
});
