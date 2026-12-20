// Saves card thumbnails to figure/thumbs/<id>.png. Usage: (serve repo on :8770) node tools/thumbs.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-proxy-server'] });
  const p = await b.newPage({ deviceScaleFactor: 1 });
  await p.goto('http://127.0.0.1:8770/tools/thumbs.html');
  const t = await (await p.waitForFunction(() => window.thumbs, null, { timeout: 180000 })).jsonValue();
  const dir = path.join(__dirname, '..', 'figure', 'thumbs'); fs.mkdirSync(dir, { recursive: true });
  for (const [id, url] of Object.entries(t)) fs.writeFileSync(path.join(dir, id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(Object.keys(t).length, 'thumbnails'); await b.close();
})();
