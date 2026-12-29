"""Encode 24 fps WebGL captures with chapter markers and a compact offline player."""
from pathlib import Path
import base64, json, subprocess, sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_STORED

root = Path(__file__).resolve().parents[1]
# The camera and the MP4 use the same timeline.
CHAPTERS = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
 import { filmTime } from './src/weather.js';
 import { chapters } from './src/chapters.js';
 console.log(JSON.stringify(chapters.map(([label,t])=>[filmTime(t),label])))
"""], cwd=root))

def run(*args, capture=False):
    return subprocess.run(['ffmpeg', '-hide_banner', '-y', '-loglevel', 'error', '-xerror', *args],
                          stdout=subprocess.PIPE if capture else None, check=True).stdout

def metadata(path):
    markers = [';FFMETADATA1', 'title=Seraph · Bloom']
    for i, (start, name) in enumerate(CHAPTERS):
        end = CHAPTERS[i+1][0] if i+1<len(CHAPTERS) else 120
        markers.extend(['[CHAPTER]', 'TIMEBASE=1/1000', 'START='+str(round(start*1000)),
                        'END='+str(round(end*1000)), 'title='+name])
    path.write_text('\n'.join(markers)+'\n', encoding='utf8')

def player(movie, poster, output):
    b64=lambda data:base64.b64encode(data).decode()
    page=(root/'tools/player.html').read_text(encoding='utf8')
    page=page.replace('CHAPTERS',json.dumps(CHAPTERS)).replace('POSTER',b64(poster)).replace('MOVIE',b64(movie.read_bytes()))
    (output/'Seraph-Bloom-player.html').write_text(page,encoding='utf8')
    with ZipFile(output/'Seraph-Bloom-light.zip','w',ZIP_STORED) as f:
        f.write(movie,movie.name)

def encode(frames, output, audio):
    output.mkdir(parents=True,exist_ok=True)
    master=output/'Seraph-Bloom.mp4'
    light=output/'Seraph-Bloom-light.mp4'
    common=['-threads','3','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p',
            '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
            '-c:a','aac','-ac','2','-movflags','+faststart']
    with TemporaryDirectory() as tmp:
        info=Path(tmp)/'chapters.ini'
        metadata(info)
        print('Encoding the film at the original capture resolution',flush=True)
        run('-threads','2','-framerate','24','-i',frames/'%04d.jpg','-i',audio,'-i',info,
            '-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2',
            '-vf','fade=out:st=118.55:d=1.44:color=0xfff9ed,scale=out_color_matrix=bt709,format=yuv420p',
            *common,'-crf','16.8','-g','72','-ar','48000','-b:a','256k','-t','120',master)
        print('Encoding 360p',flush=True)
        run('-threads','2','-i',master,'-i',audio,'-i',info,'-map','0:v:0','-map','1:a',
            '-map_metadata','2','-map_chapters','2','-vf','scale=640:360:flags=lanczos,setsar=1,format=yuv420p',
            *common,'-profile:v','main','-level','3.0','-g','48','-b:v','478k','-maxrate','750k',
            '-bufsize','1400k','-ar','44100','-b:a','112k','-t','120',light)
    poster=run('-i',frames/'0218.jpg','-vf','scale=960:540','-q:v','3','-frames:v','1','-c:v','mjpeg','-f','image2pipe','-',capture=True)
    player(light,poster,output)
    print('Saved both films and offline player',flush=True)

if __name__=='__main__':
    folder=Path(sys.argv[1])
    if not all((folder/f'{i:04d}.jpg').is_file() for i in range(2880)):
        sys.exit('Expected 2,880 frames, 0000.jpg through 2879.jpg.')
    encode(folder,Path(sys.argv[2]),Path(sys.argv[3]) if len(sys.argv)>3 else root/'assets/rise.mp3')
