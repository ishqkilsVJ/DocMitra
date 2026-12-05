/**
 * DocMitra Command Dashboard & Header Shell Unit Tests
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const html = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');

// Mock minimal browser globals for analytics-service & dashboard-ui
const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};

const { loadUserStats, calculateTotalTimeSavedFormatted, recordPrintEvent } = await import('../src/services/analytics-service.js');
const { buildDashboardMetricsSnapshot } = await import('../src/ui/dashboard-ui.js');

console.log('🧪 Running DocMitra Dashboard & Header Shell Tests...');

// 1. Fresh install stats start at 0 (Zero Dummy Data)
const fresh = loadUserStats();
assert.strictEqual(fresh.renamedCount, 0);
assert.strictEqual(fresh.pdfProcessedCount, 0);
assert.strictEqual(fresh.imagesProcessedCount, 0);
assert.strictEqual(calculateTotalTimeSavedFormatted(fresh), '0 Mins');

recordPrintEvent(2);
const updated = loadUserStats();
assert.strictEqual(updated.printSetsCount, 2);
assert.strictEqual(calculateTotalTimeSavedFormatted(updated), '6 Mins');

// 2. Dashboard snapshot aggregates real Master Registry instance cleanly
const { masterRegistry } = await import('../src/core/master-registry.js');
masterRegistry.init(true);
const snap = buildDashboardMetricsSnapshot(masterRegistry, updated);
assert(snap.docsCount >= 32, `Expected >= 32 Master Docs from real registry, got ${snap.docsCount}`);
assert(snap.presetsCount >= 2, `Expected >= 2 Presets from real registry, got ${snap.presetsCount}`);
assert(snap.linkedRulesCount >= 1, `Expected >= 1 Linked Rules from real registry, got ${snap.linkedRulesCount}`);
assert.strictEqual(snap.batchPrintSetsCount, 2);

// 3. Header must contain Dashboard tab, Master Data, Theme Toggle, Settings + Red Update Dot,
//    and MUST NOT render bulky right-side header badges that cause clipping.
const headerBlock = html.slice(html.indexOf('<header id="app-header"'), html.indexOf('</header>'));
assert(headerBlock.includes('id="tabModDashboard"') && headerBlock.includes('data-view="dashboard"'), 'Header must contain Dashboard tab');
assert(headerBlock.includes('id="btnOpenMasterHub"'), 'Header must contain Master Data button');
assert(headerBlock.includes('id="themeToggleBtn"'), 'Header must contain Theme toggle button');
assert(headerBlock.includes('id="openSettingsBtn"') && headerBlock.includes('id="headerSettingsUpdateDot"'), 'Header must contain Settings button and Red Update Dot');
assert(!headerBlock.includes('id="licenseStatusBadge"'), 'Redundant right-side License badge must be removed from Header');
assert(html.includes('id="view-dashboard"') && html.includes('data-dash-launch="print-studio"'), 'Dashboard view and Bento launch cards required');
const dashSection = html.slice(html.indexOf('<section id="view-dashboard"'), html.indexOf('<section id="view-bulk-renamer"'));
assert(!/Alt\+\d|Ctrl\+,/i.test(dashSection), 'Dashboard view & footer must NOT expose shortcut hints');
assert(dashSection.includes('class="h-14 w-full bg-slate-900'), 'Dashboard footer must match studio h-14 black bar height');
assert(html.includes('about-hero-luminous') && html.includes('dash-pastel-canvas'), 'Sample 3 Luminous Pastel Glass Bento styles must be applied');

console.log('🎉 ALL DASHBOARD & HEADER SHELL TESTS PASSED 100%!');
