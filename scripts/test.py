import asyncio, sys, json, os
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
ENG = sys.argv[2] if len(sys.argv) > 2 else "webkit"
SHOTS = sys.argv[3] if len(sys.argv) > 3 else "/workspace/digital-subs-store/shots/local"
os.makedirs(SHOTS, exist_ok=True)
PW = [l.split(': ',1)[1].strip() for l in open('/workspace/digital-subs-store-private/admin-credentials.txt') if l.startswith('Password:')][0]
async def main():
  async with async_playwright() as p:
    br = await getattr(p, ENG).launch()
    dev = p.devices['iPhone 15 Pro'] if ENG == 'webkit' else {**p.devices['iPhone 15 Pro']}
    if ENG != 'webkit': dev.pop('default_browser_type', None)
    ctx = await br.new_context(**{k:v for k,v in dev.items() if k!='default_browser_type'})
    page = await ctx.new_page(); errs = []
    page.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error','warning') else None)
    page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
    await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(1500)
    print('dir', await page.evaluate('document.documentElement.dir'), 'overflow', await page.evaluate('document.documentElement.scrollWidth - innerWidth'))
    await page.screenshot(path=f'{SHOTS}/1-home.png')
    await page.evaluate('window.scrollTo(0, 900)'); await page.wait_for_timeout(1200)
    await page.screenshot(path=f'{SHOTS}/1b-home-scroll.png')
    await page.goto(BASE + '#/p/netflix'); await page.wait_for_timeout(1200)
    await page.click('.plan >> nth=1'); await page.click('#qp'); 
    print('price', await page.text_content('#priceBig'))
    await page.screenshot(path=f'{SHOTS}/2-product.png')
    await page.click('#addBtn'); await page.wait_for_timeout(800)
    print('badge', await page.text_content('#cartCount'))
    await page.goto(BASE + '#/cart'); await page.wait_for_timeout(800)
    await page.screenshot(path=f'{SHOTS}/3-cart.png')
    await page.goto(BASE + '#/checkout'); await page.wait_for_timeout(600)
    await page.fill('#fn', 'اختبار آلي'); await page.fill('#fp', '+971 50 000 0000')
    await page.click('#placeBtn'); await page.wait_for_timeout(2500)
    print('after order', page.url, await page.text_content('main h1'))
    await page.screenshot(path=f'{SHOTS}/4-order.png')
    # EN + dark
    await page.click('#langBtn'); await page.click('#themeBtn'); await page.goto(BASE + '#/c/gaming'); await page.wait_for_timeout(1000)
    print('en dir', await page.evaluate('document.documentElement.dir'), 'overflow', await page.evaluate('document.documentElement.scrollWidth - innerWidth'))
    await page.screenshot(path=f'{SHOTS}/5-en-dark.png')
    await page.click('#langBtn'); await page.click('#themeBtn')
    # admin
    await page.goto(BASE + 'admin/'); await page.wait_for_timeout(1500)
    await page.fill('#le', 'admin@subs-store.app'); await page.fill('#lp', PW); await page.click('#lbtn'); await page.wait_for_selector('.tabs', timeout=20000); await page.wait_for_timeout(800)
    await page.screenshot(path=f'{SHOTS}/6-admin-orders.png')
    print('admin orders items', await page.locator('[data-o]').count())
    await page.click('[data-tab=products]'); await page.wait_for_timeout(800)
    print('overflow products tab', await page.evaluate('document.documentElement.scrollWidth-innerWidth'))
    await page.click('[data-ed] >> nth=0'); await page.wait_for_timeout(500)
    await page.screenshot(path=f'{SHOTS}/7-admin-product.png')
    print('overflow admin', await page.evaluate('''(()=>{const w=innerWidth;return [document.documentElement.scrollWidth-w, [...document.querySelectorAll("body *")].filter(e=>{const r=e.getBoundingClientRect();return r.right>w+1||r.left<-1}).slice(0,5).map(e=>e.tagName+"."+e.className+" "+Math.round(e.getBoundingClientRect().left)+"/"+Math.round(e.getBoundingClientRect().right))]})()'''))
    print('ERRORS', json.dumps(errs, ensure_ascii=False))
    await br.close()
asyncio.run(main())
