# the round window of window.cjs as the app wants it: the picture before the first cane, every step of the work as the part of the window that changes, the garden without the two of them, and the end.
# At the end the snow of the app falls between two pictures: behind it the end, and before it the two of them alone, as far as they sit before the window.
# It writes src/lib/window.json, the box of that part, and stops when still and step together do not give the whole picture again.
import json,re,sys,numpy as np,cv2
from PIL import Image
from forge import Z,w,h,OUT,read,printed,outward
N=int(re.search(r'STEPS=(\d+)',open('window.cjs').read())[1]);foot=round(760*Z) # below it the app lays its boards
def save(n,a,q):
    Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}.webp',quality=q,method=6)
    return np.asarray(Image.open(f'{OUT}/{n}.webp').convert('RGB')).astype(np.float32)/255
if __name__=='__main__':
    a=[printed(read(f'window{i}'))[:foot,:,:3] for i in range(N+2)];still=a[0]
    # one box for all steps, so that nothing is laid out again; the end changes the room too and has one of its own
    moved=lambda L:np.max([np.abs(x-still).max(-1) for x in L],0)>.02
    def box(m):
        ys,xs=np.where(m);p=4;return [max(0,int(xs.min())-p),max(0,int(ys.min())-p),min(w,int(xs.max())+p+1),min(foot,int(ys.max())+p+1)]
    crop=lambda x,b:x[b[1]:b[3],b[0]:b[2]];B,E=box(moved(a[1:N]+a[N+1:])),box(moved(a[N:N+1]))
    back=save('window',still,80);worst=0
    for i in range(1,N+2):
        b=E if i==N else B;z=save({N:'window-done',N+1:'window-gone'}.get(i,f'window-{i:02}'),crop(a[i],b),80 if i==N else 76)
        im=back.copy();im[b[1]:b[3],b[0]:b[2]]=z;e=cv2.GaussianBlur(np.abs(im-a[i]).max(-1),(0,0),2);worst=max(worst,e.max())
        if len(sys.argv)>1:cv2.imwrite(f'work/forge/window-put{i}.png',(im[...,::-1]*255).astype(np.uint8))
    # the two of them alone. Only the part before the opening of the window counts, no snow falls elsewhere
    f=printed(read(f'window{N+2}'))[:foot];yy,xx=np.mgrid[0:foot,0:w];f[np.hypot(xx-364*Z,yy-322*Z)>290*Z]=0
    F=box(f[...,3]>.02);c=crop(np.dstack([outward(f),f[...,3]]),F)
    Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/window-front.webp',quality=80,method=6)
    z=np.asarray(Image.open(f'{OUT}/window-front.webp').convert('RGBA')).astype(np.float32)/255
    im=crop(a[N],F);e=cv2.GaussianBlur(np.abs(z[...,:3]*z[...,3:]+im*(1-z[...,3:])-im).max(-1),(0,0),2);worst=max(worst,e.max())
    place=lambda b:[b[0],b[1],b[2]-b[0],b[3]-b[1]]
    json.dump(dict(size=[w,h],steps=N,work=place(B),done=place(E),front=place(F)),open('../../src/lib/window.json','w'),separators=(',',':'))
    print('work',place(B),'done',place(E),'front',place(F),'worst %.3f'%worst)
    if worst>.16:sys.exit('the parts do not fit together')
