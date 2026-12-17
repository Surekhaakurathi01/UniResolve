/**
 * Phase 3 smoke test — department officer portal.
 */
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5174';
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
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

// ── Login as demo housing officer ───────────────────────────────────────────
await page.goto(`${BASE}/login`);
await page.fill('#email', 'officer@uniresolve.edu');
await page.fill('#password', 'officer123');
await page.click('button[type=submit]');
await page.waitForURL('**/dept/dashboard', { timeout: 10000 });
check('officer login redirects to dept dashboard', true);

// ── Layout ──────────────────────────────────────────────────────────────────
await page.waitForSelector('text=Housing & Residence', { timeout: 8000 });
check('sidebar shows department identity', true);
check('dept code badge', await page.locator('text=HR · Officer').count() === 1);
for (const link of ['/dept/requests', '/dept/deadlines', '/dept/notifications', '/dept/profile']) {
  check(`nav link ${link}`, await page.locator(`aside a[href="${link}"]`).count() === 1);
}
check('page title', await page.locator('h1:has-text("Dashboard")').count() === 1);

// ── Dashboard content ────────────────────────────────────────────────────────
await page.waitForSelector('text=Department Workspace', { timeout: 8000 });
check('welcome banner', true);
await page.waitForSelector('text=Total', { timeout: 5000 });
check('stat cards render', true);
const totalShown = await page.locator('text=total requests').first().textContent();
check('request count line', /total requests/.test(totalShown ?? ''), totalShown?.trim());
check('recent requests list', await page.locator('text=Recent Requests').count() === 1);
check('status distribution', await page.locator('text=Status Distribution').count() === 1);
check('monthly trend', await page.locator('text=Monthly Trend').count() === 1);
check('pending actions panel', await page.locator('text=Pending Actions').count() >= 1);
check('overdue badge on dashboard', await page.locator('text=OVERDUE').count() >= 1);

// ── Requests list ────────────────────────────────────────────────────────────
await page.click('aside a[href="/dept/requests"]');
await page.waitForURL('**/dept/requests');
await page.waitForSelector('text=Requests', { timeout: 8000 });
check('requests page loads', true);
await page.waitForSelector('text=RQ-HR-', { timeout: 6000 });
const rows = await page.locator('li:has-text("RQ-HR-")').count();
check('HR requests listed', rows >= 5, `${rows} rows`);

// Search filter
await page.fill('input[placeholder*="Search request number"]', 'refund');
await page.waitForTimeout(400);
const refundRows = await page.locator('li:has-text("RQ-HR-")').count();
check('search narrows results', refundRows === 1, `${refundRows} rows`);
await page.fill('input[placeholder*="Search request number"]', '');

// Status filter
await page.selectOption('select >> nth=0', 'SUBMITTED');
await page.waitForTimeout(300);
const submittedRows = await page.locator('li:has-text("RQ-HR-")').count();
check('status filter works', submittedRows >= 1, `${submittedRows} rows`);
await page.selectOption('select >> nth=0', 'all');

// ── Request detail ──────────────────────────────────────────────────────────
await page.click('a[href*="/dept/requests/hr-req-1"]');
await page.waitForURL('**/dept/requests/hr-req-1');
await page.waitForSelector('text=RQ-HR-2025-0102', { timeout: 8000 });
check('request detail loads', true);
check('approved info section', await page.locator('text=Approved Information').count() === 1);
check('privacy notice', await page.locator('text=approved for sharing').count() === 1);
check('timeline', await page.locator('text=Request Timeline').count() === 1);

// Add an internal remark
await page.click('button:has-text("Add Remark")');
await page.fill('textarea', 'Inspection scheduled with maintenance team.');
await page.check('input[type=checkbox]');
await page.click('button:has-text("Submit")');
await page.waitForSelector('text=Request updated successfully', { timeout: 8000 });
check('internal remark added', true);
check('remark in timeline', await page.locator('text=Internal note added').count() >= 1);

// Request clarification
await page.click('button:has-text("Request Info")');
await page.fill('textarea', 'Can you confirm the exact window latch model?');
await page.click('button:has-text("Submit")');
await page.waitForSelector('text=Clarifications', { timeout: 8000 });
check('clarification requested — status now NEEDS_INFO', await page.locator('text=Needs Info').count() >= 1);

// Resume processing
await page.click('button:has-text("Resume Processing")');
await page.click('button:has-text("Submit")');
await page.waitForTimeout(800);
check('resumed processing', await page.locator('text=In Progress').count() >= 1);

