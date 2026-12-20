from pathlib import Path
from playwright.sync_api import sync_playwright
from openpyxl import load_workbook
import shutil

with sync_playwright() as runner:
    browser = runner.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    p = browser.new_page()
    errors = []
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.set_default_timeout(2000)
    p.goto((Path(__file__).resolve().parents[1]/'maplab/index.html').as_uri())
    p.click('#demo')
    assert not errors, errors
    assert p.locator('#matches tr').count()==7
    for goal in ['web','visibility','reputation','partner','all']:
        p.select_option('#goal',goal)
        print(goal,p.inner_text('#count'))
    p.select_option('#type',index=1)
    n=p.locator('#matches tr').count()
    assert 0<n<7
    for button in ['#exportList','#save','#clean']:
        if button=='#clean':
            p.click(button)
        with p.expect_download() as dl:
            p.click('#save' if button=='#clean' else button)
        with open(dl.value.path(),'rb') as handle:
            assert len(list(load_workbook(handle).worksheets[0].values))=={'#exportList':n+1,'#save':9,'#clean':8}[button]
    p.check('#contact')
    assert p.is_disabled('#exportList')
    p.click('#clear')
    assert not errors, errors
    browser.close()
