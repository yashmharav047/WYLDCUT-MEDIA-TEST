"""Measure two opening round trips in fresh Chrome contexts, alternating build order."""
import json
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from fixtures import fixtures, URL

TEST = Path(__file__).resolve().parents[1]
BASE = Path(sys.argv[1]).resolve()
assert BASE != TEST and (BASE / 'index.html').exists(), 'Supply the reference checkout'
SCROLL = """async()=>{
    const d=document.querySelector('#home').offsetHeight-innerHeight;
    const frames=[];
    let active=0,prev=performance.now();
    window.long=[];
    for(let n=0;n<2;n++){
        for(let k=0;k<=60;k++){
            const now=await new Promise(requestAnimationFrame);
            frames.push(now-prev);prev=now;
            scrollTo(0,d*(1-Math.cos(k*Math.PI/30))*.46);
            active=Math.max(active,Array.from(document.querySelectorAll('video')).filter(v=>!v.paused).length);
        }
    }
    frames.sort((a,b)=>a-b);
    return {p50:frames[61],p95:frames[115],max:frames[121],
            over50:frames.filter(v=>v>50).length,peakPlaying:active,longTasks:long.length};
}"""


def measure(browser, base):
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    fixtures(page, base, [])
    session = page.context.new_cdp_session(page)
    session.send('Performance.enable')
    page.add_init_script("""window.long=[];
        new PerformanceObserver(list=>long.push(...list.getEntries().map(t=>t.duration)))
        .observe({type:'longtask',buffered:true});""")
    page.goto(URL, wait_until='domcontentloaded')
    page.keyboard.press('Shift')
    page.wait_for_timeout(1300)

    def read():
        return {item['name']: item['value'] for item in session.send('Performance.getMetrics')['metrics']}

    start = read()
    timing = page.evaluate(SCROLL)
    stats = read()
    keys = ['LayoutCount', 'RecalcStyleCount', 'LayoutDuration', 'ScriptDuration']
    print(json.dumps({'source': base.name, 'version': browser.version, 'timings': timing,
                      'delta': {k: stats[k]-start[k] for k in keys},
                      'endJSHeap': stats['JSHeapUsedSize'], 'errors': errors[:2]}), flush=True)
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
    for base in [BASE, TEST, TEST, BASE, BASE, TEST]:
        measure(browser, base)
    browser.close()
