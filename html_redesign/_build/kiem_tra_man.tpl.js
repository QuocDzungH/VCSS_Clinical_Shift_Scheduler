async (page) => {
  const V = '__VERSION__';
  const ACC = __ACCOUNTS__;
  const WIDTHS = __WIDTHS__;
  const base = 'file:///c:/Users/dungh/Downloads/Schedule_btc/SC-04/html_redesign/' + V + '/index.html';
  const out = { version: V, runs: [], errors: [], overflow: [], net: [], screens: 0 };
  let errs = [];
  const onErr = e => errs.push('pageerror: ' + e.message);
  const onCon = m => { if (m.type() === 'error') errs.push('console: ' + m.text()); };
  const onReq = r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:') && !/fonts\.(googleapis|gstatic)\.com/.test(u)) out.net.push(r.method() + ' ' + u); };
  page.on('pageerror', onErr); page.on('console', onCon); page.on('request', onReq);
  try {
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: w > 600 ? 900 : 844 });
      for (const [u, d] of ACC) {
        errs = [];
        await page.goto(base + '?as=' + u + (d ? '&d=' + d : ''));
        await page.waitForTimeout(250);
        if (errs.length) out.errors.push([w, u, d, '(mở trang)', errs.slice()]);
        const routes = await page.evaluate(() => window.SC_ROUTES || []);
        for (const h of routes) {
          errs = [];
          await page.evaluate(h => { location.hash = h; }, h);
          await page.waitForTimeout(110);
          const ov = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth);
          if (ov > 1) out.overflow.push([w, u, d, h, ov]);
          if (errs.length) out.errors.push([w, u, d, h, errs.slice()]);
          out.screens++;
        }
        out.runs.push(w + ' ' + u + (d ? '@' + d : '') + ': ' + routes.length);
      }
    }
  } finally {
    page.off('pageerror', onErr); page.off('console', onCon); page.off('request', onReq);
  }
  out.errors = out.errors.slice(0, 15); out.overflow = out.overflow.slice(0, 25); out.net = [...new Set(out.net)].slice(0, 10);
  return out;
}