// Resolve with confirmation modal
await page.click('button:has-text("Mark Resolved")');
await page.fill('textarea', 'Window latch replaced and room inspected; damaged items compensated.');
await page.click('button[type=submit]:has-text("Mark Resolved")');
await page.waitForSelector('text=Mark as Resolved?', { timeout: 5000 });
check('resolve confirmation modal', true);
await page.locator('.fixed button:has-text("Mark Resolved")').last().click();
await page.waitForSelector('text=Request resolved', { timeout: 8000 });
check('request resolved via modal', true);

// ── New SUBMITTED request — acknowledge flow ─────────────────────────────────
await page.goto(`${BASE}/dept/requests/hr-req-3`);
await page.waitForSelector('text=RQ-HR-2025-0095', { timeout: 8000 });
await page.click('button:has-text("Acknowledge")');
await page.fill('textarea', 'Received; verifying duplicate payment with the bursary.');
await page.click('button:has-text("Submit")');
await page.waitForSelector('text=Request updated successfully', { timeout: 8000 });
check('acknowledge flow works', true);

// Reject flow with modal
await page.goto(`${BASE}/dept/requests/hr-req-4`);
await page.waitForSelector('text=RQ-HR-2025-0091', { timeout: 8000 });
await page.click('button:has-text("Reject")');
await page.fill('textarea', 'Ground-floor rooms are fully occupied; placed on priority waitlist instead.');
await page.click('button[type=submit]:has-text("Reject Request")');
await page.waitForSelector('text=Reject this request?', { timeout: 5000 });
check('reject confirmation modal', true);
await page.locator('.fixed button:has-text("Reject")').last().click();
await page.waitForSelector('text=Request rejected', { timeout: 8000 });
check('request rejected via modal', true);

// ── Assign officer ──────────────────────────────────────────────────────────
await page.goto(`${BASE}/dept/requests/hr-req-2`);
await page.waitForSelector('text=RQ-HR-2025-0098', { timeout: 8000 });
await page.click('button:has-text("Assign Officer")');
await page.fill('input[placeholder*="Full name"]', 'Daniel Mensah');
await page.click('button:has-text("Submit")');
await page.waitForTimeout(800);
check('officer assigned', await page.locator('text=Assigned:').count() >= 1);

// ── Deadlines page ──────────────────────────────────────────────────────────
await page.click('aside a[href="/dept/deadlines"]');
await page.waitForURL('**/dept/deadlines');
await page.waitForSelector('text=Deadlines & Alerts', { timeout: 8000 });
check('deadlines page loads', true);
await page.waitForSelector('text=Due This Week', { timeout: 8000 });
check('summary cards', await page.locator('text=Due This Week').count() === 1);
check('overdue row highlighted', await page.locator('text=Overdue 1d').count() >= 1);
check('deadline table', await page.locator('text=All Requests by Target Date').count() === 1);

// ── Notifications page ───────────────────────────────────────────────────────
await page.click('aside a[href="/dept/notifications"]');
await page.waitForURL('**/dept/notifications');
await page.waitForSelector('text=Notifications', { timeout: 8000 });
check('notifications page loads', true);
await page.waitForSelector('text=New high-priority request', { timeout: 5000 });
check('HR notification shown', true);
check('unread filter toggle', await page.locator('button:has-text("unread")').count() === 1);
await page.click('button:has-text("Mark all read")');
await page.waitForTimeout(600);
check('mark all read clears unread', await page.locator('text=All caught up').count() === 1);

// ── Profile page ────────────────────────────────────────────────────────────
await page.click('aside a[href="/dept/profile"]');
await page.waitForURL('**/dept/profile');
await page.waitForSelector('text=Daniel Mensah', { timeout: 8000 });
check('profile page loads', true);
await page.fill('#ph', '+234 803 555 0147');
await page.click('button:has-text("Save")');
await page.waitForSelector('text=Profile updated', { timeout: 5000 });
check('phone save works', true);

// ── Student guard: officers can't open student portal ────────────────────────
await page.goto(`${BASE}/dashboard`);
await page.waitForTimeout(800);
check('officer blocked from student portal', page.url().endsWith('/staff'), page.url());
// And the staff gate is still reachable for admins
await page.goto(`${BASE}/dept/dashboard`);
await page.waitForSelector('text=Department Workspace', { timeout: 8000 });
check('officer can return to dept portal', true);

// ── Logout via dropdown ─────────────────────────────────────────────────────
await page.goto(`${BASE}/dept/dashboard`);
await page.waitForSelector('h1', { timeout: 5000 });
await page.click('header button:has-text("Mensah")');
await page.waitForSelector('text=My Profile', { timeout: 3000 });
await page.click('button:has-text("Logout")');
await page.waitForURL(`${BASE}/`, { timeout: 8000 });
check('logout returns to landing', true);

check('no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));

await browser.close();

const fails = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} checks passed`);
process.exit(fails ? 1 : 0);
