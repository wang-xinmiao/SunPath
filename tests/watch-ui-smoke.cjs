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

  assert.equal(await frame.locator('.screen.is-active').getAttribute('data-screen'), 'welcome');
  await frame.locator('[data-register]').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'profile');
  await frame.locator('#profileName').fill('小晴');
  await frame.locator('[data-gender="male"]').click();
  await frame.locator('#saveProfileButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'home');

  assert.equal(await frame.locator('.screen.is-active h1').first().textContent(), '今天的身体状态');
  await page.waitForTimeout(250);
  assert.equal(await frame.locator('.metric-card').count(), 9);
  assert.equal(await frame.locator('#cycleMetric').isHidden(), true);
  await frame.waitForFunction(() => window.SunPathDemo.getState().alertOpen);
  assert.equal(await frame.locator('#alertRecommendations .alert-recommendation').count(), 3);
  assert.match(await frame.locator('#alertDescription').textContent(), /历史偏好|常用方法/);
  await frame.locator('#alertRecommendations .alert-recommendation', { hasText: '听喜欢的歌' }).click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'timer');
  assert.equal((await frame.evaluate(() => window.SunPathDemo.getState())).learning.global.music >= 1, true);
  await frame.locator('#endTimerButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'mood');
  await page.locator('[data-screen="home"]').click();

  await frame.locator('.nav-button[data-go="chat"]').click();
  await frame.locator('#contextOptions [data-context-location="library"]').click();
  await frame.evaluate(() => window.SunPathDemo.showAlert());
  await frame.waitForFunction(() => window.SunPathDemo.getState().alertOpen);
  assert.equal(await frame.locator('#alertRecommendations .alert-recommendation').count(), 3);
  assert.doesNotMatch(await frame.locator('#alertRecommendations').textContent(), /散步|慢走/);
  assert.match(await frame.locator('#alertAdviceText').textContent(), /排除外出散步/);
  await frame.locator('#alertRecommendations .alert-recommendation', { hasText: '轻松看 5 分钟' }).click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'timer');
  const learned = await frame.evaluate(() => window.SunPathDemo.getState().learning);
  assert.equal(learned.global.phone >= 1, true);
  assert.equal(learned.byState.study_seated_high_stress.phone >= 1, true);
  await frame.locator('#endTimerButton').click();
  await page.locator('[data-screen="home"]').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'home');
  assert.equal(await frame.locator('i[data-lucide]').count(), 0, 'unresolved Lucide icon placeholder');

  await frame.locator('.nav-button[data-go="profile"]').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'profile');
  await frame.locator('#profileName').fill('小晴');
  await frame.locator('[data-gender="male"]').click();
  assert.equal((await frame.evaluate(() => window.SunPathDemo.getState())).profile.gender, 'male');
  assert.equal(await frame.locator('#cycleMetric').isHidden(), true);
  await frame.locator('#sharedMethodText').fill('听喜欢的歌慢走十分钟');
  await frame.locator('#shareMethodButton').click();
  assert.equal((await frame.evaluate(() => window.SunPathDemo.getState())).sharedMethods.length, 2);
  await frame.locator('#saveProfileButton').click();
  assert.equal((await frame.evaluate(() => window.SunPathDemo.getState())).profile.name, '小晴');

  await page.locator('[data-screen="mood"]').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'mood');
  await frame.locator('[data-mood="疲惫"]').click();
  await frame.locator('.chip', { hasText: '睡眠' }).click();
  await frame.locator('#saveMoodButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'chat');
  assert.match(await frame.locator('#conversation').textContent(), /结合你刚才|两种信息并不完全一致/);

  await frame.locator('.quick-reply-grid [data-go="suggestion"]').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'suggestion');
  assert.doesNotMatch(await frame.locator('#coreSuggestions').textContent(), /散步|慢走/);
  await frame.locator('.suggestion-card[data-action="reflection"]').click();
  assert.equal(await frame.locator('#durationPicker').isHidden(), true);
  await frame.locator('#startSuggestionButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'reflection');
  await frame.locator('#reflectionText').fill('我担心明天的考试发挥不好。');
  await frame.locator('#saveReflectionButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'chat');
  assert.equal((await frame.evaluate(() => window.SunPathDemo.getState())).context.event, 'study');

  await frame.locator('.quick-reply-grid [data-go="suggestion"]').click();
  await frame.locator('.suggestion-card', { hasText: '呼吸' }).first().click();
  await frame.locator('[data-minutes="1"]').click();
  await frame.locator('#startSuggestionButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().currentScreen === 'timer');
  assert.equal((await frame.evaluate(() => window.SunPathDemo.getState())).selectedSuggestion.duration, 60);
  assert.equal(await frame.locator('#timerRing').evaluate((node) => node.classList.contains('is-breathing')), true);
  assert.match(await frame.locator('#timerHint').textContent(), /现在吸气|现在呼气/);

  const timerHeaderBox = await frame.locator('.timer-header').boundingBox();
  const timerRingBox = await frame.locator('#timerRing').boundingBox();
  const timerActionsBox = await frame.locator('.timer-actions').boundingBox();
  assert.ok(timerHeaderBox.y + timerHeaderBox.height <= timerRingBox.y + 1, 'timer header overlaps breathing ring');
  assert.ok(timerRingBox.y + timerRingBox.height <= timerActionsBox.y + 1, 'breathing ring overlaps timer actions');

  await page.locator('#completeTimerButton').click();
  await frame.waitForFunction(() => window.SunPathDemo.getState().timer.remaining === 0);

  await page.locator('[data-preset="round"]').click();
  await page.waitForTimeout(250);
  frame = page.frames().find((candidate) => candidate.url().includes('watch/index.html') && !candidate.isDetached());
  assert.ok(frame, 'watch iframe did not reload for round mode');
  await frame.waitForLoadState('domcontentloaded');
  await frame.waitForFunction(() => document.documentElement?.dataset.shape === 'round');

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
