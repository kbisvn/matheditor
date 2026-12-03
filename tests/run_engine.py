import sys, json
from playwright.sync_api import sync_playwright
script = open(sys.argv[1]).read()
out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_page()
    logs=[]
    pg.on('console', lambda m: logs.append(m.type+': '+m.text))
    pg.on('pageerror', lambda e: logs.append('PAGEERROR: '+str(e)))
    pg.goto('file:///home/claude/KBIS-Math-Editor/tests/engine-test.html')
    pg.evaluate('window.ready')
    res = pg.evaluate(script)
    pg.locator('#c').screenshot(path=out)
    if len(sys.argv)>3: open(sys.argv[3],'w').write(json.dumps(res, ensure_ascii=False, indent=1))
    print('RESULT', json.dumps(res, ensure_ascii=False)[:1500])
    for l in logs: print(l)
    b.close()
