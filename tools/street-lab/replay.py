"""Sequential replay in a fresh external folder. Never overwrite a study or its captures."""
import argparse
from pathlib import Path
import subprocess,sys

here=Path(__file__).resolve().parent
pc=here.parents[1]/'ResourceLibrary/architecture/jp-sengoku/studies/pc-town'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('playwright',type=Path,help='path to node_modules/playwright')
parser.add_argument('output',type=Path)
parser.add_argument('--page',type=Path,default=pc/'daylight/r4/Town.html')
parser.add_argument('--field',type=Path,help='compare R4 (--page) to an R5 Town.html')
parser.add_argument('--shared-light',type=Path,help='compare the local R5 to an R6 Town.html')
parser.add_argument('--merchants',type=Path,help='compare R6 and an expanded R7d Town.html')
parser.add_argument('--district',type=Path,help='compare R7d and the R8 street candidate')
parser.add_argument('--machiya',type=Path,help='compare R8 and the R9 upper storey candidate')
parser.add_argument('--soil',type=Path,help='compare R9 to R10 with ground close-ups and motion')
parser.add_argument('--imprint',type=Path,help='compare R10 to R11c with footfalls and water')
args=parser.parse_args()
if sum(bool(v) for v in (args.shared_light,args.field,args.merchants,args.district,args.machiya,args.soil,args.imprint))>1: parser.error('choose one comparison')
root=args.output.resolve()
if root.is_relative_to(here.parents[1]):
    parser.error('keep captures outside the repository')
root.mkdir()
base=pc/'playable/Town.html'
trial=args.page.resolve()
cases=[('base',base,''),('r4',trial,''),('resident',trial,'&full'),('fine',trial,'&full&maxdetail')]
if args.field:
    field=args.field.resolve()
    cases=[('r4',trial,''),('r5',field,''),('full5',field,'&full')]
if args.shared_light:
    cases=[('r5',pc/'daylight/r5/Town.html',''),('r6',args.shared_light.resolve(),'')]
    modes=('perf','cross','route','run','still','motion','bay')
else:
    modes=('perf','still','motion','route','run','eye','bay')
if args.merchants:
    market=args.merchants.resolve()
    cases=[('r6',pc/'daylight/r6/Town.html',''),('r7d',market,''),('full7d',market,'&full')]
    modes=('perf','trade','still','motion','route','run','cross','bay')
if args.district:
    market=args.district.resolve()
    cases=[('r7d',pc/'daylight/r7d/Town.html',''),('r8',market,''),('full8',market,'&full')]
    modes=('perf','trade','still','motion','route','run','cross','bay','survey')
if args.machiya:
    market=args.machiya.resolve()
    cases=[('r8',pc/'daylight/r8/Town.html',''),('r9',market,''),('full9',market,'&full')]
    modes=('perf','trade','still','motion','route','run','cross','bay','survey','loft','facade')
if args.soil:
    market=args.soil.resolve()
    cases=[('r9',pc/'daylight/r9/Town.html',''),('r10',market,''),('full10',market,'&full')]
    modes=('perf','trade','still','motion','route','run','cross','bay','survey','loft','facade','soil')
if args.imprint:
    market=args.imprint.resolve()
    cases=[('r10',pc/'daylight/r10/Town.html',''),('r11c',market,''),('full11c',market,'&full')]
    modes=('perf','trade','still','motion','route','run','cross','bay','survey','loft','facade','soil','footfall','heel')
for name,file,flags in cases:
    for mode in modes:
        if name=='full7d' and mode not in ('trade','still','run'):continue
        if name=='full8' and mode not in ('trade','still','run','survey'):continue
        if name=='full9' and mode not in ('trade','still','run','survey','loft','facade'):continue
        if name=='full10' and mode not in ('trade','still','run','survey','loft','facade','soil'):continue
        if name=='full11c' and mode not in ('trade','still','run','survey','loft','facade','soil','footfall','heel'):continue
        if args.field and mode=='eye':continue
        if mode in ('eye','bay') and name not in ('r4','r5','r6','r7d','r8','r9','r10','r11c'):continue
        if name in ('fine','full5') and mode not in ('still','run'):continue
        folder=('sync-' if mode=='route' else '')+name+'-'+mode
        shops={'run':'8','perf':'4,8,4','eye':'4,8','bay':'4,8','trade':'4,8'}.get(mode,'4,8,1')
        opts=flags
        if mode in ('cross','footfall','heel'):
            opts+='&street'
            if name=='r5':folder='pair5-cross'
        subprocess.run(['node',here/'capture.cjs',args.playwright.resolve(),file,root/folder,mode,shops,opts],check=True)
if args.merchants or args.district or args.machiya or args.soil or args.imprint:
    extra=['--imprint'] if args.imprint else ['--soil'] if args.soil else ['--machiya'] if args.machiya else ['--district'] if args.district else []
    subprocess.run([sys.executable,'-B',here/'merchant_review.py',root,market]+extra,check=True)
    sys.exit()
if args.shared_light:
    subprocess.run([sys.executable,'-B',here/'light_review.py',root,args.shared_light.resolve()],check=True)
    sys.exit()
if args.field:
    actions=['r4-'+m for m in ('still','motion','route','run','bay')]+['full5-still','full5-run']
    subprocess.run([sys.executable,'-B',here/'metrics.py',root,'r5',*actions],check=True)
    subprocess.run([sys.executable,'-B',here/'field_review.py',root,field],check=True)
    sys.exit()
actions=[n+'-'+m for n in ('base','resident','fine') for m in ('still','motion','route','run')
         if n!='fine' or m in ('still','run')]
subprocess.run([sys.executable,'-B',here/'metrics.py',root,'r4','motion','perf',*actions],check=True)
subprocess.run([sys.executable,'-B',here/'review.py',root,'r4',trial,base],check=True)
