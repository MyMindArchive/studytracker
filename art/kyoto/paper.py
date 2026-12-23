# the paper of the pages: short fibres on a tile of 256 that joins up on all sides
import numpy as np,cv2
from scipy.ndimage import gaussian_filter as G
r=np.random.default_rng(3);n=256;f=lambda a:(lambda z:z/z.std())(G(r.standard_normal((n,n)),a,mode='wrap'))
fib=np.zeros((n*3,n*3),np.float32)
for _ in range(64):
    x0,y0,a,b,l=r.uniform(n,2*n),r.uniform(n,2*n),r.uniform(0,6.283),r.uniform(-1.4,1.4),r.uniform(8,34);t=np.linspace(0,1,9);an=a+b*t
    pt=np.stack([np.cumsum(np.cos(an))*l/9,np.cumsum(np.sin(an))*l/9],1)
    for i in(-1,0,1):
        for j in(-1,0,1):cv2.polylines(fib,[np.int32((pt+[x0+i*n,y0+j*n])*8)],False,float(r.uniform(.4,1)),1,cv2.LINE_AA,3)
a=np.clip(.016+f(.6)*.007+f(3)*.005+fib[n:2*n,n:2*n]*.05,0,.08)
im=np.zeros((n,n,4),np.uint8);im[...,0]=40;im[...,1]=62;im[...,2]=84;im[...,3]=(a*255).round()
cv2.imwrite('../../src/assets/kyoto/paper.webp',im,[cv2.IMWRITE_WEBP_QUALITY,70])
