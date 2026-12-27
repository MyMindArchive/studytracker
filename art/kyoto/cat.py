# the cat of cat.cjs as the app wants him: every layer of every pose cut out, for the night in the light of the night. It writes src/lib/cat.json, where the layers lie and how they move.
import json,numpy as np,cv2
from PIL import Image
from forge import OUT,MX,MY,T,read,outward
NIGHT=np.array([.67,.655,.72],np.float32);poses={}
for q in json.load(open('work/forge/cat.json')):
    a=cv2.remap(read('cat-'+q['name']),MX,MY,cv2.INTER_LINEAR);a[...,:3]=np.clip(a[...,:3]*T*(NIGHT if q['night'] else 1),0,1) # as large as it is seen on a fine screen: he is small
    ys,xs=np.where(a[...,3]>.02);x,y,r,b=xs.min()-2,ys.min()-2,xs.max()+3,ys.max()+3;a=a[y:b,x:r]
    Image.fromarray((np.clip(np.dstack([outward(a),a[...,3]]),0,1)*255+.5).astype(np.uint8)).save(f"{OUT}/cat-{q['name']}.webp",quality=82,method=6,alpha_quality=90)
    poses.setdefault(q['pose'],[]).append([q['name'].split('-')[1],q['move'],[round(float(v)/2,1) for v in (x,y,r-x,b-y)]])
open('../../src/lib/cat.json','w').write('{\n'+',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k,v in poses.items())+'\n}\n')
