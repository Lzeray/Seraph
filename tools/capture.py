"""Frame-step the built tour without depending on real-time GPU throughput."""
from pathlib import Path
import argparse, base64, shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
def capture(folder, count=2880, height=1080):
    width=height*16//9
    folder.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),args=[
            '--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist',
            '--use-gl=angle','--use-angle=gl-egl'])
        p=browser.new_page(viewport=dict(width=width,height=height),reduced_motion="no-preference")
        failures=[]
        p.on('pageerror',lambda e: failures.append(str(e)))
        p.on('console',lambda msg: failures.append(msg.text) if msg.type=='error' else None)
        p.context.set_offline(True)
        p.set_default_timeout(120000)
        p.evaluate("window.requestAnimationFrame = fn => {window.tick = fn}")
        p.set_content((root/'index.html').read_text(encoding="utf-8"))
        p.evaluate("""width=>{
            const quality=document.getElementById('quality');
            quality.value=width;
            quality.dispatchEvent(new Event('change'));
            document.getElementById('begin').click();
        }""",width)
        p.wait_for_function('document.body.dataset.mode==="tour"',polling=80)
        p.evaluate("""() => {
           const slider=document.getElementById('seek');
           slider.step='any';
           slider.dispatchEvent(new PointerEvent('pointerdown'));
           window.capture=second=>{
              slider.value=second;
              slider.dispatchEvent(new Event('input'));
              tick(performance.now()+1000);
              const canvas=document.querySelector('canvas');
              if(canvas.width!==innerWidth||canvas.height!==innerHeight)
                 throw new Error('Renderer cannot sustain the requested capture size.');
              return canvas.toDataURL('image/jpeg',.98).split(',')[1]
           };
        }""")
        for i in range(count):
            frame=folder/f'{i:04d}.jpg'
            result=base64.b64decode(p.evaluate('second=>capture(second)',i/24))
            if failures or not result.endswith(b'\xff\xd9'):
                raise RuntimeError(f'Frame {i}: {failures}')
            frame.write_bytes(result)
            if i%120==0:
                print(f'{i//24} seconds rendered',flush=True)
        browser.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('count',type=int,nargs='?',default=2880)
    parser.add_argument('--height',type=int,choices=[720,1080],default=1080)
    args=parser.parse_args()
    capture(args.folder,args.count,args.height)
