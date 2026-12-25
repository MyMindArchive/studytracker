# the river festival of festival.cjs as the app wants it: the night at rest, the same night with light on the two of them, one sheet with every firework
# and its light on the water, and a small one with the glows. It prints the lines for src/index.css, and stops when the parts do not give the picture again.
import json,sys,numpy as np,cv2
from PIL import Image
from forge import F,Z,W,h,w,OUT,behind,read,printed,box,cut,outward,over
J=json.load(open('work/forge/festival.json'));N=len(J['show']);foot=round(760*Z);SMALL=4 # a glow has no edges, so a quarter of the size will do
def layer(n,front=None):
    a=behind(read('fest-'+n))
    if front:a=a*(1-behind(read('fest-'+front))[...,3:])
    return a*(1-F[...,3:])
whole=lambda n:printed(layer(n)+F)
save=lambda n,a,q,k=90:(Image.fromarray((np.clip(a if a[...,3].min()<1 else a[...,:3],0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}.webp',quality=q,method=6,alpha_quality=k),np.asarray(Image.open(f'{OUT}/{n}.webp').convert('RGBA')).astype(np.float32)/255)[1]
def sheet(parts,size=1):
    # the largest first, in rows; three empty points around each, or a neighbour would show at the edge
    at={};x=y=row=0;wide=max(1100,max(a.shape[1] for a in parts.values())+8)//size
    cells={k:cv2.resize(a,None,fx=1/size,fy=1/size,interpolation=cv2.INTER_AREA) for k,a in parts.items()}
    for k in sorted(cells,key=lambda k:-cells[k].shape[0]):
        r,c=cells[k].shape[:2]
        if x+c>wide:x,y,row=0,y+row+3,0
        at[k]=(x,y,c,r);x+=c+3;row=max(row,r)
    s=np.zeros((y+row,max(q[0]+q[2] for q in at.values()),4),np.float32)
    for k,(x,y,c,r) in at.items():s[y:y+r,x:x+c]=cells[k]
    return s,at
if __name__=='__main__':
    still=whole('still');lit=whole('lit');lit=np.dstack([lit[...,:3],cut(lit,still)]);L=box(lit[:foot,:,3]>.01)
    fire={f'burst{i}':printed(layer(f'burst{i}','town')) for i in range(N)};fire['willow']=printed(layer('willow','town'));fire.update({k:printed(layer(k,'town')) for k in('rocket','rise')})
    fire.update({f'ripples{i}':printed(layer(f'ripples{i}','near')) for i in range(N)})
    glow={f'glow{i}':printed(layer(f'glow{i}','bank')+layer(f'shine{i}','near')) for i in range(N)}
    B={k:box(a[:foot,:,3]>(.01 if k[0]!='g' else .004)) for k,a in {**fire,**glow}.items()}
    crop=lambda a,b:np.dstack([outward(a),a[...,3]])[b[1]:b[3],b[0]:b[2]]
    one,at1=sheet({k:crop(a,B[k]) for k,a in fire.items()});two,at2=sheet({k:crop(a,B[k]) for k,a in glow.items()},SMALL)
    back=dict(still=save('festival',still[:foot],80),lit=save('festival-lit',lit[L[1]:L[3],L[0]:L[2]],76),one=save('festival-fire',one,72,60),two=save('festival-glow',two,80))
    tray=cv2.resize(read('fest-tray')[:round(W*104/150)],(300,208),interpolation=cv2.INTER_AREA);tray[...,:3]/=np.maximum(tray[...,3:],1e-3);save('tray-festival',tray,82)
    # put together again from the finished files
    worst=0
    for i,m in enumerate(J['at']):
        if m['share'] in (.3,.6):continue
        im=back['still'][...,:3].copy()
        def lay(b,a,o,screen=False):
            q=im[b[1]:b[3],b[0]:b[2]];a=a[:q.shape[0]];k=a[...,3:]*o;q[:]=q+k*a[...,:3]*(1-q) if screen else q*(1-k)+a[...,:3]*k
        def cell(k):
            s,at,z=(back['two'],at2,SMALL) if k[0]=='g' else (back['one'],at1,1);x,y,c,r=at[k];a=s[y:y+r,x:x+c];return cv2.resize(a,(c*z,r*z),interpolation=cv2.INTER_LINEAR) if z>1 else a
        lay(L,back['lit'],m['lit'])
        for j,o in enumerate(m['open']):lay(B[f'glow{j}'],cell(f'glow{j}'),o,True)
        for j,o in enumerate(m['open']):lay(B[f'ripples{j}'],cell(f'ripples{j}'),o)
        big=next(i for i,q in enumerate(J['show']) if q['big']);lay(B['willow'],cell('willow'),m['wi']);lay(B[f'burst{big}'],cell(f'burst{big}'),m['open'][big]*(1-m['wi']))
        for j,o in enumerate(m['open']):
            if j!=big:lay(B[f'burst{j}'],cell(f'burst{j}'),o)
        true=whole(f'all{i}')[:foot,:,:3];e=cv2.GaussianBlur(np.abs(im-true).max(-1),(0,0),2);worst=max(worst,e.max());print(m['share'],'%.3f %.4f'%(e.max(),e.mean()))
        if len(sys.argv)>1:cv2.imwrite(f'work/forge/fest-put{i}.png',(np.hstack([im,true])[...,::-1]*255).astype(np.uint8))
    pc=lambda v,n:f'{v/n*100:.3f}'.rstrip('0').rstrip('.')+'%'
    place=lambda b:f'left: {pc(b[0],w)}; top: {pc(b[1],h)}; width: {pc(b[2]-b[0],w)}; height: {pc(b[3]-b[1],h)};'
    print(f'.festival-lit {{ {place(L)} }}')
    for k,b in B.items():
        s,at=(two,at2) if k[0]=='g' else (one,at1);x,y,c,r=at[k];H,V=s.shape[1],s.shape[0];mid=''
        if k[:5]=='burst' or k=='willow':
            o=J['show'][int(k[5:]) if k!='willow' else next(i for i,q in enumerate(J['show']) if q['big'])];cx,cy=(17.5+.952*o['x'])*Z,(44+.952*(o['y']-24))*Z;mid=f' --x: {pc(cx-b[0],b[2]-b[0])}; --y: {pc(cy-b[1],b[3]-b[1])};'
        print(f'.festival-{k} {{ {place(b)} background-position: {pc(x,max(1,H-c))} {pc(y,max(1,V-r))}; background-size: {pc(H,c)} {pc(V,r)};{mid} }}')
    print('SHOW',json.dumps([[o['at'],o['span']] for o in J['show']]))
    if worst>.16:sys.exit(f'the parts do not fit together: {worst:.3f}')
