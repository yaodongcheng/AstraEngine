"""Bake a local speech pack. Only the audio and three bytes per frame ship to the scene."""
import base64
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave
import imageio_ffmpeg
import numpy as np
from shijo_pronunciation import bake_reading

# Rhubarb shape -> jaw, rounding, lip pressure. X is rest, A is a bilabial.
SHAPES = dict(X=(0,0,0), A=(0,0,.75), B=(.32,0,.06), C=(.62,.04,0),
              D=(.91,0,0), E=(.54,.49,0), F=(.36,.91,0),
              G=(.21,.08,.24), H=(.48,0,0))

def bake(exe, source, out, lang, reading):
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    with tempfile.TemporaryDirectory(prefix='astra-mouth-') as directory:
        wav = Path(directory)/'line.wav'
        subprocess.run([ff,'-v','error','-i',str(source),'-ar','16000','-ac','1',str(wav)],check=True)
        with wave.open(str(wav)) as w:
            signal = np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
        if reading is None:
            result=wav.with_suffix('.json')
            subprocess.run([exe,'-q','-r','phonetic','-f','json','-o',str(result),str(wav)],check=True)
            cues = json.loads(result.read_bytes())['mouthCues']
    if reading is not None:
        track=bake_reading(lang,reading,signal)
        print(out.stem,lang,'timed syllables' if lang=='zh' else 'timed morae')
    else:
        track=generic_track(out.stem,signal,cues)
    subprocess.run([ff,'-v','error','-n','-i',str(source),'-ac','1','-ar','24000',
                    '-c:a','libmp3lame','-b:a','80k',str(out)],check=True)
    return track

def generic_track(name,signal,cues):
    # 40 ms windows, centred at the sampling instant. Keep the acoustic
    # evidence as well as the phonetic class for sustained vowels.
    n = (len(signal)+639)//640
    windows = np.pad(signal,(320,n*640-len(signal)+320)).reshape(n+1,640)
    rms = np.sqrt(np.mean(windows**2,axis=1))
    volume = np.clip((rms-.002)/max(.01,np.percentile(rms,90)),0,1)**.42
    values = np.zeros((n+1,3))
    pos = 0
    for j,v in enumerate(volume):
        while pos+1<len(cues) and cues[pos]['end']<=j/25:
            pos+=1
        shape = cues[pos]['value']
        jaw,rounding,seal = SHAPES[shape]
        if v>0:
            values[j]=[jaw*(.44+.56*v),rounding*(.6+.4*v),seal]
        elif shape=='A':
            values[j,2]=seal
    # Soften attacks by one frame without erasing consonant closures.
    soft=values.copy()
    soft[1:-1]=.18*values[:-2]+.58*values[1:-1]+.24*values[2:]
    soft[values[:,2]>.5]=values[values[:,2]>.5]
    soft[[0,-1]]=0
    print(name,len(cues),n+1,'frames',sorted(set(c['value'] for c in cues)))
    return base64.b64encode(np.rint(255*soft).astype('uint8').tobytes()).decode('ascii')

if __name__=='__main__':
    exe,folder,target,*alignment = sys.argv[1:]
    readings=json.loads(Path(alignment[0]).read_bytes()) if alignment else None
    if readings is not None:
        for key,digest in readings['sha256'].items():
            if hashlib.sha256((Path(folder)/(key+'.wav')).read_bytes()).hexdigest()!=digest:
                raise ValueError('Re-align the changed recording: '+key)
    dest=Path(target)
    dest.mkdir()
    bank={}
    for lang in ('zh','ja'):
        for mood in ('warm','care','angry'):
            key=lang+'-'+mood
            bank[key]=bake(exe,Path(folder)/(key+'.wav'),dest/(key+'.mp3'),lang,
                           readings[key] if readings is not None else None)
    (dest/'tracks.json').write_text(json.dumps(bank,separators=(',',':')),encoding='utf8')
