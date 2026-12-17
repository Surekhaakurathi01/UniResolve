import { chromium } from 'playwright-core';

const b = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
});
const page = await b.newPage({ viewport: { width: 375, height: 812 } });
await page.goto('http://localhost:5173/login');
await page.fill('#email', 'student@uniresolve.edu');
await page.fill('#password', 'student123');
await page.click('button[type=submit]');
await page.waitForURL('**/dashboard');
await page.waitForTimeout(900);

console.log('horizontal overflow:', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
console.log('hamburger visible:', await page.locator('button[aria-label="Open menu"]').isVisible());
const aside = page.locator('aside').first();
console.log('sidebar off-canvas:', await aside.evaluate((el) => el.getBoundingClientRect().right <= 0));
await page.click('button[aria-label="Open menu"]');
await page.waitForTimeout(400);
console.log('sidebar opens on tap:', await aside.evaluate((el) => el.getBoundingClientRect().left === 0));
await page.click('button[aria-label="Close menu"]');
await page.waitForTimeout(300);
await page.screenshot({ path: 'screenshots/mobile-dashboard.png' });

await page.goto('http://localhost:5173/');
await page.waitForTimeout(600);
console.log('landing overflow:', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1));
await page.screenshot({ path: 'screenshots/mobile-landing.png' });

// Tablet
await page.setViewportSize({ width: 768, height: 1024 });
await page.goto('http://localhost:5173/');
await page.waitForTimeout(500);
console.log('tablet overflow:', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1));

await b.close();
console.log('done');
