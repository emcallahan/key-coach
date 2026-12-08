import asyncio, sys
from playwright.async_api import async_playwright
URL = 'file://' + __import__('os').path.abspath('index.html') + ''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=[
            '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
            '--use-file-for-fake-audio-capture=' + __import__('os').path.abspath('test/mic_mary.wav') + '%noloop',
            '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=False)
        await ctx.add_init_script("localStorage.setItem('kc.introDone','true')")
        await ctx.grant_permissions(['microphone'])
        pg = await ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/01_start.png')
        # wrong then right tap
        await pg.click('.k[data-m="65"]'); await pg.wait_for_timeout(150)
        print('fb after wrong:', await pg.inner_text('#fb'))
        await pg.screenshot(path='shots/02_wrong.png')
        await pg.click('.k[data-m="64"]'); await pg.wait_for_timeout(150)
        print('fb after right:', await pg.inner_text('#fb'))
        # live mic run
        await pg.evaluate("document.getElementById('restartBtn').click()")
        await pg.click('#micBtn')
        for i in range(30):
            await pg.wait_for_timeout(1000)
            st = await pg.evaluate("[document.querySelectorAll('#strip .chip.ok,#strip .chip.slip').length, document.getElementById('heard').textContent, document.getElementById('donePanel').hidden]")
            if i % 4 == 0 or not st[2]: print('t', i, st)
            if not st[2]: break
        await pg.screenshot(path='shots/03_after_mic.png', full_page=True)
        print('done detail:', await pg.inner_text('#dDetail'))
        await pg.click('#micBtn')
        # free play
        await pg.click('#tab-free'); await pg.wait_for_timeout(200)
        for m in [60, 64, 67, 72]:
            await pg.click(f'.k[data-m="{m}"]'); await pg.wait_for_timeout(120)
        await pg.screenshot(path='shots/04_free.png')
        # check recording
        await pg.click('#tab-practice'); await pg.wait_for_timeout(100)
        await pg.click('#tab-check'); await pg.wait_for_timeout(200)
        await pg.set_input_files('#recFile', 'test/rec_mary_mistakes.wav')
        await pg.wait_for_selector('#ckRes .score, #ckRes .err', timeout=20000)
        print('check:', (await pg.inner_text('#ckRes'))[:300].replace('\n', ' | '))
        await pg.screenshot(path='shots/05_check.png', full_page=True)
        # library
        await pg.click('#tab-practice')
        await pg.click('#songBtn'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/06_lib.png')
        await pg.click('#addSongBtn'); await pg.wait_for_timeout(150)
        await pg.set_input_files('#midiFile', 'test/ode.mid'); await pg.wait_for_timeout(300)
        await pg.click('#midiTracks button[data-tr="0"]'); await pg.wait_for_timeout(100)
        await pg.screenshot(path='shots/07_editor.png')
        await pg.click('#edSave'); await pg.wait_for_timeout(300)
        print('after save title:', await pg.inner_text('#songTitle'), await pg.inner_text('#songMeta'))
        # bad notes message
        await pg.click('#songBtn'); await pg.click('#addSongBtn')
        await pg.fill('#edNotes', 'C4 D4 X9 E4'); await pg.click('#edSave')
        print('edMsg:', await pg.inner_text('#edMsg'))
        await pg.click('#edClose')
        # stretch songs + dark theme
        await pg.click('#songBtn'); await pg.click('.songrow[data-id="elise"]'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.documentElement.dataset.theme='dark'")
        await pg.screenshot(path='shots/08_elise_dark.png')
        await pg.click('#songBtn'); await pg.click('.songrow[data-id="bday"]'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.documentElement.dataset.theme='light'")
        await pg.screenshot(path='shots/09_bday.png')
        # desktop width
        await pg.set_viewport_size({'width': 1280, 'height': 860}); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/10_desktop.png')
        await pg.set_viewport_size({'width': 360, 'height': 740}); await pg.wait_for_timeout(300)
        sw = await pg.evaluate("[document.documentElement.scrollWidth, innerWidth]")
        print('360 overflow check', sw)
        await pg.screenshot(path='shots/11_360.png')
        print('ERRORS:', errs)
        await b.close()
asyncio.run(main())
