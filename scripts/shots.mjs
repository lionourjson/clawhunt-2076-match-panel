import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'screenshots');
const PORT = 5217;
const BASE = `http://127.0.0.1:${PORT}`;
function browserPath() {
  const paths = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
  const found = paths.find(existsSync);
  if (!found) throw new Error('Chrome or Edge is required for screenshot capture');
  return found;
}
async function ready() {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* wait for preview */ }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error('Vite preview did not start');
}
async function main() {
  if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) throw new Error('Run npm run build before npm run shots');
  mkdirSync(OUT, { recursive: true });
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'inherit' });
  let browser;
  try {
    await ready();
    const { chromium } = await import('playwright-core');
    browser = await chromium.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(15000);
    const shots = [
      { file: 'candidate-list.png', state: '', selector: '[data-testid="candidate-list"]' },
      { file: 'evidence-expanded.png', state: '?state=evidence', selector: '[data-testid="evidence-details"]' },
      { file: 'reject-dialog.png', state: '?state=reject', selector: '[role="dialog"]' },
      { file: 'empty-state.png', state: '?mock=empty', selector: '[data-testid="empty-state"]' },
    ];
    for (const shot of shots) {
      await page.goto(`${BASE}/match/sd/SD-2048/candidates${shot.state}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector(shot.selector);
      if (shot.file === 'evidence-expanded.png') {
        await page.getByText('解决方案标签', { exact: true }).waitFor();
        await page.getByText('会员企业档案', { exact: true }).waitFor();
        await page.getByText('2026-11-28 10:30', { exact: true }).waitFor();
      }
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, shot.file), fullPage: true });
      console.log(`[shots] ${shot.file}: evidence state visible`);
    }
    console.log('[shots] 4 requested screenshots captured');
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch((error) => { console.error('[shots] failed:', error.message); process.exit(1); });
