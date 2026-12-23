"""Run python tests/smoke.py [chromium|webkit] with the matching Playwright browser."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from fixtures import URL, fixtures

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'test-results'
OUT.mkdir(exist_ok=True)
ENGINE = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
results = []


def run(browser, width, height, reduce=False, deny=False):
    page = browser.new_page(viewport={'width': width, 'height': height},
                            reduced_motion='reduce' if reduce else 'no-preference',
                            is_mobile=width < 600, has_touch=width < 600)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    fixtures(page, ROOT, requests)
    if deny:
        page.add_init_script("""HTMLMediaElement.prototype.play = function(){
            return Promise.reject(new DOMException('Test policy','NotAllowedError'));
        };""")
    page.set_default_timeout(25000)
    page.goto(URL, wait_until='domcontentloaded')
    page.wait_for_function('window.wyldcutMotion !== undefined')
    page.wait_for_timeout(800)
    prefix = f'{ENGINE}-{width}x{height}' + ('-reduced' if reduce else '-denied' if deny else '')
    report = {'case': prefix, 'version': browser.version}
    print(prefix, errors[:1])
    assert page.evaluate('scrollY === 0 && document.body.scrollWidth <= innerWidth+3')
    assert not any('three.module' in path or 'showreel-optimized' in path for path, _ in requests)
    assert not errors, errors[:2]

    def seek(name, progress):
        page.evaluate("""([name,p])=>{
          const s=document.querySelector('[data-scene="'+name+'"]');
          scrollTo(0,scrollY+s.getBoundingClientRect().top+(s.offsetHeight-s.querySelector('.pin').offsetHeight)*p);
        }""", [name, progress])
        page.wait_for_function('([n,p])=>Math.abs(window.wyldcutMotion.frames[n]-p)<.009',
                               arg=[name,progress],timeout=30000)
        page.wait_for_timeout(180)
        actual = page.evaluate('name=>window.wyldcutMotion.frames[name]', name)
        assert abs(actual-progress) < .06, (name, progress, actual, errors[:1])

    def snap(label):
        page.screenshot(timeout=30000, path=str(OUT/f'{prefix}-{label}.jpg'), quality=84)

    def playback(target):
        data = page.evaluate("""()=>Array.from(document.querySelectorAll('video'))
            .filter(v=>!v.paused).map(v=>[v.id,v.currentTime])""")
        if deny or reduce:
            assert not data
            return
        print(target, data)
        if not page.evaluate("""document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"')"""):
            report['media'] = 'codec unavailable'
            return
        assert len(data) == 1 and data[0][0] == target, (target, data, errors[:2])
        page.wait_for_timeout(250)
        page.wait_for_function('([id,t])=>document.getElementById(id).currentTime!==t', arg=data[0])
        report['media'] = 'advanced'

    snap('title')
    if reduce:
        assert page.locator('html.no-motion').count() == 1
        assert page.locator('.hero-copy').evaluate('e=>getComputedStyle(e).opacity') == '1'
        assert not any(path.endswith('.mp4') for path, _ in requests)
        playback(None)
    else:
        assert not any('showreel-poster' in path for path, _ in requests)
        assert page.locator('.reel-images img[src]').count() == 0
        assert page.evaluate('document.documentElement.dataset.motionEngine') == 'gsap-scrolltrigger'
        # Release the fresh-visit guard as a real visitor would.
        page.keyboard.press('Shift')
        playback('hero-video')
        assert page.locator('.mark-fill video').count() == 1
        if report.get('media') == 'advanced':
            assert abs(page.locator('#hero-video').evaluate('v=>v.duration')-26.72)<.1
        seek('opening', .29)
        playback('hero-video')
        assert page.locator('.mark-fill video').count() == 1
        seek('opening', .31)
        playback('hero-video')
        assert page.locator('.hero-film video').count() == 1
        snap('crossfade')
        seek('opening', .91)
        assert float(page.locator('.hero-copy').evaluate('e=>getComputedStyle(e).opacity')) > .8
        snap('hero')
        seek('opening', .05)
        playback('hero-video')
        assert page.locator('.mark-fill video').count() == 1
        seek('reel', .05)
        assert page.locator('#reel-preview').evaluate('v=>v.poster.endsWith("showreel-poster.webp")')
        playback('reel-preview')
        snap('narrow')
        screen = page.locator('.reel-screen')
        # The screen stays full size; only its visible clip changes.
        assert 'inset(0%' not in screen.evaluate('e=>getComputedStyle(e).clipPath')
        seek('reel', .82)
        assert 'inset(0%' in screen.evaluate('e=>getComputedStyle(e).clipPath')
        snap('expanded')
        if not deny:
            seek('work', 0)
            page.wait_for_function("Array.from(document.querySelectorAll('video')).every(v=>v.paused)", timeout=3000)
            left = page.locator('.work-track').bounding_box()['x']
            page.locator('#next-work').click()
            page.wait_for_function("document.getElementById('work-count').textContent.startsWith('02')")
            page.wait_for_timeout(600)
            assert '02' in page.locator('#work-count').inner_text()
            page.locator('.work-card.current button').click()
            assert page.locator('#project-dialog[open]').count() == 1
            page.locator('#project-dialog .dialog-close').click()
            seek('work', .85)
            assert page.locator('.work-track').bounding_box()['x'] < left-100
            seek('services', .54)
            assert page.locator('.service-tabs button[aria-pressed=true]').count() == 1
            assert '02' in page.locator('#service-count').inner_text()
            seek('optics', .51)
            page.wait_for_function('!!document.documentElement.dataset.renderer')
            report['renderer'] = page.evaluate('document.documentElement.dataset.renderer')
            if report['renderer'] == 'three-webgl':
                page.wait_for_selector('#optics-world canvas')
            snap('optics')
            seek('process', .9)
            assert float(page.locator('.process-steps article').last.evaluate('e=>getComputedStyle(e).opacity')) > .6
            seek('finale', .8)
            if report['renderer'] == 'three-webgl':
                page.wait_for_selector('#footer-world canvas')
            snap('finale')
            seek('opening', .1)
            playback('hero-video')
            assert page.locator('.mark-fill video').count() == 1
            page.set_viewport_size({'width': width-20, 'height': height-40})
            page.wait_for_timeout(500)
            seek('work', .75)
            assert page.locator('.work-track').bounding_box()['x'] < left-100
    assert not any('hero-optimized.mp4' in path for path, _ in requests), 'unexpected container fallback'
    assert not any('fallback.webp' in path for path, _ in requests)
    assert not errors, errors[:3]
    report['status'] = 'passed'
    results.append(report)
    page.close()


with sync_playwright() as p:
    options = {}
    if ENGINE == 'chromium':
        options['args'] = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        if os.getenv('CHROME_BIN'):
            options['executable_path'] = os.environ['CHROME_BIN']
    browser = getattr(p, ENGINE).launch(**options)
    try:
        run(browser, 1440, 900)
        run(browser, 390, 844)
        run(browser, 390, 844, reduce=True)
        run(browser, 390, 844, deny=True)
    finally:
        browser.close()
        (OUT/f'{ENGINE}.json').write_text(json.dumps(results, indent=2))
        print(json.dumps(results, indent=2))
