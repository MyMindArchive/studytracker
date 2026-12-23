# gives the flat layers of layers.cjs the look of a woodblock print: swelling lines, inks a little off, paper and wood grain
import sys,json,os,numpy as np,cv2
from PIL import Image
S=3;OUT='../../src/assets/kyoto'
def press(name,o):
    night=o['n'];rng=np.random.default_rng(sum(map(ord,name.replace('-day','').replace('-night',''))))
    rd=lambda v:cv2.imread(f'work/{name}.{v}.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255
    INK=np.array([.035,.045,.075] if night else [.10,.10,.13],np.float32)
    A,C=rd('a'),rd('c');rgb=lambda q:q[...,:3][...,::-1]
    al=None
    if o.get('alpha'):
        al=A[...,3].copy();flat=lambda q:rgb(q)*q[...,3:]+INK*(1-q[...,3:]);A,C=flat(A),flat(C)
    else:A,C=rgb(A),rgb(C)
    H,W=C.shape[:2]
    def noise(sx,sy=None):
        sy=sy or sx;q=max(1,int(min(sx,sy)/3));z=rng.standard_normal((H//q+2,W//q+2)).astype(np.float32);z=cv2.GaussianBlur(z,(0,0),sigmaX=sx/q,sigmaY=sy/q);z=cv2.resize(z,(W,H),interpolation=cv2.INTER_CUBIC);return z/z.std()
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32);fine=rng.standard_normal((H,W)).astype(np.float32);n6,n30,n90=noise(6),noise(34),noise(130)
    lw=np.array([.3,.59,.11],np.float32);lc,la=C@lw,A@lw
    k=np.clip((lc-la)/np.maximum(lc-.10,.06),0,1)*(lc-la>.015)
    dx,dy=noise(26)*1.5+noise(7)*.5,noise(26)*1.5+noise(7)*.5
    w=lambda a,m,ox=0,oy=0:cv2.remap(a,xx+dx*m-ox,yy+dy*m-oy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    wb=.55;c=w(C,wb,1.4,1.0);k=w(k.astype(np.float32),wb);ker=np.ones((3,3),np.uint8)
    sw=np.clip(noise(38)*.62+noise(12)*.3,-1,1);k=np.where(sw>0,k+(cv2.dilate(k,ker)-k)*sw*.85,k+(k-cv2.erode(k,ker))*sw*.6)
    fib=np.zeros((H,W),np.float32)
    if not al is None or name.startswith('wood'):pass
    else:
        for _ in range(int(H*W/21000)):
            x0,y0,a,b,l=rng.uniform(0,W),rng.uniform(0,H),rng.uniform(0,6.283),rng.uniform(-1.4,1.4),rng.uniform(20,95);t=np.linspace(0,1,9);an=a+b*t
            pt=np.stack([x0+np.cumsum(np.cos(an))*l/9,y0+np.cumsum(np.sin(an))*l/9],1);cv2.polylines(fib,[np.int32(pt*8)],False,float(rng.choice([-1,-1,1])*rng.uniform(.4,1)),1,cv2.LINE_AA,3)
    side=name.startswith('wood');grain=.4 if side else 1.
    base=np.array([.950,.912,.812],np.float32);tex=1+noise(3.2)*.007+noise(11)*.003+n90*.005+fine*.009+cv2.GaussianBlur(fib,(0,0),.7)*.055
    P=base*tex[...,None]
    def gb(p,tilt,m):q=np.sin((yy+xx*tilt+noise(90)*m+noise(30)*3)/(p*S)+n30*.6)*.5+noise(40,.9)*.35;return q/q.std()
    r_,g_,b_=c[...,0],c[...,1],c[...,2];blue=b_>r_+.02;green=(g_>r_+.004)&(g_>b_)
    gr=np.where(blue,gb(3.4,.012,11),np.where(green,gb(2.5,-.02,8),gb(4.2,.03,14)))
    if side:gr=noise(.9,60)
    gr/=gr.std()
    away=np.clip(np.abs(c-base).max(-1)/.10,0,1);g=(.020 if night else .070)*grain
    a=np.clip(1-g*away*(gr*.7+n6*.16+n30*.22+fine*.3),.80,1.06)[...,None]
    img=P*(1-a)+np.clip(c*tex[...,None],0,1)*a
    kk=(k*np.clip(.95+n6*.06,.7,1))[...,None];img=img*(1-kk)+INK*kk
    if o.get('seam'): # the end runs into the start again, up and down
        q=60*S;t=np.linspace(0,1,q,dtype=np.float32)[:,None,None];img[:q]=img[-q:]*(1-t)+img[:q]*t;img=img[:-q];H-=q
    if o.get('seamx'): # the same from side to side, in the design's own pixels
        e=o['seamx']*S;ramp=np.linspace(0,1,e,dtype=np.float32)[None,:]
        join=lambda m,r:np.concatenate([m[:,-e:]*(1-r)+m[:,:e]*r,m[:,e:-e]],1)
        img=join(img,ramp[...,None]);W-=e
    z=o.get('s',2);size=(round(W/S*z),round(H/S*z));q=o.get('q',80);small=lambda m:cv2.resize(m.astype(np.float32),size,interpolation=cv2.INTER_AREA)
    img=(np.clip(small(img),0,1)*255).astype(np.uint8)
    if al is not None:
        m=(np.clip(small(join(w(al,wb),ramp) if o.get('seamx') else w(al,wb)),0,1)*255).round().astype(np.uint8);img=np.dstack([img,m])
    if o.get('light') and not night: # the lightest parts take this colour: small light things turn grey on their own ink
        px=img[img[...,3]>250][:,:3].astype(float);l=px.mean(1);hi=px[l>np.percentile(l,60)].mean(0);img[...,:3]=np.clip(img[...,:3]*(np.array(o['light'])/hi),0,255).astype(np.uint8)
    Image.fromarray(img).save(f'{OUT}/{name}.webp',quality=q,method=6,alpha_quality=80)
    for k in o.get('mask') or []: # where the cloth in the project's colour goes, and the leaves in the season's
        m=np.clip((rgb(rd(k+'.w'))-rgb(rd(k+'.b'))).mean(-1),0,1);m=w(m,wb,1.4,1.0)*(1-.5*np.clip(-gr*.1,0,1));m=(np.clip(small(m),0,1)*255).round().astype(np.uint8)
        Image.fromarray(np.dstack([np.zeros((*m.shape,3),np.uint8),m])).save(f"{OUT}/{name.replace('-day','').replace('-night','')}-{k}.webp",quality=10,method=6,alpha_quality=70)
if __name__=='__main__':
    cv2.setNumThreads(1);meta=json.load(open('work/meta.json'));names=sys.argv[1:] or json.load(open('work/last.json'))
    from multiprocessing import Pool
    names.sort(key=lambda n:-meta[n]['w']*meta[n]['h'])
    with Pool(4) as p:p.starmap(press,[(n,meta[n]) for n in names],chunksize=1)
