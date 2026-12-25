# the forge of forge.cjs as the app wants it: the still picture, a strip of cells for every part that moves, one for the steel, the cells below each other.
# It prints the lines for src/index.css and BLOW for src/lib/kyoto.ts, and stops when still and strips together do not give the whole picture again.
import json,sys,numpy as np,cv2
from multiprocessing import Pool
from PIL import Image
S=2;W,H=1454,1672;Z=1.6;w,h=round(727*Z),round(836*Z);OUT='../../src/assets/kyoto'
SEED,WAVE=71,.55 # one grain and one waver for all parts, or their edges would not meet
SCALE,LEFT,TOP,CUT=.952,17.5,44,24 # the scene lies behind the frame, a little smaller, its first lines hidden by the blind
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);PAPER=np.array([233,220,184],np.float32)/255
def noise(sx,sy,seed):
    r=np.random.default_rng(seed);qx,qy=max(1,sx/3),max(1,sy/3);z=r.standard_normal((int(H/qy)+6,int(W/qx)+6)).astype(np.float32)
    z=cv2.resize(cv2.GaussianBlur(z,(0,0),1.5),(W,H),interpolation=cv2.INTER_CUBIC);return (z-z.mean())/z.std()
def block():
    n=lambda a,b,i:noise(a,b,SEED+i)
    mx,my=xx+n(34,34,0)*WAVE+n(9,9,1)*.35,yy+n(34,34,2)*WAVE+n(9,9,3)*.35
    g=np.sin((yy+n(900,120,4)*18+n(260,50,5)*5)/7.2)*.5+n(110,2.4,6)*.6
    return mx,my,(1+g*.012+n(5,5,7)*.012+n(70,50,8)*.005+np.random.default_rng(SEED).standard_normal((H,W)).astype(np.float32)*.010)[...,None]
def read(n):
    a=cv2.imread(f'work/forge/{n}.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255
    if a.shape[2]==3:a=np.dstack([a,np.ones(a.shape[:2],np.float32)])
    a=a[...,[2,1,0,3]];a[...,:3]*=a[...,3:];return a # red, green, blue times how much covers, and that
def behind(a):
    z=cv2.resize(a,None,fx=SCALE,fy=SCALE,interpolation=cv2.INTER_AREA);out=np.zeros((H,W,4),np.float32);x,y,t=int(LEFT*S),int(TOP*S),int(CUT*S*SCALE)
    n=min(H-y,z.shape[0]-t);out[y:y+n,x:x+z.shape[1]]=z[t:t+n];return out
def printed(a):
    # cut and printed by hand: edges waver a little, the ink lies unevenly, paper shows through
    a=cv2.remap(a,MX,MY,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);a[...,:3]=np.clip(a[...,:3]*T*.985+PAPER*.015*a[...,3:],0,1)
    return cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)
def part(n):
    a=behind(read(n))
    if n.startswith('burst'):a*=1-behind(read(n.replace('burst','mask')))[...,3:]
    return printed(a*(1-F[...,3:])+(F if n in WHOLE or n.startswith('all') else 0))
DISC=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
over=lambda a,b:b+a*(1-b[...,3:])
MX,MY,T=block();F=read('frame');P=json.load(open('work/forge/plan.json'));N=P['cells']
WHOLE=['still','done']+[f'{k}{i}' for k in ('fire','fox','smith') for i in range(1,N[k])]
def box(m):
    ys,xs=np.where(m);p=4;return [max(0,int(xs.min())-p)//8*8,max(0,int(ys.min())-p)//8*8,min(w,-(-(int(xs.max())+p+1)//8)*8),min(h,-(-(int(ys.max())+p+1)//8)*8)]
def outward(a):
    # the colours go on a little beyond the edge: a small file smears what lies next to each other, and black would show as a rim
    p,al=a[...,:3],a[...,3];c=np.where(al[...,None]>.03,p/np.maximum(al,.03)[...,None],0);g=lambda q:cv2.GaussianBlur(q,(0,0),5)
    k=(al>.03).astype(np.float32);return np.where(k[...,None]>0,c,g(c*k[...,None])/np.maximum(g(k),1e-4)[...,None])
def cut(new,old):
    # where a picture is not the still one any more: whole patches, without holes or crumbs, and a thin rim on which both are the same
    m=(np.abs(new[...,:3]-old[...,:3]).max(-1)>.008).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,DISC(9))
    for v,least in ((1,40),(0,2500)):
        n,l,st,_=cv2.connectedComponentsWithStats((m==v).astype(np.uint8),connectivity=4);small=st[:,cv2.CC_STAT_AREA]<least;small[0]=False;m[small[l]]=1-v
    return cv2.dilate(m,DISC(7)).astype(np.float32)
