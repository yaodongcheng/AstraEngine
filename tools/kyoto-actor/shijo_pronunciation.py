"""Bake timed Pinyin syllables or Japanese morae into the existing three channels.

Each phrase gives its end in centiseconds and alternating onset/readings.
The times are annotation data for the recording. No actor-specific keys here.
"""
import base64
import re
import numpy as np

# Artist targets for this rig: jaw, rounding, pressure. Share lip mechanics,
# but do not treat a Japanese u as the rounded vowel of Mandarin bu.
REST=(0.,0.,0.)
CLOSE=(0.,0.,.82)
ZH=dict(a=(.86,0,0),e=(.56,.04,0),i=(.31,0,0),o=(.57,.66,0),
        u=(.37,.94,0),v=(.29,.78,0),z=(.27,.09,.06))
JA=dict(a=(.79,0,0),e=(.53,0,0),i=(.29,0,0),o=(.56,.68,0),u=(.32,.16,.06))
GLIDES={'ai':'ai','ei':'ei','ao':'au','ou':'ou','iu':'iu','ui':'ui',
        'ie':'ie','ia':'ia','ua':'ua','uo':'uo','uai':'uai','iao':'iau',
        've':'ve','ue':'ve','io':'io'}

def pinyin(text):
    # Unaccented pinyin; v denotes ü. Finals describe the visible vowel path.
    initial,final=re.fullmatch(r'(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]?)([a-z]+)',text).groups()
    if initial=='w' and final!='u':final='u'+final
    if initial=='y' and final.startswith('u'):final='v'+final[1:]
    if initial in ('j','q','x') and final.startswith('u'):final='v'+final[1:]
    if final=='ian':final='ien'
    if final=='i' and initial in ('z','c','s','zh','ch','sh','r'):final='z'
    nasal=final.endswith(('n','ng'))
    final=re.sub(r'(ng|n|r)$','',final)
    if nasal and final=='o':final='u'
    path=GLIDES.get(final,final)
    if not path or any(v not in ZH for v in path):raise ValueError(text)
    return initial,[ZH[v] for v in path],nasal

def articulation(lang,unit,following,previous):
    if lang=='zh':
        onset,targets,nasal=pinyin(unit)
    elif lang=='ja':
        # A held vowel continues across a mora boundary. A stop closure
        # depends on *where* the next consonant is made.
        if unit==':':return '',[previous],False
        if unit in ('N','Q'):
            if following.startswith(('m','p','b')):return 'm',[CLOSE],False
            return '',[(.19,.04,.06) if unit=='N' else (.13,.02,.09)],False
        onset,targets,nasal=unit[:-1],[JA[unit[-1]]],False
    else:raise ValueError(lang)
    return onset,targets,nasal

def bake_reading(lang,phrases,audio):
    # Dense intermediate sampling is offline only. Smooth through changes
    # in articulation, never smooth away a full lip seal.
    n=(len(audio)+639)//640
    times=np.arange(n+1)/25
    frames=np.zeros((n+1,3))
    energy=np.sqrt(np.mean(np.pad(audio,(320,n*640-len(audio)+320)).reshape(-1,640)**2,axis=1))
    ref=max(.001,np.percentile(energy,88))
    previous_end=0
    closed=np.zeros(n+1,dtype=bool)
    releases=[]
    for end,data in phrases:
        fields=data.split()
        if len(fields)%2 or not fields:raise ValueError(data)
        starts=[int(x)*.01 for x in fields[::2]]+[end*.01]
        units=fields[1::2]+['']
        if not previous_end<=starts[0]<starts[-1]<=times[-1]+.001:raise ValueError(data)
        previous_end=starts[-1]
        points=[(starts[0]-.045,REST)]
        seals=[]
        prev=REST
        for i,unit in enumerate(units[:-1]):
            s,e=starts[i:i+2]
            d=e-s
            if d<.019:raise ValueError(data)
            initial,targets,nasal=articulation(lang,unit,units[i+1],prev)
            # Begin closing before the voiced nucleus. Labiodental f leaves
            # a narrow slit. A tongue consonant does not require lip contact.
            if initial in ('b','p','m'):
                opening=s+min(.061,.39*d)
                seals.append((s-.012,opening))
                points.extend([(s-.012,CLOSE),(opening,CLOSE)])
                # At 25 Hz two nearby seals can swallow the vowel between
                # them. Protect its nucleus, leaving the contacts intact.
                if units[i+1].startswith(('b','p','m')):
                    releases.append((opening,e-.012,targets[0]))
                attack=.71
            elif initial=='f':
                points.extend([(s,(.12,.12,.37)),(s+min(.069,.3*d),(.16,.16,.32))])
                attack=.60
            elif initial and initial not in ('w','y'):
                hiss=initial in ('s','z','c','ch','zh','sh','x','q','j','shi')
                points.append((s+min(.023,.12*d),(.21 if hiss else .29,targets[0][1]*.39,.04)))
                attack=.56 if hiss else .43
            else:
                attack=.26
            if len(targets)==1:
                points.extend([(s+d*attack,targets[0]),(s+d*.79,targets[0])])
            else:
                for k,target in enumerate(targets):
                    points.append((s+d*(attack*.74+(.85-attack*.74)*k/(len(targets)-1)),target))
            prev=targets[-1]
            if nasal:points.append((s+.91*d,(.29,prev[1]*.43,.03)))
        points.append((starts[-1]+.025,REST))
        points.sort(key=lambda p:p[0])
        x,y=zip(*points)
        # Average the surrounding 30 ms to temper narrow vowel transitions.
        active=(times>=x[0])&(times<=x[-1])
        t=times[active]
        for k,col in enumerate(zip(*y)):
            frames[active,k]=sum(w*np.interp(t+offset,x,col) for w,offset in
                                 ((.22,-.015),(.56,0),(.22,.015)))
        frames[active,0]*=.64+.36*np.clip(energy[active]/ref,0,1)**.48
        for a,b in seals:
            closed[(times>=a)&(times<=b)]=True
            closed[round((a+b)*12.5)]=True
    frames[closed]=CLOSE
    # Anticipate short closures rather than snapping shut on a single
    # sample. Do not leak a neighbouring syllable into a silent interval.
    rest=np.all(frames==0,axis=1)
    frames[1:-1]=.17*frames[:-2]+.61*frames[1:-1]+.22*frames[2:]
    frames[rest]=REST
    for start,end,target in releases:
        span=(times>start)&(times<end)&~closed
        frames[span,0]=np.maximum(frames[span,0],min(.35,target[0]+.04))
        frames[span,2]=np.minimum(frames[span,2],.04)
    frames[closed]=CLOSE
    for seq in (frames,frames[::-1]):
        for a,b in zip(seq,seq[1:]):
            b[0]=min(b[0],a[0]+.35)
            b[1]=min(b[1],a[1]+.46)
    frames[[0,-1]]=REST
    return base64.b64encode(np.rint(frames*255).astype('uint8').tobytes()).decode('ascii')
