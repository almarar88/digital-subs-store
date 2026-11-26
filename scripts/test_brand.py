"""Live brand check: home screenshot, title, nav wordmark, footer lockup, manifest, favicon, chat header; collects console errors."""
import asyncio, sys
from playwright.async_api import async_playwright
BASE, ENG = sys.argv[1], sys.argv[2]; SHOT = sys.argv[3] if len(sys.argv) > 3 else None
async def main():
  async with async_playwright() as p:
    br = await getattr(p, ENG).launch(); dev = {k: v for k, v in p.devices['iPhone 15 Pro'].items() if k != 'default_browser_type'}
    ctx = await br.new_context(**dev); page = await ctx.new_page(); errs = []
    page.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
    await page.goto(BASE, wait_until='networkidle'); await page.wait_for_timeout(1800)
    print('title', await page.title())
    print('nav wordmark', await page.get_attribute('#brand svg.wm', 'aria-label'))
    print('footer lockup', await page.get_attribute('.foot-logo svg', 'aria-label'))
    print('overflow', await page.evaluate('document.documentElement.scrollWidth - innerWidth'))
    print('manifest', await page.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(j=>j.name+' / '+j.short_name)"))
    print('favicon', await page.evaluate("[...document.querySelectorAll('link[rel*=icon]')].map(l=>l.getAttribute('href')).join(' ')"))
    if SHOT: await page.screenshot(path=SHOT)
    await page.click('#cwFab'); await page.wait_for_timeout(700)
    print('chat title', await page.text_content('#cwTitle'), '| hello:', (await page.text_content('#cwB .msg.bot'))[:40])
    old = await page.evaluate("document.body.innerText.match(/tazeed|تزيد/i)")
    print('old name visible', old)
    print('ERRORS', errs); await br.close()
asyncio.run(main())