def save(n,cells,q,steps=0,size=1):
    # a cell is colour and how much of it covers. Few steps from clear to full and, for what flies past, a smaller print: the edges are most of a file
    a=np.concatenate(cells)
    if size<1:a=cv2.resize(a,None,fx=size,fy=size,interpolation=cv2.INTER_AREA)
    if steps:a=np.dstack([a[...,:3],np.round(a[...,3]*steps)/steps])
    im=(np.clip(a,0,1)*255+.5).astype(np.uint8);Image.fromarray(im if im[...,3].min()<255 else im[...,:3]).save(f'{OUT}/{n}.webp',quality=q,method=6,alpha_quality=100)
    z=np.asarray(Image.open(f'{OUT}/{n}.webp').convert('RGBA')).astype(np.float32)/255
    if size<1:z=cv2.resize(z,(cells[0].shape[1],sum(c.shape[0] for c in cells)),interpolation=cv2.INTER_LINEAR)
    return np.split(z,len(cells))
if __name__=='__main__':
    cv2.setNumThreads(1);names=WHOLE+[f'over{i}' for i in range(N['over'])]+[f'{k}{i}' for i in range(1,N['sparks']) for k in ('sparks','burst') if k=='sparks' or i in (P['plan']['sparks'][q] for q in (16,17,18))]+[f'steel{i}' for i in range(P['steel'])]+[f'all{i}' for i in range(len(P['ms']))]
    with Pool(4) as p:D=dict(zip(names,p.map(part,names,chunksize=2)))
    still=D['still'];foot=round(760*Z);strips={}
    for k in ('fire','fox','smith'):strips[k]=[np.zeros((h,w,4),np.float32)]+[np.dstack([D[f'{k}{i}'][...,:3],cut(D[f'{k}{i}'],still)]) for i in range(1,N[k])]
    strips['done']=[np.dstack([D['done'][...,:3],cut(D['done'],still)])] # what is different when the sword is finished
    strips['sparks']=[np.zeros((h,w,4),np.float32)]+[over(D[f'burst{i}'],D[f'sparks{i}']) if f'burst{i}' in D else D[f'sparks{i}'] for i in range(1,N['sparks'])]
    strips['steel']=[D[f'steel{i}'] for i in range(P['steel'])]
    # who stands in front of the steel, but only along it: the cells must not end in the middle of a hammer
    along=cv2.GaussianBlur(cv2.dilate((np.max([a[...,3] for a in strips['steel']],0)>.01).astype(np.float32),DISC(7)),(0,0),1)[...,None]
    strips['over']=[D[f'over{i}']*along for i in range(N['over'])]
    boxes={k:box(np.max([a[...,3] for a in L],0)>.01) for k,L in strips.items()};boxes['over']=boxes['steel']=box(along[...,0]>.01)
    crop=lambda a,b:a[b[1]:b[3],b[0]:b[2]];Q=dict(fire=(78,),fox=(62,),smith=(76,),done=(78,),over=(80,15),steel=(80,15),sparks=(75,8,.75))
    back={'still':save('forge',[still[:foot]],80)[0][...,:3]}
    for k,L in strips.items():back[k]=save('forge-'+k,[crop(a if k in ('fire','fox','smith','done') else np.dstack([outward(a),a[...,3]]),boxes[k]) for a in L],*Q[k])
    # put together again from the finished files, every moment of the blow
    worst=0
    for i in range(len(P['ms'])):
        im=back['still'].copy()
        def lay(a,b):
            q=im[b[1]:b[3],b[0]:b[2]];a=a[:q.shape[0]];q[:]=q*(1-a[...,3:])+a[...,:3]*a[...,3:]
        for k in ('fire','fox','smith'):lay(back[k][P['plan'][k][i]],boxes[k])
        lay(back['steel'][11],boxes['steel']);lay(back['over'][P['plan']['over'][i]],boxes['over']);lay(back['sparks'][P['plan']['sparks'][i]],boxes['sparks'])
        e=cv2.GaussianBlur(np.abs(im-D[f'all{i}'][:foot,:,:3]).max(-1),(0,0),2);worst=max(worst,e.max());print(i,'%.3f %.4f'%(e.max(),e.mean()),np.unravel_index(e.argmax(),e.shape)[::-1])
        if len(sys.argv)>1:cv2.imwrite(f'work/forge/put{i}.png',(np.hstack([im,D[f"all{i}"][:foot,:,:3]])[...,::-1]*255).astype(np.uint8))
    pc=lambda v,n:f'{v/n*100:.3f}'.rstrip('0').rstrip('.')+'%'
    for k,b in boxes.items():print(f'.forge-{k} {{ left: {pc(b[0],w)}; top: {pc(b[1],h)}; width: {pc(b[2]-b[0],w)}; height: {pc(b[3]-b[1],h)};'+(f' --cells: {len(strips[k])};' if len(strips[k])>1 else '')+' }')
    print('BLOW',json.dumps([[t]+[P['plan'][k][i] for k in ('fire','fox','smith','over','sparks')] for i,t in enumerate(P['ms'])]))
    if worst>.16: # thin sparks lose that much in a small file; a part that is missing or stands still is far above it
        sys.exit(f'the parts do not fit together: {worst:.3f}')
