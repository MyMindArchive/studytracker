// all scenes of the woodblock version, each as a colour print and a key line print
const PK=require('./pk.cjs');const {K,INK,ST,M,C2,setLine,mound,man,town,temple,float,LANDP,pagoda,srand,rr,R,f,ROBE}=PK;const TOOL=require('./tools.cjs');
const TP={day:{cf:'#4a4fa3',st:'#1a6a9e',de:'#2a7a5a',sc:'#b35c0e',sp:'#a8336d',xl:'#6b4a99'},night:{cf:'#8D92E6',st:'#5FB0E2',de:'#5CBF95',sc:'#EC9A44',sp:'#E67CB0',xl:'#B195E0'}};
let N=false,uid=0;const Z=(d,n)=>N?n:d;const nid=()=>'u'+(++uid);
const PAPER=()=>Z('#f2e8cf','#141D2B');
const g=(d,fill,w=1,x='')=>`<path d="${d}" fill="${fill}" ${ST()} stroke-width="${f(w*.9)}" ${x}/>`;
const L=(d,w=1,o=1)=>`<path d="${d}" fill="none" ${ST()} stroke-width="${f(w>3.4?w-.2:w*.9)}" opacity="${o}"/>`;
const c=(d,fill,x='')=>`<path d="${d}" fill="${fill}" ${x}/>`;
const cl=(d,col,w=1,x='')=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const pl=(d,col,w,k=2.2)=>L(d,w+k)+cl(d,col,w); // a thick stroke with a key line on both sides
const B=(x,y,w,h)=>`M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
const O=(x,y,a,b=a)=>`M${f(x-a)} ${f(y)}a${f(a)} ${f(b)} 0 1 0 ${f(2*a)} 0a${f(a)} ${f(b)} 0 1 0 ${f(-2*a)} 0z`;
const vg=(d,y0,y1,st,x='')=>{const i=nid();return `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y0}" y2="${y1}">${st.map(([o,k,a=1])=>`<stop offset="${o}" stop-color="${k}" stop-opacity="${a}"/>`).join('')}</linearGradient><path d="${d}" fill="url(#${i})" ${x}/>`};
const rg=(x,y,r,k,a)=>{const i=nid();return `<radialGradient id="${i}"><stop offset="0" stop-color="${k}" stop-opacity="${a}"/><stop offset=".45" stop-color="${k}" stop-opacity="${a*.55}"/><stop offset="1" stop-color="${k}" stop-opacity="0"/></radialGradient><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="url(#${i})"/>`};
const clip=(d,s)=>{const i=nid();return `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${s}</g>`};
// graded sky: dark at the top edge, warm at the horizon
const SKY={day:[[0,'#1d3f6c'],[.1,'#2f6090'],[.3,'#86b3c8'],[.55,'#cfdccb'],[.78,'#f0d9b0'],[.94,'#efb288'],[1,'#efb288']],night:[[0,'#070C18'],[.22,'#0E1B33'],[.6,'#1C3A60'],[1,'#3B6188']],
 spring:[[0,'#6f9cc0'],[.25,'#b7d0d6'],[.6,'#f3e6d4'],[1,'#efc3bb']],summer:[[0,'#1d3f6c'],[.18,'#3f7ba6'],[.55,'#a5cdd2'],[1,'#eef0d6']],winter:[[0,'#5d7387'],[.3,'#93a6b0'],[.8,'#cdd6d4'],[1,'#dfe3dc']]};
SKY.dash=[[0,'#1d3f6c'],[.07,'#477aa2'],[.2,'#9dc0cb'],[.42,'#d3dfd0'],[.66,'#f3dcb8'],[.85,'#f1c49c'],[1,'#f1c49c']];
const sky=(x,y,w,h,k)=>vg(B(x,y,w,h),y,y+h,SKY[k||(N?'night':'day')]);
const moon=(x,y,r)=>rg(x,y,r*3.4,'#BFD3E6',.5)+c(O(x,y,r),'#F6EBC6');
const stars=(W,h,n,sd)=>{srand(sd);let d='';for(let i=0;i<n;i++)d+=`M${f(rr(0,W))} ${f(rr(8,h))}h.1`;return cl(d,'#D9E4EE',1.5,'opacity=".8"')};
// wood of the plank shows as flowing lines that part around a knot
function grain(x,y,w,h,col,n,sd,vert=false,o=.5,sw=1){srand(sd);const a=vert?h:w,b=vert?w:h,kn=Math.max(1,Math.round(a/260)),ks=Array.from({length:kn},(_,i)=>[(i+rr(.25,.75))*a/kn,rr(.3,.7)*b,rr(26,60),rr(.10,.2)*b]);const ph=rr(0,6);let d='';
 for(let i=0;i<n;i++){const q0=(i+.5)*b/n;let p='';for(let s=0;s<=a+.1;s+=Math.min(14,a/8)){let q=q0+Math.sin(s/70+ph+i*.12)*b*.02;for(const [kx,ky,kw,kh] of ks){const dd=q0-ky,e=Math.exp(-(((s-kx)/kw)**2));q+=Math.sign(dd||1)*kh*e*Math.exp(-Math.abs(dd)/(b*.35))}q=Math.max(.5,Math.min(b-.5,q));p+=(p?'L':'M')+(vert?`${f(x+q)} ${f(y+s)}`:`${f(x+s)} ${f(y+q)}`)}d+=p}
 return cl(d,col,sw,`opacity="${o}"`)+ks.map(([kx,ky,kw,kh])=>cl(vert?O(x+ky,y+kx,kh*.45,kw*.4):O(x+kx,y+ky,kw*.4,kh*.45),col,sw,`opacity="${o}"`)).join('')}
const wood=(x,y,w,h,base,dark,n,sd,vert,lw=1.2,o=.5)=>c(B(x,y,w,h),base)+clip(B(x,y,w,h),grain(x,y,w,h,dark,n,sd,vert,o))+L(B(x,y,w,h),lw);
// clouds and mist bands: bare paper with a blue rim
const RIM=()=>`<filter id="rim" x="-5%" y="-5%" width="110%" height="110%"><feFlood flood-color="${Z('#5f93b5','#3E628A')}" flood-opacity="${Z(.85,.8)}" result="f"/><feComposite in="f" in2="SourceAlpha" operator="out" result="i"/><feGaussianBlur in="i" stdDeviation="3.4" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in" result="r"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="r"/></feMerge></filter>`;
const band=(bars,r=26,fill)=>{const q=(ex)=>bars.map(([x,y,w,h])=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(Math.min(h/2,r))}" ${ex}/>`).join('');return q(`fill="none" stroke="${Z('#2c4a68','#7FA3C7')}" stroke-width="1.9"`)+`<g filter="url(#rim)">${q(`fill="${fill||PAPER()}"`)}</g>`};
// ---- trees, large
function pad(X,Y,W,s){const n=W>22?6:5,b=2*W/n;let d=`M${f(X-W)} ${f(Y)}`;for(let i=0;i<n;i++){const m=1-((i+.5)/n*2-1)**2,u=i<n/2?-1:1;const y1=-W*.52*(1-(((i+1)/n)*2-1)**2),y0=-W*.52*(1-((i/n)*2-1)**2);d+=`q${f(b*.12)} ${f(-b*.55+(y1-y0)*.4)} ${f(b*.55)} ${f(-b*.42+(y1-y0)*.6)}q${f(b*.42)} ${f(b*.05)} ${f(b*.45)} ${f(b*.42+(y1-y0)*.4)}`}d+=`q${f(-W)} ${f(W*.26)} ${f(-2*W)} 0z`;
 let nd='';for(let i=0;i<n;i++)for(let j=-2;j<=2;j++){const x=X-W+(i+.5)*b,yy=Y-W*.42*(1-(((i+.5)/n)*2-1)**2)+W*.05;nd+=`M${f(x)} ${f(yy)}l${f(j*b*.2)} ${f(-b*(.52-Math.abs(j)*.07))}`}
 return g(d,'#5f9270',.9+s*.12)+clip(d,c(`M${f(X-W)} ${f(Y-W*.16)}h${f(2*W)}v${f(W*.5)}h${f(-2*W)}z`,'#3f7358','opacity=".7"'))+cl(nd,'#1f3f30',.8,'opacity=".85"')+cl(`M${f(X-W*.75)} ${f(Y+W*.02)}q${f(W*.75)} ${f(W*.14)} ${f(W*1.5)} 0`,'#1f3f30',.8,'opacity=".6"')}
function bpine(x,y,s,fl=1){const X=a=>f(x+a*s*fl),Y=a=>f(y-a*s);const tr=`M${X(-2.6)} ${Y(0)}C${X(-1)} ${Y(9)} ${X(-7)} ${Y(14)} ${X(-3.4)} ${Y(22)}C${X(-1)} ${Y(27)} ${X(2)} ${Y(29)} ${X(1)} ${Y(37)}L${X(2.8)} ${Y(37)}C${X(5)} ${Y(29)} ${X(1.500)} ${Y(26)} ${X(-.4)} ${Y(21)}C${X(-3)} ${Y(14)} ${X(3)} ${Y(9)} ${X(2.6)} ${Y(0)}z`;
 let t=g(tr,'#8a6242',1+s*.14)+cl(`M${X(-.500)} ${Y(4)}q${f(1*s)} ${f(-2*s)} 0 ${f(-4*s)}M${X(-2.800)} ${Y(13)}q${f(1*s)} ${f(-2*s)} ${f(.4*s)} ${f(-4*s)}M${X(-1.500)} ${Y(20)}q${f(1.200*s)} ${f(-2*s)} ${f(1.4*s)} ${f(-4*s)}`,'#4d3424',1)+pl(`M${X(-3)} ${Y(17)}L${X(-10)} ${Y(20)}M${X(1)} ${Y(25)}L${X(9)} ${Y(27)}`,'#8a6242',1.5*s*.8,1.8);
 for(const [a,b,w] of [[2.500,38,8.500],[-5,32,8],[10,28,9.500],[-11,21,10.500],[5,21,6]])t+=pad(x+a*s*fl,y-b*s,w*s,s);return t}
const star=(x,y,r,a)=>{let d='';for(let i=0;i<14;i++){const q=a+i*.4488,e=i%2?r*.5:r;d+=(i?'L':'M')+f(x+e*Math.cos(q))+' '+f(y+e*Math.sin(q))}return d+'z'};
function bmaple(x,y,s,leaf){leaf=leaf||M.leaf;const P=(a,b)=>`${f(x+a*s)} ${f(y-b*s)}`;const br=[[`M${P(0,0)}C${P(1.4,6)} ${P(-1.6,9)} ${P(-.3,15)}`,3.500],[`M${P(-.3,14)}C${P(-1.500,18)} ${P(-6,19)} ${P(-9,25)}M${P(-.3,14)}C${P(.500,19)} ${P(6,20)} ${P(9,26)}`,2],[`M${P(-.2,15)}C${P(1,22)} ${P(-1.500,27)} ${P(0,33)}M${P(-5,20)}C${P(-9,21)} ${P(-11,21)} ${P(-13,24)}M${P(5,20.500)}C${P(9,21)} ${P(11,22)} ${P(14,25)}`,1.200]];
 const z=Math.min(2.2,.7+s*.3),cr=q=>q.map(([a,b,r])=>PK.crown(x+a*s,y-b*s,r*s*1.18,r*s*.70,leaf,z)).join('');
 let t=cr([[1,40,8.500],[-11,33,7.500],[11,34,7.500]])+br.map(([d,w])=>L(d,w*s+2)).join('')+br.map(([d,w])=>cl(d,'#7d5a42',w*s)).join('')+cl(`M${P(-.600,2)}q${f(1.200*s)} ${f(-3*s)} ${f(-.200*s)} ${f(-7*s)}`,'#4d3424',1);
 t+=cr([[-13,25.500,6.800],[14,26.500,7],[-3,31,8],[6,25,4.800],[-6,23,3.800]]);
 const by=['',''];for(let i=0,n=Math.round(20*s);i<n;i++){const a=R()*6.283,r=Math.sqrt(R());by[i%2]+=star(x+Math.cos(a)*r*17*s,y-31*s+Math.sin(a)*r*9*s,rr(1.700,2.600)*Math.min(1.250,.75+s*.13),R()*6)}
 return t+c(by[0],leaf[3],'opacity=".9"')+c(by[1],PK.shade(leaf[2],.86),'opacity=".75"')}
// stone with a few brush strokes for its faces
const stone=(x,y,w,h)=>{const d=`M${f(x-w)} ${f(y)}Q${f(x-w*1.02)} ${f(y-h*.42)} ${f(x-w*.72)} ${f(y-h*.64)}Q${f(x-w*.5)} ${f(y-h*1.02)} ${f(x-w*.1)} ${f(y-h)}Q${f(x+w*.35)} ${f(y-h*.98)} ${f(x+w*.62)} ${f(y-h*.6)}Q${f(x+w*.98)} ${f(y-h*.4)} ${f(x+w)} ${f(y)}Q${f(x)} ${f(y+h*.1)} ${f(x-w)} ${f(y)}z`;return vg(d,y-h,y,[[0,'#d3d3c6'],[.45,'#a9aeab'],[1,'#7f898e']])+clip(d,c(`M${f(x-w*.05)} ${f(y-h*1.1)}Q${f(x+w*.22)} ${f(y-h*.6)} ${f(x+w*.16)} ${f(y+4)}H${f(x+w*1.1)}V${f(y-h*1.1)}z`,'#66717a','opacity=".5"'))+L(d,1.500)+L(`M${f(x-w*.05)} ${f(y-h*.95)}Q${f(x+w*.22)} ${f(y-h*.6)} ${f(x+w*.14)} ${f(y-h*.2)}M${f(x-w*.5)} ${f(y-h*.66)}q${f(w*.1)} ${f(h*.24)} ${f(-w*.03)} ${f(h*.44)}M${f(x-w*.3)} ${f(y-h*.4)}l${f(w*.02)} ${f(h*.24)}M${f(x+w*.45)} ${f(y-h*.5)}l${f(w*.13)} ${f(h*.3)}M${f(x+w*.66)} ${f(y-h*.36)}l${f(w*.06)} ${f(h*.18)}`,1,.75)};
// low swells of moss and clipped azaleas
const moss=(x,y,w,h)=>{const d=`M${f(x-w)} ${f(y)}C${f(x-w*.7)} ${f(y-h)} ${f(x-w*.3)} ${f(y-h*1.15)} ${f(x)} ${f(y-h)}S${f(x+w*.7)} ${f(y-h*.7)} ${f(x+w)} ${f(y)}`;let m='';for(let i=0;i<w/4;i++){const a=rr(-.85,.85);m+=`M${f(x+a*w)} ${f(y-h*(1-a*a)+rr(2,h*.5))}h.1`}return vg(d+'z',y-h*1.1,y,[[0,'#6a9057',.95],[.5,'#86a567',.6],[1,'#86a567',0]])+L(d,1,.7)+cl(m,'#33502f',1.800,'opacity=".8"')};
const bush=(x,y,w,h,k='#5f9270')=>{const d=`M${f(x-w)} ${f(y)}Q${f(x-w*1.08)} ${f(y-h*.7)} ${f(x-w*.6)} ${f(y-h*.92)}Q${f(x)} ${f(y-h*1.16)} ${f(x+w*.6)} ${f(y-h*.92)}Q${f(x+w*1.08)} ${f(y-h*.7)} ${f(x+w)} ${f(y)}Q${f(x)} ${f(y+h*.14)} ${f(x-w)} ${f(y)}z`;let m='',n='';for(let i=0;i<w*h/22;i++){const a=rr(-.9,.9),b=rr(.08,.95);m+=`M${f(x+a*w)} ${f(y-b*h*(1-a*a*.35))}q2 -2.500 4 0`}return vg(d,y-h,y,[[0,'#9cc07c'],[.55,k],[1,'#3f7358']])+clip(d,cl(m,'#234836',.9,'opacity=".8"'))+L(d,1.500)};
// add a key line to a flat drawing
const inkify=(s,w=1.2)=>s.replace(/<(path|rect|circle|ellipse)((?:\s[^>]*?)?)\/>/g,(m,t,a)=>{if(/opacity="\.[0-3]/.test(a))return m;const hs=/\sstroke="/.test(a),fl=/fill="(#[0-9a-fA-F]{3,6})"/.test(a);if(fl&&!hs)return `<${t}${a} ${ST()} stroke-width="${w}"/>`;const sw=+(a.match(/stroke-width="([\d.]+)"/)||[0,0])[1];if(hs&&!fl&&sw>=3)return m.replace(/stroke="[^"]*"/,ST()).replace(/stroke-width="[\d.]+"/,`stroke-width="${sw+w*1.7}"`)+m;return m});
// ---- one avenue
const asLines=(s,gr,ln)=>s.replace(/fill="(#[0-9a-fA-F]{6}|url\(#g\d+\))"/g,`fill="${gr}"`).replace(/stroke="#[0-9a-fA-F]{6}"/g,`stroke="${ln}"`);
function street(x,y,w,h,d,l,color,no){const u=h/46;const body=(people)=>{srand(40+no*13);let s=c(B(x,y,w,h),M.street);for(let j=0;j<w/54;j++)s+=mound(x+j*62*Math.max(.8,u)+rr(-10,10),y+30*u,rr(44,66)*u,rr(20,30)*u,j%3?M.mal[j%2]:M.az[2],.95);
  const by=y+35*u;let q=x+6,k=no;while(q<x+Math.min(1,Math.max(l,d)+.06)*w){const z=R();if(z<.12){s+=PK.pine(q+10*u,by+1,.98*u);q+=24*u}else if(z<.24){s+=PK.maple(q+12*u,by+1,1.02*u);q+=26*u}else{const a=rr(29,40)*u;s+=town(q,by,a,.98*u,color,k++);q+=a+(R()<.3?6:1)*u}}
  if(people){let m=0;for(let q=x+20*u;q<x+d*w-26*u;q+=rr(17,36)*u)s+=man(q,y+h-rr(1.500,4)*u,.98*u,(m++)+no)}return s};
 const rd=nid();let s=`<clipPath id="${rd}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${5*u}"/></clipPath><g clip-path="url(#${rd})">`;
 s+=body(true);
 if(d<1){const was=PK.noline();setLine(true);const m=asLines(body(false),Z('#bfcfc6','#31475F'),Z('#6f8fa1','#7C9CBC'));setLine(!was);s+=clip(B(x+d*w,y,w-d*w,h),c(B(x+d*w,y,w-d*w,h),Z('#bfcfc6','#31475F'))+m)}
 if(l<1){const X=x+l*w,b=h/3;s+=d>=l&&d===0?c(B(x,y,w,h),PAPER()):band([0,1,2].map(j=>[X+[7,-9,2][j]*u,y+j*b-(j?4:1),x+w-X+30,b+(j?5:2)]),12*u)}
 return s+`</g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${5*u}" fill="none" ${N?'stroke="#7F98B4"':ST()} stroke-width="1.500"/>`}
const landmark=(no,x,y,q)=>`<g transform="translate(${x} ${y}) scale(${q}) translate(${-x} ${-y})">${LANDP[no]?LANDP[no](x,y-1):inkify(K.LAND[no](x,y,{...C2,vermil:M.beng,white:M.gofun,river:M.az[0]}),.7)}</g>`;
module.exports={moss,setN:v=>{N=v;Object.assign(M,v?{paper:'#141D2B',open:'#FFC766',shelf:'#DE9A4C',leaf:['#dd8a45','#e8b05c','#cf7238','#efc77e'].map(q=>({'#dd8a45':'#A9632F','#e8b05c':'#C08A45','#cf7238':'#8A4A2A','#efc77e':'#CFA35C'})[q])}:{paper:'#f2e8cf',open:'#5a4030',shelf:'#b9905f',leaf:['#dd8a45','#e8b05c','#cf7238','#efc77e']})},isN:()=>N,g,L,c,cl,pl,B,O,vg,rg,clip,sky,moon,stars,grain,wood,band,RIM,bpine,bmaple,star,stone,bush,inkify,street,landmark,Z,PAPER,TP,TOOL,PK,nid};