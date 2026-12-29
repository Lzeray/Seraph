"""Look for rendering discontinuities, frozen frames and missing chapter markers."""
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
from export import CHAPTERS

def inspect(path):
    info=json.loads(subprocess.check_output([
        'ffprobe','-v','error','-show_format','-show_streams','-show_chapters','-of','json',path]))
    video,audio=info['streams'][:2]
    assert video['codec_name']=='h264' and video['r_frame_rate']=='24/1'
    assert audio['codec_name']=='aac' and audio['channels']==2
    assert abs(float(info['format']['duration'])-120)<.04
    assert len(info['chapters'])==len(CHAPTERS)
    for marker,(t,name) in zip(info['chapters'],CHAPTERS):
        assert abs(float(marker['start_time'])-t)<.001 and marker['tags']['title']==name
    with path.open('rb') as stream:
        head=stream.read(120000)
        assert 0<head.find(b'moov')<head.find(b'mdat')
    data=subprocess.check_output(['ffmpeg','-v','error','-xerror','-threads','3',
        '-i',path,'-an','-vf','scale=160:90','-pix_fmt','gray','-f','rawvideo','-'])
    frames=np.frombuffer(data,np.uint8).reshape((-1,90,160))
    assert len(frames)==2880
    values=frames.mean(axis=(1,2))
    changes=np.abs(np.diff(frames.astype(np.int16),axis=0)).mean(axis=(1,2))
    peak=np.argmax(changes)
    print(path, 'peak frame change',round(float(changes[peak]),2),'at',round(peak/24,3),'s',flush=True)
    # This route has no cuts. A passing cloud used to disappear at 80.875 s.
    # Inspect any transition that changes over 10% of the luminance range.
    assert changes[peak]<25.5, 'Check frames around '+str(peak)
    held=np.flatnonzero(changes==0)
    assert np.all((values[held]>253)|(held>119.5*24))
    for t in (41.55,83.15):
        assert values[round(t*24)]>253
    print(len(frames),'frames and',len(CHAPTERS),'chapters verified',flush=True)

if __name__=='__main__':
    for movie in sys.argv[1:]:
        inspect(Path(movie))
