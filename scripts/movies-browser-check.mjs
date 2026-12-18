import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE = process.env.PORTFOLIO_TEST_ORIGIN || 'http://localhost:8099';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const failures = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (error) => failures.push('pageerror: ' + error.message));
  const response = await page.goto(BASE + '/movies', { waitUntil: 'domcontentloaded', timeout: 30000 });
  assert(response && response.status() === 200, '/movies must return HTTP 200');
  await page.waitForFunction(() => document.querySelectorAll('#filmGrid .card').length === 4, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll('#prodList .prod').length === 3, { timeout: 15000 });
  assert.equal(await page.locator('#filmGrid .card').count(), 4, 'four released films/shorts should render');
  assert.equal(await page.locator('#prodList .prod').count(), 3, 'all three in-production projects should render');
  assert.equal(await page.locator('#prodList .daily').count(), 2, 'only the two unique production dailies should render');
  assert(!(await page.locator('#prodList').innerText()).includes('Teaser released, fully coded'), 'released METER DOWN teaser must not be duplicated as a daily');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://anchit-tandon.com/movies');
  assert.equal(await page.locator('#video').getAttribute('aria-label'), 'Film player');
  const catalogueResponse = await page.request.get(BASE + '/movies/movies.json');
  assert.equal(catalogueResponse.status(), 200, 'Movies catalogue must be served');
  const catalogue = await catalogueResponse.json();
  assert.equal(catalogue.films.length, 4);
  assert.equal(catalogue.in_production.length, 3);
  await page.waitForFunction(() => window.Hls && typeof window.Hls.isSupported === 'function', undefined, { timeout: 15000 });

  // Exercise the first three full HLS masters serially. This is a playback
  // smoke, not a render: each film is allowed one active decoder at a time.
  const expectedTitles = ['EK HI GAADI HAI', 'METER DOWN', 'A Boat Made of Paper'];
  for (let i = 0; i < 3; i++) {
    const card = page.locator('#filmGrid .card').nth(i);
    const title = await card.locator('h3').innerText();
    assert(title.includes(expectedTitles[i]), 'unexpected catalogue order at card ' + i + ': ' + title);
    await card.locator('button.btn.primary').click();
    await page.waitForFunction(() => {
      const video = document.querySelector('#video');
      return video && video.readyState >= 2 && video.currentTime > 0.5;
    }, undefined, { timeout: 30000 });
    const playback = await page.locator('#video').evaluate((video) => ({
      currentTime: video.currentTime,
      readyState: video.readyState,
      error: video.error ? video.error.code : null,
      paused: video.paused,
      currentSrc: video.currentSrc
    }));
    assert(playback.currentTime > 0.5, title + ' playback did not advance');
    assert(playback.readyState >= 2, title + ' did not reach HAVE_CURRENT_DATA');
    assert.equal(playback.error, null, title + ' media element error');
    assert.equal(playback.paused, false, title + ' unexpectedly paused');
    await page.locator('#video').evaluate((video) => video.pause());
    console.log('PLAYBACK PASS: ' + title + ' (' + playback.currentTime.toFixed(2) + 's, readyState ' + playback.readyState + ')');
  }

  // Check responsive geometry at a narrow phone width after the playback
  // checks have completed; no parallel tabs or decoders are opened.
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
    productionVisible: !!document.querySelector('#production'),
    playerWidth: Math.round(document.querySelector('#player').getBoundingClientRect().width)
  }));
  assert(mobile.documentWidth <= mobile.viewportWidth + 2, 'mobile horizontal overflow: ' + JSON.stringify(mobile));
  assert(mobile.productionVisible && mobile.playerWidth > 0, 'production section/player missing on mobile');
  assert.deepEqual(failures, [], 'Movies page JavaScript errors');
  console.log('MOVIES BROWSER QA PASSED: /movies route, 4 released cards, 3 production cards, 3 sequential HLS playback checks, mobile layout.');
} finally {
  await browser.close();
}
