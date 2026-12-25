# the forge of forge.cjs as the app wants it: the still picture, and a sheet of cells for every part that moves and for the steel. A browser unpacks a sheet whole,
# four bytes a point, so every cell is cut as tight as it goes and no sheet is higher than a graphics chip takes. It writes the places of the cells to
# src/lib/forge.json, prints BLOW for src/lib/kyoto.ts, and stops when still and cells together do not give the whole picture again.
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
def sheet(parts,size=1):
    # the highest first, in rows, eight empty points between two, or a neighbour would show at the edge. As wide as takes the least room
    cells={k:cv2.resize(a,None,fx=1/size,fy=1/size,interpolation=cv2.INTER_AREA) if size>1 else a for k,a in parts.items()}
    def rows(wide):
        at={};x=y=row=0
        for k in sorted(cells,key=lambda k:(-cells[k].shape[0],cells[k].shape[1])):
            r,c=cells[k].shape[:2]
            if x and x+c>wide:x,y,row=0,y+row+8,0
            at[k]=(x,y,c,r);x+=c+8;row=max(row,r)
        return y+row,max(q[0]+q[2] for q in at.values()),at
    tall,wide,at=min((rows(m) for m in range(max(a.shape[1] for a in cells.values()),4097,8)),key=lambda q:(max(q[:2])>4096,q[0]*q[1]))
    s=np.zeros((tall,wide,4),np.float32)
    for k,(x,y,c,r) in at.items():s[y:y+r,x:x+c]=cells[k]
    return s,at
def save(n,a,q,steps=0):
    # colour and how much of it covers. Few steps from clear to full: the edges are most of a file. Never smaller than the still picture, or it looks blurred beside it
    if steps:a=np.dstack([a[...,:3],np.round(a[...,3]*steps)/steps])
    im=(np.clip(a,0,1)*255+.5).astype(np.uint8);Image.fromarray(im if im[...,3].min()<255 else im[...,:3]).save(f'{OUT}/{n}.webp',quality=q,method=6,alpha_quality=100)
    return np.asarray(Image.open(f'{OUT}/{n}.webp').convert('RGBA')).astype(np.float32)/255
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
    boxes={k:[box(a[...,3]>.01) if a[...,3].max()>.01 else None for a in L] for k,L in strips.items()}
    crop=lambda a,b:a[b[1]:b[3],b[0]:b[2]];Q=dict(fire=(78,),fox=(74,),smith=(76,),done=(78,),over=(80,15),steel=(80,15),sparks=(76,12))
    back={'still':save('forge',still[:foot],80)[...,:3]};places={}
    for k,L in strips.items():
        s,at=sheet({i:crop(a if k in ('fire','fox','smith','done') else np.dstack([outward(a),a[...,3]]),boxes[k][i]) for i,a in enumerate(L) if boxes[k][i]})
        z=save('forge-'+k,s,*Q[k]);back[k]=[at.get(i) and z[at[i][1]:at[i][1]+at[i][3],at[i][0]:at[i][0]+at[i][2]] for i in range(len(L))]
        # the box all cells of a part lie in; then where a cell lies in the picture, how large it is, and where it is found in its sheet.
        # An empty one shows a clear corner of the first, so that the browser has the sheet unpacked before the first blow
        q=min(at);clear=[*boxes[k][q][:2],2,2,*at[q][:2]];assert k in('steel','done') or z[clear[5]:clear[5]+2,clear[4]:clear[4]+2,3].max()==0
        some=np.array([b for b in boxes[k] if b]);all4=[*some[:,:2].min(0).tolist(),*some[:,2:].max(0).tolist()]
        places[k]=dict(box=[all4[0],all4[1],all4[2]-all4[0],all4[3]-all4[1]],sheet=[s.shape[1],s.shape[0]],cells=[[*boxes[k][i][:2],at[i][2],at[i][3],*at[i][:2]] if boxes[k][i] else clear for i in range(len(L))])
    # put together again from the finished files, every moment of the blow
    worst=0
    for i in range(len(P['ms'])):
        im=back['still'].copy()
        def lay(k,j):
            a,b=back[k][j],boxes[k][j]
            if a is None:return
            q=im[b[1]:b[3],b[0]:b[2]];a=a[:q.shape[0]];q[:]=q*(1-a[...,3:])+a[...,:3]*a[...,3:]
        for k in ('fire','fox','smith'):lay(k,P['plan'][k][i])
        lay('steel',11);lay('over',P['plan']['over'][i]);lay('sparks',P['plan']['sparks'][i])
        e=cv2.GaussianBlur(np.abs(im-D[f'all{i}'][:foot,:,:3]).max(-1),(0,0),2);worst=max(worst,e.max());print(i,'%.3f %.4f'%(e.max(),e.mean()),np.unravel_index(e.argmax(),e.shape)[::-1])
        if len(sys.argv)>1:cv2.imwrite(f'work/forge/put{i}.png',(np.hstack([im,D[f"all{i}"][:foot,:,:3]])[...,::-1]*255).astype(np.uint8))
    json.dump(dict(size=[w,h],parts=places),open('../../src/lib/forge.json','w'),separators=(',',':'));print('unpacked %.1f MB'%(sum(4*q['sheet'][0]*q['sheet'][1] for q in places.values())/1e6))
    print('BLOW',json.dumps([[t]+[P['plan'][k][i] for k in ('fire','fox','smith','over','sparks')] for i,t in enumerate(P['ms'])]))
    if worst>.16: # thin sparks lose that much in a small file; a part that is missing or stands still is far above it
        sys.exit(f'the parts do not fit together: {worst:.3f}')
