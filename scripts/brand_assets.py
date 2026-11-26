"""Render brand PNGs (app icons, favicons) and the logo preview sheet shots/logo.png from brand/*.svg."""
import os
from playwright.sync_api import sync_playwright
ROOT = '/workspace/digital-subs-store'; B = ROOT + '/brand/'
def r(n): return open(B + n).read()
def sized(svg, s): return svg.replace('width="512" height="512"', f'width="{s}" height="{s}"', 1)
mono, full = r('code-monogram.svg'), r('code-monogram-fullbleed.svg')
lock, word = r('code-lockup.svg'), r('code-wordmark.svg')
def shot(pg, html, path, w, h, scale=1):
    pg.set_viewport_size({'width': w, 'height': h}); pg.set_content(f'<html><body style="margin:0;background:transparent">{html}</body></html>')
    pg.screenshot(path=path, omit_background=True, clip={'x': 0, 'y': 0, 'width': w, 'height': h})
lbl = 'font:600 10px/1 -apple-system,Helvetica,Arial;letter-spacing:.14em;text-transform:uppercase;color:#86868b;margin:0 0 22px'
cap = 'font:400 11px/1.4 -apple-system,Helvetica,Arial;color:#86868b;margin-top:14px'
navlinks_en = ''.join(f'<span>{x}</span>' for x in ['Streaming', 'Music', 'Gaming', 'AI'])
navlinks_ar = ''.join(f'<span>{x}</span>' for x in ['البث', 'الموسيقى', 'الألعاب', 'الذكاء الاصطناعي'])
def nav(bg, fg, links, rtl=False):
    return (f'<div style="background:{bg};color:{fg};border-radius:12px;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;width:344px;box-shadow:0 4px 20px rgba(0,0,0,.08)">'
            f'<div style="width:62px;display:flex">{word}</div><div style="display:flex;gap:14px;font:400 9.5px -apple-system,Helvetica,Arial;opacity:.75;{"direction:rtl" if rtl else ""}">{links}</div></div>')
tiles = ''.join(f'<div style="text-align:center"><div style="width:34px;height:34px;border-radius:8px;background:rgba(255,255,255,.18);margin:auto"></div><div style="font:500 7px Helvetica;color:#fff;margin-top:5px">{n}</div></div>' for n in ['Photos', 'Maps'])
app = f'<div style="text-align:center"><div style="width:34px;height:34px;margin:auto">{sized(mono, 34)}</div><div style="font:500 7px Helvetica;color:#fff;margin-top:5px">كود</div></div>'
tiles2 = ''.join(f'<div style="text-align:center"><div style="width:34px;height:34px;border-radius:8px;background:rgba(255,255,255,.18);margin:auto"></div><div style="font:500 7px Helvetica;color:#fff;margin-top:5px">{n}</div></div>' for n in ['Music', 'Mail', 'Notes', 'Wallet', 'Clock'])
home = (f'<div style="width:218px;height:206px;border-radius:22px;padding:20px 18px;box-sizing:border-box;background:linear-gradient(160deg,#1c1b3a,#4a2a7a 55%,#0a84ff);'
        f'display:grid;grid-template-columns:repeat(4,1fr);gap:14px 8px;align-content:start">{tiles}{app}{tiles2}</div>')
sheet = f'''<div style="width:900px;font-family:-apple-system,Helvetica,Arial">
<div style="background:#fff;color:#1d1d1f;padding:40px 44px 34px"><p style="{lbl}">Primary logo — wordmark + Arabic lockup</p><div style="width:420px">{lock}</div>
<p style="{cap}">Custom geometric monoline letters on one grid (circles + straight strokes, round caps). A plus (+) sits in the counter of the “o” — the store’s “more” identity, carried over.</p></div>
<div style="background:#000;color:#f5f5f7;padding:40px 44px 34px"><div style="width:420px">{lock}</div><p style="{cap}">On dark</p></div>
<div style="background:#f5f5f7;color:#1d1d1f;padding:40px 44px"><p style="{lbl}">Monogram “c+” — favicon &amp; app icon</p>
<div style="display:flex;gap:38px;align-items:flex-end">{''.join(f'<div style="width:{s}px;height:{s}px">{sized(mono, s)}</div>' for s in [160, 96, 48, 32, 16])}
<div style="width:120px;margin-inline-start:10px">{word}</div><div style="width:64px">{word}</div></div>
<p style="{cap}">160 · 96 · 48 · 32 · 16 px — wordmark at 120 and 64 px</p></div>
<div style="background:#fff;padding:40px 44px;display:flex;gap:40px;align-items:flex-end"><div><p style="{lbl}">In use</p>
<div style="display:grid;gap:12px">{nav('#fff', '#1d1d1f', navlinks_en)}{nav('#1d1d1f', '#f5f5f7', navlinks_ar, True)}</div><p style="{cap}">Store navigation, light &amp; dark</p></div>
<div>{home}<p style="{cap}">Home-screen app icon (PWA)</p></div></div></div>'''
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    for s in (32, 192, 512): shot(pg, sized(mono, s), f'{ROOT}/site/assets/icon-{s}.png', s, s)
    shot(pg, sized(full, 180), f'{ROOT}/site/assets/icon-180.png', 180, 180)
    shot(pg, sized(full, 1024), f'{B}code-appicon-1024.png', 1024, 1024)
    shot(pg, sized(mono, 512), f'{B}code-monogram-512.png', 512, 512)
    pg.set_viewport_size({'width': 900, 'height': 600}); pg.set_content(f'<html><body style="margin:0">{sheet}</body></html>')
    pg2 = b.new_page(viewport={'width': 900, 'height': 600}, device_scale_factor=2); pg2.set_content(f'<html><body style="margin:0">{sheet}</body></html>')
    pg2.screenshot(path=f'{ROOT}/shots/logo.png', full_page=True); b.close()
print('ok')
