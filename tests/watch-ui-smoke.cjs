const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const previewUrl = pathToFileURL(path.resolve(__dirname, '../app/preview.html')).href;

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1
  });

  await page.goto(previewUrl);
  await page.waitForSelector('#watchFrame');

  let frame = page.frames().find((candidate) => candidate.url().includes('watch/index.html'));
  assert.ok(frame, 'watch iframe did not load');
  await frame.waitForFunction(() => Boolean(window.SunPathDemo));

  assert.equal(await frame.locator('.screen.is-active').getAttribute('data-screen'), 'home');
  assert.equal(await frame.locator('.screen.is-active h1').first().innerText(), '压力偏高');
  assert.equal(await frame.locator('i[data-lucide]').count(), 0, 'unresolved Lucide icon placeholder');

  await page.locator('[data-screen="mood"]').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'mood');
  await frame.locator('[data-mood="疲惫"]').click();
  await frame.locator('.chip', { hasText: '睡眠' }).click();
  await frame.locator('#saveMoodButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'home');

  await frame.locator('[data-go="suggestion"]').first().click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'suggestion');
  await frame.locator('.suggestion-card').nth(1).click();
  await frame.locator('#startSuggestionButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'timer');

  await page.locator('#completeTimerButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().timer.remaining === 0);

  await page.locator('[data-preset="round"]').click();
  await page.waitForFunction(() => {
    const current = window.location.href;
    return current.includes('preview.html');
  });
  frame = page.frames().find((candidate) => candidate.url().includes('watch/index.html'));
  await frame.waitForFunction(() => document.documentElement.dataset.shape === 'round');

  await page.locator('[data-theme="light"]').click();
  await frame.waitForFunction(() => document.documentElement.dataset.theme === 'light');

  const overflow = await frame.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight,
    viewportHeight: document.documentElement.clientHeight
  }));
  assert.ok(overflow.width <= overflow.viewport + 1, `horizontal overflow: ${JSON.stringify(overflow)}`);
  assert.ok(overflow.height <= overflow.viewportHeight + 1, `vertical overflow: ${JSON.stringify(overflow)}`);

  await page.screenshot({
    path: '/tmp/sunpath-watch-preview.png',
    fullPage: true
  });

  await browser.close();
  console.log('watch UI smoke test passed');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
