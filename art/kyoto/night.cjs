const PK=require('./pk.cjs');
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},un=v=>Math.round(255*Math.max(0,Math.min(1,v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)));
const fL=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,iL=t=>t**3>.008856?t**3:(t-16/116)/7.787;
const grade=h=>{const [r,g,b]=[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)));const X=fL((.4124*r+.3576*g+.1805*b)/.9505),Y=fL(.2126*r+.7152*g+.0722*b),Z=fL((.0193*r+.1192*g+.9505*b)/1.089);let L=116*Y-16,A=500*(X-Y),B=200*(Y-Z);L=7+.43*L;A=A*.55-1;B=B*.5-13;const y=(L+16)/116,x=iL(y+A/500)*.9505,z=iL(y-B/200)*1.089,q=iL(y);return '#'+[3.2406*x-1.5372*q-.4986*z,-.9689*x+1.8758*q+.0415*z,.0557*x-.204*q+1.057*z].map(v=>un(v).toString(16).padStart(2,'0')).join('')};
const night=s=>s.replace(/#[0-9a-f]{6}\b/g,h=>h===PK.INK?h:grade(h));

module.exports={night,grade};
