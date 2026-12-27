# the pond of pond.cjs as the app wants it: the picture before the first lantern, the same with every blossom lit, and on clear ground what moves or comes later:
# the bunches of four boughs, dark and lit, a burning lantern, the two of them at each lantern and at the goal, and what stands on our side of the water.
# It writes src/lib/pond.json, the places of the parts, and stops when the parts together do not give the whole picture again.
import json,sys,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image
from forge import Z,w,h,OUT,read,printed,outward,over
J=json.load(open('work/forge/pond.json'));foot=round(760*Z) # below it the app lays its boards
def box(m,p=3):
    ys,xs=np.where(m);return [max(0,int(xs.min())-p),max(0,int(ys.min())-p),min(w,int(xs.max())+p+1),min(foot,int(ys.max())+p+1)]
crop=lambda x,b:x[b[1]:b[3],b[0]:b[2]]
def part(n):return n,printed(read('pond-'+n))[:foot]
def save(n,a,q):
    if a.shape[2]==4:a=np.dstack([outward(a),a[...,3]])
    Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/pond{n}.webp',quality=q,method=6,alpha_quality=90)
    z=np.asarray(Image.open(f'{OUT}/pond{n}.webp').convert('RGBA')).astype(np.float32)/255;z[...,:3]*=z[...,3:];return z
if __name__=='__main__':
    cv2.setNumThreads(1);boughs=[f'bough{i}' for i in range(J['boughs'])];folk=[f'folk{i}' for i in range(J['folk'])];lamps=[f'lamp{i}' for i in range(len(J['lamps']))]
    with Pool(4) as p:D=dict(p.map(part,['still','lit','shore','all-start','all-goal',*lamps,*folk]+[f'{b}-{t}' for b in boughs for t in ('dark','lit')]))
    at={};made={}
    def put(n,a,b,q,name=None):
        at[name or n]=[b[0],b[1],b[2]-b[0],b[3]-b[1]];made[n]=(save('' if n=='still' else '-'+n,crop(a,b),q),b)
    put('still',D['still'][...,:3],[0,0,w,foot],80);put('lit',D['lit'][...,:3],box(np.abs(D['lit']-D['still']).max(-1)>.02),78)
    for b in boughs:
        B=box(D[b+'-lit'][...,3]>.02)
        for t in ('dark','lit'):put(f'{b}-{t}',D[f'{b}-{t}'],B,76,b)
    for n in ('shore',*lamps,*folk):put(n,D[n],box(D[n][...,3]>.02),80)
    def whole(*names):
        im=np.zeros((foot,w,4),np.float32)
        for n in names:a,b=made[n];im[b[1]:b[3],b[0]:b[2]]=over(crop(im,b),a)
        return im[...,:3]
    dark=whole('still',*[b+'-dark' for b in boughs],folk[0],'shore')
    goal=whole('still','lit',*[b+'-lit' for b in boughs],*lamps,folk[-1],'shore')
    bad=[float(cv2.GaussianBlur(np.abs(a-D[n][...,:3]).max(-1),(0,0),2).max()) for a,n in ((dark,'all-start'),(goal,'all-goal'))]
    if len(sys.argv)>1:
        for n,a in (('start',dark),('goal',goal)):cv2.imwrite(f'work/forge/pond-put-{n}.png',(np.vstack([a,D['all-'+n][...,:3]])[...,::-1]*255).astype(np.uint8))
    json.dump(dict(size=[w,h],water=round(J['water']*Z),step=Z,lamps=J['lamps'],crown=J['crown'],flows={n:[0,round(y*Z),w,round(t*Z)] for n,(y,t) in J['flows'].items()},parts=at),open('../../src/lib/pond.json','w'),separators=(',',':'))
    print(at,'worst %.3f %.3f'%tuple(bad))
    if max(bad)>.2:sys.exit('the parts do not fit together')
