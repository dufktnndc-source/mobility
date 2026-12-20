// node tools/sheet.js ids [out.png] [phases] — renders a contact sheet and prints the automatic checks (server on :8770)
const { chromium } = require('playwright');
(async () => { const [ids = '', out = 'sheet.png', ph = '0,0.5', extra = ''] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-proxy-server'] });
  const p = await b.newPage({ viewport: { width: +(process.env.VW || 1200), height: 400 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:8770/tools/sheet.html?ids=${ids}&ph=${ph}${extra}`);
  const r = await (await p.waitForFunction(() => window.report, null, { timeout: 300000 })).jsonValue();
  await p.screenshot({ path: out, fullPage: true });
  for (const [id, v] of Object.entries(r)) console.log(id.padEnd(18), Array.isArray(v) && !v.length ? 'ok' : JSON.stringify(v));
  if (errs.length) console.log('errors', errs); await b.close(); })();
