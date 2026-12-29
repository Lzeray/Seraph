"""Optional offline checks for the built page using Python Playwright and Chromium."""
from pathlib import Path
import shutil,struct
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
issues = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader","--disable-dev-shm-usage","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=gl-egl"])
    page = browser.new_page(viewport={"width": 640, "height": 360}, accept_downloads=True)
    page.on("pageerror", lambda exc: issues.append(str(exc)))
    page.on("console", lambda m: issues.append(m.text) if m.type == 'error' else None)
    page.on("request", lambda r: issues.append(r.url) if r.url.startswith("http") else None)
    page.context.set_offline(True)
    page.set_default_timeout(90000)
    js = page.evaluate
    js("""() => {
        // Inspect the actual camera sent to WebGL without a debug API in the game.
        const gl=WebGL2RenderingContext.prototype, names=new WeakMap();
        const location=gl.getUniformLocation, matrix=gl.uniformMatrix4fv, vec4=gl.uniform4f;
        gl.getUniformLocation=function(program,name){
            const key=location.call(this,program,name);
            if(key)names.set(key,name);
            return key;
        };
        gl.uniformMatrix4fv=function(key,transpose,v){
            if(names.get(key)==='viewMatrix')window.view=Array.from(v);
            return matrix.apply(this,arguments);
        };
        gl.uniform4f=function(key,x,y,z,w){
            if(names.get(key)==='cycle')window.sky=[x,y,z,w];
            return vec4.apply(this,arguments);
        };
        window.buffers=[];
        const original=AudioContext.prototype.decodeAudioData;
        AudioContext.prototype.decodeAudioData=async function(data) {
            const b=await original.call(this,data);
            buffers.push(b.duration);return b;
        };
        window.$=id=>document.getElementById(id);
        window.gotoSecond=t=>{
           $('seek').value=t;
           $('seek').dispatchEvent(new Event('input'));
        };
    }""")
    page.set_content((root/"index.html").read_text())
    page.wait_for_function("!$('begin').disabled")
    assert js("document.body.dataset.mode==='home'")
    assert js("buffers.length===0")
    js("$('begin').click()")
    page.wait_for_function("document.body.dataset.mode==='tour'")
    js("$('pause').click()")
    assert js("$('pause').title.includes('Resume') && !$('capture').hidden")
    assert [round(t) for t in sorted(js("buffers"))] == [12, 16, 18, 80, 120]
    print("Decoded both scores, waterfalls, wind and leaves offline.", flush=True)
    for t, name in [(1,"Ascending"), (37,"Ruins"), (50,"Heaven’s Gate"),
                    (63,"The Prelude"), (82,"Ultimate Paradice"), (97,"Ascended")]:
        js(f"gotoSecond({t})")
        page.wait_for_function(f"$('name').textContent==={name!r}")
    js("gotoSecond(15)")
    page.keyboard.press('ArrowLeft')
    page.wait_for_function("$('seek').value==='14'")
    js("$('lensButton').click()")
    assert js("!$('settings').hidden")
    page.select_option("#quality", "1920")
    assert js("$('resolution').value==='1920 × 1080'")
    assert js("document.querySelector('canvas').width===1920")
    page.select_option("#quality", "0")
    assert js("$('sunbreaks').checked")
    js("$('sunbreaks').click()")
    assert js("!$('sunbreaks').checked")
    js("$('softness').value=0;$('softness').dispatchEvent(new Event('input'));$('motion').click();$('eco').click()")
    assert js("$('strength').value==='0%' && !$('motion').checked && $('eco').checked && $('quality').disabled")
    js("$('lightLevel').value=50;$('lightLevel').dispatchEvent(new Event('input'));$('focusRadius').value=75;$('focusRadius').dispatchEvent(new Event('input'))")
    assert js("$('radiusValue').value==='75%' && $('lightValue').value==='50%'")
    js("$('lensButton').click();$('sound').click()")
    assert js("$('sound').title.includes('Unmute')")
    print("All chapters, rewind, mute, softness and low power checked.", flush=True)

    def check_vista(clue):
        # A nearby meadow or floating encounter would obscure the sculpture.
        # Check both the wildlife and the hidden encounter at each handover.
        for target in ["#habitats button:first-child", clue]:
            js("$('map').click()")
            if target == clue:
                page.locator("#wonders summary").click()
            page.locator(target).click()
            assert js("parseFloat(document.querySelector('#waypoint small').textContent)>55"), target
            js("$('waypoint').click()")
        js("$('wonders').open=false")

    js("gotoSecond(0);$('skip').click()")
    page.wait_for_function("document.body.dataset.mode==='free'")
    check_vista("#clues button:first-child")
    js("$('again').click()")
    page.wait_for_function("document.body.dataset.mode==='tour'")
    js("$('pause').click()")
    js("gotoSecond(119);$('pause').click()")
    page.wait_for_function("document.body.dataset.mode==='free'")
    check_vista("#clues button:last-child")
    print("Both statue views are clear of nearby rabbit meadows and encounters.", flush=True)
    page.mouse.move(260, 182)
    page.keyboard.down('w')
    js("window.startView=view.slice()")
    page.mouse.move(390, 147, steps=4)
    page.wait_for_function("""Math.abs(view[2]-startView[2])>.03 &&
        Math.abs(view[12]-startView[12])+Math.abs(view[14]-startView[14])>.02""")
    page.keyboard.up('w')
    assert js("!document.pointerLockElement")
    print("Forward flight turns with the mouse released and unlocked.", flush=True)
    page.locator('#padMode').click()
    page.keyboard.press('w')
    assert js("$('cruise').ariaPressed==='true'")
    js("window.startView=view.slice()")
    page.mouse.move(350,180,steps=4)
    page.wait_for_function("""Math.abs(view[2]-startView[2])>.03 &&
        Math.abs(view[12]-startView[12])+Math.abs(view[14]-startView[14])>.02""")
    page.keyboard.press('w')
    assert js("$('cruise').ariaPressed==='false'")
    # When the pointer is stationary a two-finger scroll must steer the
    # camera, not just change the flight speed.
    page.mouse.click(350,180)
    assert js("$('cruise').ariaPressed==='true' && !document.pointerLockElement")
    js("window.startView=view.slice()")
    page.mouse.wheel(96,24)
    page.wait_for_function("Math.abs(view[2]-startView[2])>.03")
    page.mouse.click(350,180)
    assert js("$('cruise').ariaPressed==='false'")
    page.locator('#padMode').click()
    print("Tap W, scene taps and steering with a stationary pointer passed.", flush=True)
    for phase in ['Night','Dawn','Day','Evening','Auto']:
        page.keyboard.press('t')
        assert phase in js("$('skyButton').innerText")
    js("$('skyButton').click()")
    assert js("!$('skyPanel').hidden")
    js("document.querySelector('[data-phase=\"1\"]').click()")
    assert js("$('skyPanel').hidden && $('skyButton').textContent.includes('Dawn')")
    js("$('map').click()")
    assert js("$('destinations').children.length===8")
    assert js("$('clues').children.length===6")
    js("$('clues').firstElementChild.click()")
    assert js("!$('waypoint').hidden && $('places').hidden")
    js("$('map').click()")
    js("$('destinations').children[6].click()")
    page.wait_for_function("document.querySelector('#waypoint strong')?.textContent==='Vesper Chapel'")
    assert js("parseFloat(document.querySelector('#waypoint small').textContent)>800")
    page.keyboard.down('KeyA')
    page.wait_for_timeout(200)
    page.keyboard.up('KeyA')
    page.keyboard.press('h')
    assert js("document.body.classList.contains('hidden')")
    with page.expect_download() as photo:
        page.keyboard.press('p')
    assert photo.value.suggested_filename.endswith(".png")
    assert photo.value.path().stat().st_size>8000
    assert struct.unpack(">II",photo.value.path().read_bytes()[16:24])==(1920,1080)
    assert js("document.querySelector('canvas').width===Math.round(640*.68)")
    page.keyboard.press('h')
    js("""document.querySelector('[data-phase="0"]').click()""")
    assert 'Night' in page.locator('#again').text_content()
    page.locator('#again').click()
    page.wait_for_function("document.body.dataset.mode==='tour'")
    assert 'Night' in page.locator('#journeySky').text_content()
    js("$('pause').click();gotoSecond(41.55)")
    page.wait_for_function("window.sky?.[0]===1")
    js("$('skip').click()")
    assert js("document.body.dataset.mode==='free'")
    assert 'Night' in js("$('skyButton').textContent")
    page.keyboard.press('r')
    page.wait_for_function("document.body.dataset.mode==='tour'")
    js("$('pause').click();gotoSecond(83.15)")
    page.wait_for_function("window.sky?.[0]===1")
    js("$('skip').click()")
    page.locator("#map").click()
    page.locator("#habitats button").first.click()
    assert js("!$('waypoint').hidden && $('waypoint').innerText.includes('Rabbits')")
    page.set_viewport_size({"width":390, "height":844})
    assert page.locator("#joystick").is_visible()
    print("Automatic handover, chapel, movement, photo, replay, skip and mobile controls passed.", flush=True)
    browser.close()
    assert not issues, issues
