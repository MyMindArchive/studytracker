# a brush: bristles that carry ink and run dry, and flat colour printed a little off the line
import numpy as np,cv2
Z=2.6
class Sheet:
    def __init__(s,w,h,ox,oy,seed=3):
        s.W,s.H=int(w*Z),int(h*Z);s.o=np.array([ox,oy],np.float32);s.r=np.random.default_rng(seed);s.rgb=np.zeros((s.H,s.W,3),np.float32);s.a=np.zeros((s.H,s.W),np.float32)
        s.low=s.noise(38);s.mid=s.noise(9);s.fine=s.noise(1.6);s.streak=s.noise(2.2,34)
        s.layers=[]
    def cut(s,part,move=None):
        """What was painted since the last cut becomes a layer of its own."""
        s.layers.append((part,move,s.rgb,s.a));s.rgb=np.zeros_like(s.rgb);s.a=np.zeros_like(s.a)
    def noise(s,x,y=None):
        y=y or x;z=s.r.standard_normal((int(s.H/x)+4,int(s.W/y)+4)).astype(np.float32);z=cv2.resize(z,(s.W,s.H),interpolation=cv2.INTER_CUBIC);return (z-z.mean())/z.std()
    def px(s,p):return (np.asarray(p,np.float32)+s.o)*Z
    def curve(s,p,closed=False,n=14):
        p=np.asarray(p,np.float32);m=len(p);out=[]
        for i in range(m if closed else m-1):
            g=(lambda k:p[k%m]) if closed else (lambda k:p[min(max(k,0),m-1)]);a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
            for j in range(n):
                t=j/n;out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        if not closed:out.append(p[-1])
        return np.array(out)
    def lay(s,m,k,over=None):
        c=np.array([int(k[i:i+2],16) for i in (1,3,5)],np.float32)/255
        if over is not None:m=m*np.clip(over,0,1)
        t=(1+.025*s.low+.012*s.mid+.022*s.streak+.018*s.fine)[...,None];c=np.clip(c*t,0,1);na=m+s.a*(1-m);s.rgb=np.where(na[...,None]>1e-4,(c*m[...,None]+s.rgb*(s.a*(1-m))[...,None])/np.maximum(na,1e-4)[...,None],0);s.a=na
    def shape(s,p,rough=1.):
        m=np.zeros((s.H,s.W),np.uint8);cv2.fillPoly(m,[np.round(s.px(s.curve(p,True))*16).astype(np.int32)],255,cv2.LINE_AA,4);m=m.astype(np.float32)/255
        yy,xx=np.mgrid[0:s.H,0:s.W].astype(np.float32);return cv2.remap(m,xx+s.low*1.6*rough+s.mid*1.1*rough,yy+np.roll(s.low,99,1)*1.6*rough+np.roll(s.mid,37,0)*1.1*rough,cv2.INTER_LINEAR)
    def fill(s,p,k,rough=1.,dry=.0,inside=None,off=(0,0)):
        m=s.shape([(x+off[0],y+off[1]) for x,y in p],rough);d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)
        # paper shows through where the ink lay thin, most near the edge
        thin=np.clip((s.fine*.6+s.mid*.7+s.streak*.6)-2.2+dry*2+np.exp(-d/7)*.55,0,1);m=m*(1-thin*.85);s.lay(m,k,inside);return m
    def stroke(s,p,w,k='#241d20',dry=.35,inside=None,load=1.):
        """p: points, w: the width at each of them"""
        c=s.curve(p);q=s.px(c);n=len(q);W=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(w)),w)*Z;t=np.gradient(q,axis=0);t/=np.maximum(np.hypot(*t.T),1e-3)[:,None];nn=np.stack([-t[:,1],t[:,0]],1)
        L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(q,axis=0).T))]);u=L/max(L[-1],1);m=np.zeros((s.H,s.W),np.float32);K=max(5,int(W.max()*1.25));wob=np.interp(L,np.arange(0,L[-1]+60,30),s.r.normal(0,.35,len(np.arange(0,L[-1]+60,30))))
        for i in range(K):
            v=-1+2*(i+.5)/K+s.r.normal(0,.05);ink=load*s.r.uniform(.75,1.25)-abs(v)*.12;gn=np.interp(L,np.arange(0,L[-1]+20,9),s.r.normal(0,.13,len(np.arange(0,L[-1]+20,9))));on=ink-dry*(u**1.6)*1.25-dry*.25*(abs(v)**3)+gn*dry*2.2>.52
            b=q+nn*((v*W/2+wob)[:,None]);th=max(1,int(round(W.max()/K*1.7)))
            for j in range(n-1):
                if on[j]:cv2.line(m,tuple(np.round(b[j]*16).astype(int).tolist()),tuple(np.round(b[j+1]*16).astype(int).tolist()),1.,th,cv2.LINE_AA,4)
        m=np.clip(cv2.GaussianBlur(m,(0,0),.8)*1.25,0,1);s.lay(m,k,inside);return m
