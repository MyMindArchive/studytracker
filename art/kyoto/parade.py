# the parade of parade.cjs as the app wants it: the hill in the dark with nobody on it, and on clear ground what comes later or moves: the light in the shrine,
# the maples and the stone lanterns once they are lit, the ghosts, and the two who watch with the ground before them.
# It writes src/lib/parade.json, the way and the places of the parts, and stops when the parts together do not give the whole picture again.
import json,sys,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image
from forge import Z,w,h,OUT,read,printed,outward,over
J=json.load(open('work/forge/parade.json'));foot=round(760*Z) # below it the app lays its boards
def box(m,p=3):
    ys,xs=np.where(m);return [max(0,int(xs.min())-p),max(0,int(ys.min())-p),min(w,int(xs.max())+p+1),min(foot,int(ys.max())+p+1)]
crop=lambda x,b:x[b[1]:b[3],b[0]:b[2]]
def part(n):return n,printed(read('parade-'+n))[:foot]
def save(n,a,q):
    if a.shape[2]==4:a=np.dstack([outward(a),a[...,3]])
    Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/parade{n}.webp',quality=q,method=6,alpha_quality=90)
    z=np.asarray(Image.open(f'{OUT}/parade{n}.webp').convert('RGBA')).astype(np.float32)/255;z[...,:3]*=z[...,3:];return z
if __name__=='__main__':
    cv2.setNumThreads(1);groves=[f'grove{i}' for i in range(len(J['groves']))];stones=[f'stone{i}' for i in range(len(J['stones']))];ghosts=[f'ghost{i}' for i in range(J['ghosts'])]
    with Pool(4) as p:D=dict(p.map(part,['still','warm','front','all','far','late',*groves,*stones,*ghosts]))
    made={};at={};folk={};r=lambda v:round(v,2)
    def put(n,a,b,q):made[n]=(save('' if n=='still' else '-'+n,crop(a,b),q),b)
    put('still',D['still'][...,:3],[0,0,w,foot],82);put('warm',D['warm'][...,:3],box(np.abs(D['warm']-D['still']).max(-1)>.004),82)
    for n in ('front',*groves,*stones):put(n,D[n],box(D[n][...,3]>.012),80)
    for n in ('warm','front',*groves,*stones):b=made[n][1];at[n]=[r(v/Z) for v in (b[0],b[1],b[2]-b[0],b[3]-b[1])]
    for n in (*ghosts,'late','far'):
        # where it lies around its own foot, in the size it has in the first place
        b=box(D[n][...,3]>.012);put(n,D[n],b,80);k=J['far'] if n=='far' else J['large'];folk[n]=[r(v) for v in ((b[0]/Z-J['foot'][0])/k,(b[1]/Z-J['foot'][1])/k,(b[2]-b[0])/Z/k,(b[3]-b[1])/Z/k)]
    im=np.zeros((foot,w,4),np.float32)
    for n in ('still','warm',*groves,*stones,'front'):a,b=made[n];im[b[1]:b[3],b[0]:b[2]]=over(crop(im,b),a)
    bad=float(cv2.GaussianBlur(np.abs(im-D['all'])[...,:3].max(-1),(0,0),2).max())
    if len(sys.argv)>1:cv2.imwrite('work/forge/parade-put.png',(np.hstack([im,D['all']])[...,2::-1]*255).astype(np.uint8))
    json.dump(dict(size=[727,836],pieces=J['pieces'],track=J['track'],places=[r(v) for v in J['places']],order=J['order'],groves=[r(v) for v in J['groves']],stones=[r(v) for v in J['stones']],parts=at,ghosts=folk),open('../../src/lib/parade.json','w'),separators=(',',':'))
    print('worst %.3f'%bad)
    if bad>.2:sys.exit('the parts do not fit together')
