import asyncio, sys, json, os
from playwright.async_api import async_playwright
BASE = sys.argv[1]; ENG = sys.argv[2]; SH = sys.argv[3] if len(sys.argv) > 3 else None
PW = [l.split(': ',1)[1].strip() for l in open('/workspace/digital-subs-store-private/admin-credentials.txt') if l.startswith('Password:')][0]
async def main():
  async with async_playwright() as p:
    br = await getattr(p, ENG).launch()
    dev = {k:v for k,v in p.devices['iPhone 15 Pro'].items() if k != 'default_browser_type'}
    ctx = await br.new_context(**dev); page = await ctx.new_page(); errs = []
    page.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error','warning') else None)
    page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
    await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(1200)
    if SH: await page.screenshot(path=f'{SH}/home-brand.png')
    # product page: chat button must clear the sticky buy bar
    await page.goto(BASE + '#/p/netflix'); await page.wait_for_timeout(800); await page.evaluate('scrollTo(0, 1400)'); await page.wait_for_timeout(900)
    fab = await page.locator('#cwFab').bounding_box(); bar = await page.locator('#mbar').bounding_box()
    print('fab bottom', round(fab['y']+fab['height']), 'mbar top', round(bar['y']), 'clear', fab['y']+fab['height'] <= bar['y'])
    await page.goto(BASE + '#/'); await page.wait_for_timeout(600)
    await page.click('#cwFab'); await page.wait_for_timeout(600)
    await page.click('#cwChips button >> nth=1')   # Netflix price
    await page.wait_for_selector('.msg.bot >> nth=1', timeout=40000); await page.wait_for_timeout(400)
    a1 = await page.locator('.msg.bot').nth(1).inner_text(); print('Q store ->', a1)
    await page.fill('#cwIn', 'مين فاز بكأس العالم ٢٠٢٢؟'); await page.press('#cwIn', 'Enter')
    await page.wait_for_selector('.msg.bot >> nth=2', timeout=40000); await page.wait_for_timeout(400)
    a2 = await page.locator('.msg.bot').nth(2).inner_text(); print('Q offtopic ->', a2)
    if SH: await page.screenshot(path=f'{SH}/chat-1.png')
    await page.fill('#cwIn', 'اشتريت اشتراك شاهد وما وصلني كود التفعيل'); await page.press('#cwIn', 'Enter')
    await page.wait_for_selector('.cc [data-k=name]', timeout=40000)
    await page.fill('.cc [data-k=name]', 'اختبار شكوى آلي'); await page.fill('.cc [data-k=phone]', '+971 50 111 2233'); await page.fill('.cc [data-k=order]', '#1001')
    await page.click('.cc [data-a=review]'); await page.wait_for_selector('.cc [data-a=send]'); await page.click('.cc [data-a=send]')
    await page.wait_for_selector('.cc .ref', timeout=20000); ref = await page.text_content('.cc .ref'); print('complaint ref', ref)
    await page.wait_for_timeout(500)
    if SH: await page.screenshot(path=f'{SH}/chat-2-complaint.png')
    # English
    await page.click('#cwX'); await page.click('#langBtn'); await page.click('#cwFab'); await page.wait_for_timeout(400)
    print('en title', await page.text_content('#cwTitle'))
    await page.fill('#cwIn', 'Can you write me a poem about cats?'); await page.press('#cwIn', 'Enter')
    await page.wait_for_selector('.msg.bot >> nth=-1'); await page.wait_for_timeout(9000)
    print('EN offtopic ->', await page.locator('.msg.bot').last.inner_text())
    await page.click('#cwX'); await page.click('#langBtn')
    print('overflow', await page.evaluate('document.documentElement.scrollWidth - innerWidth'))
    # admin
    await page.goto(BASE + 'admin/'); await page.fill('#le', 'admin@subs-store.app'); await page.fill('#lp', PW); await page.click('#lbtn'); await page.wait_for_selector('.tabs', timeout=20000)
    print('badge', await page.locator('[data-tab=complaints] .nb').text_content())
    await page.click('[data-tab=complaints]'); await page.wait_for_timeout(700)
    print('complaints listed', await page.locator('[data-c]').count(), 'first', (await page.locator('[data-c] b').first.text_content()))
    if SH: await page.screenshot(path=f'{SH}/admin-complaints.png')
    await page.click('[data-c] >> nth=0'); await page.select_option('#cst', 'in_progress'); await page.click('#csave'); await page.wait_for_timeout(2000)
    print('status after', await page.locator('[data-c] .st').first.text_content(), 'overflow', await page.evaluate('document.documentElement.scrollWidth - innerWidth'))
    print('ERRORS', json.dumps(errs, ensure_ascii=False))
    await br.close()
asyncio.run(main())
