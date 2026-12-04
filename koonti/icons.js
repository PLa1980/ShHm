// Tekee versioille omat kuvakkeet: pääsovelluksen kuvake + merkintä (V1, V2). Käyttö: node icons.js <pääsovelluksen kansio> <ikonikansio>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [SRC, OUT] = process.argv.slice(2);
(async () => {
  const base = 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, 'icon-512.png')).toString('base64');
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [id, label] of [['v1', 'V1'], ['v2', 'V2']]) {
    fs.mkdirSync(path.join(OUT, id), { recursive: true });
    for (const S of [512, 192, 180]) {
      const url = await p.evaluate(async ({ base, label, S }) => {
        const im = new Image(); im.src = base; await im.decode();
        const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, S, S);
        const w = 0.5 * S, h = 0.25 * S, x = (S - w) / 2, y = 0.62 * S, r = 0.06 * S, lw = Math.max(2, 0.022 * S);
        g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = '#14190f'; g.fill(); g.lineWidth = lw; g.strokeStyle = '#c8d96a'; g.stroke();
        g.fillStyle = '#c8d96a'; g.font = `800 ${0.2 * S}px "Helvetica Neue",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(label, S / 2, y + h / 2 + 0.008 * S);
        return c.toDataURL('image/png');
      }, { base, label, S });
      fs.writeFileSync(path.join(OUT, id, `icon-${S}.png`), Buffer.from(url.split(',')[1], 'base64'));
    }
  }
  await b.close(); console.log('kuvakkeet tehty');
})();
