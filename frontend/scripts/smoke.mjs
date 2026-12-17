import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5173';
const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok, extra });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
};

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
});
const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('favicon')) pageErrors.push(m.text());
});

// ---- Landing
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
check('landing hero', await page.locator('h1:has-text("Every Student Concern")').count() === 1);
check('footer', await page.locator('footer').count() === 1);

// ---- Login validation
await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
await page.fill('#email', 'not-an-email');
await page.fill('#password', 'x');
await page.click('button[type=submit]');
await page.waitForTimeout(300);
check('login validation errors', await page.locator('.field-error').count() >= 1);

// ---- Student login (demo)
await page.fill('#email', 'student@uniresolve.edu');
await page.fill('#password', 'student123');
await page.click('button[type=submit]');
await page.waitForURL('**/dashboard', { timeout: 8000 });
check('student redirected to dashboard', page.url().includes('/dashboard'));
await page.waitForSelector('text=Active requests', { timeout: 5000 });
await page.waitForTimeout(900);
check('dashboard stats render', await page.locator('text=Total cases').count() === 1);
check('recent cases listed', await page.locator('a[href^="/cases/OB-"]').count() >= 3);
check('raise concern button', await page.locator('a:has-text("Raise a New Concern")').first().count() === 1);

// ---- New concern submission
await page.click('a:has-text("Raise a New Concern")');
await page.waitForURL('**/new-concern');
const desc = 'The water pump in my hostel Block C has been broken for five days and we have to fetch water from Block A every morning before lectures.';
await page.fill('#description', desc);
await page.click('button[type=submit]');
await page.waitForSelector('text=Concern submitted', { timeout: 8000 });
const ref = await page.locator('text=/OB-2025-0\\d+/').first().textContent();
check('case submitted with reference', /OB-2025-0\d+/.test(ref || ''), ref);
await page.click('button:has-text("View case timeline")');
await page.waitForURL('**/cases/OB-*');
check('case detail opens', (await page.locator('h2.font-mono').first().textContent()).trim().length > 0);
check('case timeline renders', await page.locator('text=Case timeline').count() === 1);

// ---- My Cases: search & filter
await page.click('a:has-text("My Cases")');
await page.waitForURL('**/cases');
await page.waitForSelector('a[href^="/cases/OB-"]', { timeout: 6000 });
await page.waitForTimeout(600);
const allCount = await page.locator('a[href^="/cases/OB-"]').count();
check('case list renders', allCount >= 5, `${allCount} shown`);
await page.fill('input[aria-label="Search cases"]', 'refund');
await page.waitForSelector('a[href^="/cases/OB-"]', { timeout: 6000 });
await page.waitForTimeout(400);
const refundCount = await page.locator('a[href^="/cases/OB-"]').count();
check('search filters cases', refundCount >= 1 && refundCount < allCount, `${refundCount} refund cases`);
await page.fill('input[aria-label="Search cases"]', '');
await page.waitForSelector('a[href^="/cases/OB-"]', { timeout: 6000 });
await page.selectOption('select[aria-label="Filter by status"]', 'resolved');
await page.waitForTimeout(900);
const resolvedCount = await page.locator('a[href^="/cases/OB-"]').count();
check('status filter works', resolvedCount >= 3, `${resolvedCount} resolved`);
await page.click('text=Reset filters');
await page.waitForTimeout(800);

// ---- Notifications
await page.click('a[href="/notifications"]');
await page.waitForURL('**/notifications');
await page.waitForSelector('li:has-text("Water restoration")', { timeout: 6000 });
check('notifications page', true);
const markBtn = page.locator('button:has-text("Mark as read")').first();
if (await markBtn.count()) {
  await markBtn.click();
  await page.waitForTimeout(400);
  check('mark as read', await page.locator('button:has-text("Mark as read")').count() < 6);
}

// ---- Profile
await page.click('a[href="/profile"]');
await page.waitForSelector('text=Personal details');
await page.fill('#pPhone', '+234 801 234 5678');
await page.click('button:has-text("Save changes")');
await page.waitForSelector('text=Profile updated successfully', { timeout: 5000 });
check('profile save works', true);

// ---- Password change validation
await page.click('button:has-text("Change password")');
await page.fill('#newPw', 'weak');
await page.click('button:has-text("Update password")');
await page.waitForTimeout(300);
check('password validation', await page.locator('.field-error').count() >= 1);

// ---- Logout
await page.click('aside button:has-text("Logout")');
await page.waitForURL(BASE + '/');
check('logout returns to landing', page.url() === BASE + '/');

// ---- Officer login redirects to staff gate
await page.goto(BASE + '/login');
await page.fill('#email', 'officer@uniresolve.edu');
await page.fill('#password', 'officer123');
await page.click('button[type=submit]');
await page.waitForURL('**/staff', { timeout: 8000 });
check('officer redirected to /staff', true);
await page.click('button:has-text("Sign out of this preview")');
await page.waitForURL(BASE + '/');
await page.waitForTimeout(400);

// ---- Registration
await page.goto(BASE + '/register');
await page.fill('#fullName', 'Test Student Two');
await page.fill('#email', 'test2@uniresolve.edu');
await page.fill('#password', 'Testpass1');
await page.fill('#confirm', 'Testpass1');
await page.click('input[type=checkbox]'); // terms
await page.locator('input[type=checkbox]').nth(1).check(); // privacy
await page.click('button[type=submit]');
await page.waitForURL('**/dashboard', { timeout: 10000 });
check('registration + auto-login', true);
await page.waitForSelector('text=No cases yet', { timeout: 6000 });
check('new student sees empty dashboard', true);

// ---- Logout new student, then forgot password
await page.click('aside button:has-text("Logout")');
await page.waitForURL(BASE + '/');

// ---- Forgot password
await page.goto(BASE + '/forgot-password');
await page.fill('#email', 'test2@uniresolve.edu');
await page.click('button[type=submit]');
await page.waitForSelector('text=Check your inbox', { timeout: 5000 });
check('forgot password flow', true);

// ---- Direct URL guard
await page.goto(BASE + '/dashboard');
await page.waitForURL('**/login', { timeout: 5000 });
check('unauthenticated guard redirects to login', true);

check('no console/page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

await browser.close();
const fails = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} checks passed`);
process.exit(fails ? 1 : 0);
