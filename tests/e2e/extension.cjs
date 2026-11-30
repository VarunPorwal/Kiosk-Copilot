const { chromium } = require('playwright');
const path = require('path');
const ext = path.resolve(__dirname, '../../extension');
const BASE = process.env.BASE_URL || 'http://localhost:3000';
(async () => {
  const ctx = await chromium.launchPersistentContext('', { headless: false, args: ['--headless=new', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`], viewport: { width: 1440, height: 900 } });
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
  const p = await ctx.newPage();
  await p.goto(BASE + '/app', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2000);
  console.log('extension detected by app:', await p.evaluate(() => document.documentElement.dataset.kcExtension));
  await p.keyboard.press('a'); await p.getByText('Demo card (synthetic)').click(); await p.waitForTimeout(800);
  await p.getByText(/counter conversation/).click(); await p.waitForTimeout(12000);
  await p.getByRole('button', { name: /आधार वाली स्पेलिंग/ }).click(); await p.waitForTimeout(400);
  await p.waitForTimeout(1500); // auto-sync, no click
  const stored = await sw.evaluate(async () => (await chrome.storage.session.get('applicant')).applicant);
  console.log('handoff stored:', stored ? `${stored.name}, ${stored.fields.length} fields` : 'NONE');
  const src = require('fs').readFileSync(ext + '/sidepanel.js', 'utf8');
  const fnSrc = src.slice(src.indexOf('function smartFill'), src.indexOf('fillBtn.addEventListener'));
  const portal = await ctx.newPage();
  await portal.goto('file://' + path.resolve(__dirname, '../fixtures/state-portal.html'));
  const res = await portal.evaluate(([code, fields]) => { const f = new Function(code + '; return smartFill;')(); return f(fields); }, [fnSrc, stored.fields]);
  console.log('filled:', res.filled.join(','), '| missed:', res.missed.join(','));
  const vals = await portal.evaluate(() => Array.from(document.querySelectorAll('input,select')).map(i => `${i.name}=${i.value}`).join(' | '));
  console.log(vals);
  await ctx.close();
})();
