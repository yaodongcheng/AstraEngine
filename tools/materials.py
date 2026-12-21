"""Pack matching diffuse, OpenGL normal, AO/roughness/metal and height maps."""
import argparse,base64,hashlib,io,json
from pathlib import Path
from PIL import Image

def pack(root,size):
    def encode(image):
        data=io.BytesIO()
        image.save(data,format='WEBP',quality=91,method=4)
        return 'data:image/webp;base64,'+base64.b64encode(data.getvalue()).decode()
    result={}
    for p in sorted(root.glob('*_diff_1k.jpg')):
        name=p.name[:-12]
        hashes={}
        def layer(key):
            file=root/f'{name}_{key}_1k.jpg'
            hashes[key]=hashlib.sha256(file.read_bytes()).hexdigest()
            with Image.open(file) as im:
                return im.convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
        color=layer('diff')
        normal=layer('nor_gl')
        ao,rough,metal=layer('arm').split()
        height=layer('disp').convert('L')
        result[name]=dict(color=encode(color),normal=encode(normal),
                          armh=encode(Image.merge('RGBA',(ao,rough,metal,height))),sha256=hashes)
    if not result:raise ValueError('No matching texture sets')
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--size',type=int,default=1024)
    args=parser.parse_args()
    args.output.write_text(json.dumps(pack(args.source,args.size)),encoding='utf8')
