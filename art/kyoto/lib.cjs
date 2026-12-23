// drawing kit for the Kyoto skin mock-ups
let seed=7; const srand=s=>{seed=s}; const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}; const rr=(a,b)=>a+(b-a)*R(); const f=n=>+n.toFixed(1);
const DAY={gold:'#dcb95f',goldHi:'#ecd48b',goldLo:'#b98f35',edge:'#8a6420',ink:'#2a1c14',ink2:'#4a3420',street:'#cfa877',plaster:'#f1e4c6',wood:'#6b4327',wood2:'#4a2c1b',tile:'#4d5963',tile2:'#36414b',tileHi:'#7c8a94',hill1:'#3f7d62',hill2:'#5f9a78',hill3:'#8db58d',pine:'#25573f',pine2:'#3b7a55',river:'#2b63a0',river2:'#1f4c82',wave:'#e8cf87',leaf:['#d9822b','#e9a53a','#c8641d'],timber:'#6e4f38',timber2:'#8d6a4a',bark:'#6f5238',bark2:'#4d3725',trunk:'#4a2f20',lit:'#4a2f20',vermil:'#8d4a2c',white:'#fbf5e6',fog:'#f3e3b0',moss:'#6f9455'};
const NIGHT={gold:'#1f1712',goldHi:'#a27f3a',goldLo:'#6d5222',edge:'#c79d4a',ink:'#f3e6c4',ink2:'#cdb98c',street:'#3a2c22',plaster:'#6b5a45',wood:'#3a261b',wood2:'#1f1410',tile:'#2a3540',tile2:'#1a232c',tileHi:'#4b5a67',hill1:'#17382f',hill2:'#1f483b',hill3:'#2c5a49',pine:'#122e24',pine2:'#1f4a38',river:'#173a63',river2:'#102a4a',wave:'#c79d4a',leaf:['#a5601f','#c2842e','#8a4716'],timber:'#4a3426',timber2:'#5f4631',bark:'#3d2c1e',bark2:'#281b11',trunk:'#1d120d',lit:'#ffcf72',vermil:'#5c3020',white:'#e9dcc0',fog:'#7c6230',moss:'#33492c'};
// Genji cloud: a pile of round bars; bars=[[x,y,w,h]...] overlapping each other
function cloud(bars,C,o={}){const ins=o.ins??5; const b=(d,fill,st,sw)=>bars.map(([x,y,w,h])=>{const H=h-2*d,W=w-2*d;return `<rect x="${f(x+d)}" y="${f(y+d)}" width="${f(W)}" height="${f(H)}" rx="${f(Math.min(H/2,o.r??26))}" fill="${fill}"${st?` stroke="${st}" stroke-width="${sw}"`:''}/>`}).join('');
 return `<g${o.op?` opacity="${o.op}"`:''}>`+(o.shadow===false?'':`<g transform="translate(0 4)" opacity=".28">${b(0,'#3a2410')}</g>`)+b(0,C.gold,C.edge,2.4)+b(0,C.gold)+b(ins,C.gold,C.goldHi,1.3)+b(ins+.5,C.gold)+`</g>`}
function leafGrid(id,C){ // gold leaf is laid in squares; the seams stay visible
 srand(11);let s='';for(let i=0;i<4;i++)for(let j=0;j<4;j++)s+=`<rect x="${i*84}" y="${j*84}" width="86" height="86" fill="${R()>.5?C.goldHi:C.goldLo}" opacity="${f(rr(.03,.17)*10)/10*.6}"/>`;
 for(let i=0;i<4;i++)s+=`<path d="M${i*84} 0V336M0 ${i*84}H336" stroke="${C.goldHi}" stroke-width=".8" opacity=".35"/>`;
 return `<pattern id="${id}" width="336" height="336" patternUnits="userSpaceOnUse">${s}</pattern>`}
const hills=(pts,y,fill)=>{let d=`M${pts[0][0]} ${y}`;pts.forEach(([x,h],i)=>{const n=pts[i+1];d+=i===0?` L${x} ${h}`:'';if(n)d+=` C${f(x+(n[0]-x)/2)} ${h} ${f(x+(n[0]-x)/2)} ${n[1]} ${n[0]} ${n[1]}`});return `<path d="${d} V${y}Z" fill="${fill}"/>`};
function pine(x,y,s,C){let t=`<path d="M${x} ${y}c${2*s} ${-8*s} ${-5*s} ${-14*s} ${1*s} ${-26*s}" stroke="${C.trunk}" stroke-width="${2.6*s}" fill="none" stroke-linecap="round"/>`;
 [[-9,-15,13],[8,-20,13],[-5,-26,12],[3,-33,10]].forEach(([a,b,w],i)=>{const X=x+a*s,Y=y+b*s,W=w*s;t+=`<path d="M${f(X-W)} ${f(Y)}q${f(W*.1)} ${f(-W*.5)} ${f(W*.5)} ${f(-W*.42)}q${f(W*.4)} ${f(-W*.5)} ${f(W*.8)} 0q${f(W*.6)} ${f(-W*.1)} ${f(W*.7)} ${f(W*.42)}z" fill="${i%2?C.pine2:C.pine}"/>`});return t}
function maple(x,y,s,C){let t=`<path d="M${x} ${y}c${1*s} ${-10*s} ${-1*s} ${-14*s} ${0} ${-22*s}M${x} ${y-12*s}l${-7*s} ${-9*s}M${x} ${y-14*s}l${7*s} ${-8*s}" stroke="${C.trunk}" stroke-width="${2*s}" fill="none" stroke-linecap="round"/>`;
 const n=Math.round(30*Math.max(1,s*s*.95)),L=Math.min(s,1.35),cl=[[0,0,13],[-10,5,9],[10,4,9.5],[-4,-7,8],[6,-6,8]];for(let i=0;i<n;i++){const a=R()*6.28,q=s<1.6?[0,0,15]:cl[i%5],r=Math.sqrt(R())*q[2]*s;t+=`<circle cx="${f(x+q[0]*s+Math.cos(a)*r*1.15)}" cy="${f(y-(27-q[1])*s+Math.sin(a)*r*.72)}" r="${f(rr(2.1,3.7)*L)}" fill="${C.leaf[(R()*3)|0]}"/>`}return t}
// town house: tiled roof, lattice, cloth over the door
function house(x,y,w,h,C,cloth,k=0){const e=3,rh=h*.36,up=k%3===1;let t='';
 const wall=k%2?C.wood:C.plaster;
 t+=`<rect x="${f(x+1)}" y="${f(y-h+rh)}" width="${f(w-2)}" height="${f(h-rh)}" fill="${wall}"/>`;
 // lattice
 const lx=x+3,lw=w*.5,ly=y-h*.42,lh=h*.34;t+=`<rect x="${f(lx)}" y="${f(ly)}" width="${f(lw)}" height="${f(lh)}" fill="${C.lit===C.trunk?C.wood2:C.lit}"/>`;
 let d='';for(let i=1;i<lw/3;i++)d+=`M${f(lx+i*3)} ${f(ly)}v${f(lh)}`;t+=`<path d="${d}" stroke="${C.lit===C.trunk?'#a9784a':C.wood2}" stroke-width="1.1"/>`;
 if(k%2===0)t+=`<path d="M${f(x+2)} ${f(y)}Q${f(x+2)} ${f(y-h*.13)} ${f(x+5)} ${f(y-h*.15)}H${f(x+w*.56)}V${f(y)}z" fill="#b99a55"/><path d="${[1,2,3,4,5].map(i=>`M${f(x+2+i*w*.09)} ${f(y-h*.14)}V${f(y)}`).join('')}" stroke="#7d6230" stroke-width=".7"/>`;
 // door cloth
 const cx=x+w*.6,cw=w*.32;t+=`<rect x="${f(cx)}" y="${f(ly)}" width="${f(cw)}" height="${f(h*.42)}" fill="${C.wood2}"/><path d="M${f(cx)} ${f(ly)}h${f(cw)}v${f(h*.24)}h${f(-cw)}z" fill="${cloth}"/><path d="M${f(cx+cw/3)} ${f(ly+3)}v${f(h*.24-3)}M${f(cx+2*cw/3)} ${f(ly+3)}v${f(h*.24-3)}" stroke="${C.wood2}" stroke-width=".9"/>`;
 // small upper windows (mushiko)
 t+=`<path d="M${f(x+w*.2)} ${f(y-h*.55)}h${f(w*.22)}M${f(x+w*.58)} ${f(y-h*.55)}h${f(w*.22)}" stroke="${wall===C.wood?C.plaster:C.wood}" stroke-width="2.6" stroke-dasharray="1.6 1.1"/>`;
 // lower eave and roof
 t+=`<path d="M${f(x-1)} ${f(ly)}l3 -4h${f(w-4)}l3 4z" fill="${C.tile}"/>`;
 const ry=y-h+rh+1;t+=`<path d="M${f(x-e)} ${f(ry)}L${f(x+4)} ${f(y-h)}H${f(x+w-4)}L${f(x+w+e)} ${f(ry)}z" fill="${C.tile}"/><path d="M${f(x+3)} ${f(y-h)}H${f(x+w-3)}" stroke="${C.tile2}" stroke-width="2.6" stroke-linecap="round"/>`;
 d='';for(let i=1;i<w/5;i++){const p=i/(w/5);d+=`M${f(x+4+(w-8)*p)} ${f(y-h+2)}L${f(x-e+(w+2*e)*p)} ${f(ry)}`}t+=`<path d="${d}" stroke="${C.tileHi}" stroke-width=".7" opacity=".75"/><path d="M${f(x-e)} ${f(ry)}H${f(x+w+e)}" stroke="${C.tile2}" stroke-width="1.5"/>`;
 return t}
// small people in the streets, seen from far away
function folk(pts,s,C){const col=['#23446b','#8a4a2a','#4f6f52','#7a3f63','#c9a15a','#5b5148'];return pts.map(([x,y],i)=>{const c=col[(i*5+2)%6];return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><path d="M-2.600 0L-2 -7Q0 -9 2 -7L2.600 0z" fill="${c}"/><path d="M-2.200 -4h4.400" stroke="${C.goldHi}" stroke-width=".9"/>${i%3===1?`<path d="M-4.500 -9.500Q0 -14 4.500 -9.500z" fill="#e6cf9a" stroke="${C.wood2}" stroke-width=".5"/>`:`<circle cy="-9.600" r="1.900" fill="#e8c5a0"/><path d="M-1.900 -10a1.900 1.900 0 0 1 3.800 0z" fill="#241a15"/>`}</g>`}).join('')}
// festival float, the marker at the head of a street
function float(x,y,h,color,C){const u=h/48;return `<g><path d="M${x} ${f(y-34*u)}V${f(y-62*u)}" stroke="${C.ink}" stroke-width="1.7"/><path d="M${x} ${f(y-66*u)}q${f(3*u)} ${f(4*u)} 0 ${f(8*u)}q${f(-1.5*u)} ${f(-4*u)} 0 ${f(-8*u)}z" fill="${C.goldHi}" stroke="${C.ink}" stroke-width=".8"/><path d="M${f(x-4*u)} ${f(y-50*u)}h${f(8*u)}" stroke="${color}" stroke-width="${f(3*u)}"/><path d="M${f(x-3*u)} ${f(y-42*u)}h${f(6*u)}" stroke="${C.goldHi}" stroke-width="${f(2*u)}"/>
<path d="M${f(x-15*u)} ${f(y-27*u)}Q${f(x-8*u)} ${f(y-29*u)} ${x} ${f(y-37*u)}Q${f(x+8*u)} ${f(y-29*u)} ${f(x+15*u)} ${f(y-27*u)}z" fill="${color}" stroke="${C.ink}" stroke-width="1.1"/>
<rect x="${f(x-10*u)}" y="${f(y-27*u)}" width="${f(20*u)}" height="${f(7*u)}" fill="${C.white}" stroke="${C.ink}" stroke-width=".9"/>
<rect x="${f(x-12*u)}" y="${f(y-20*u)}" width="${f(24*u)}" height="${f(12*u)}" fill="${color}" stroke="${C.ink}" stroke-width="1.1"/><path d="M${f(x-12*u)} ${f(y-14*u)}l${f(4*u)} ${f(-4*u)} ${f(4*u)} ${f(4*u)} ${f(4*u)} ${f(-4*u)} ${f(4*u)} ${f(4*u)} ${f(4*u)} ${f(-4*u)} ${f(4*u)} ${f(4*u)}" fill="none" stroke="${C.goldHi}" stroke-width="1.3"/>
${[-7,7].map(a=>`<circle cx="${f(x+a*u)}" cy="${f(y-4.5*u)}" r="${f(5*u)}" fill="${C.wood}" stroke="${C.ink}" stroke-width="1.2"/><path d="M${f(x+(a-4.5)*u)} ${f(y-4.5*u)}h${f(9*u)}M${f(x+a*u)} ${f(y-9*u)}v${f(9*u)}" stroke="${C.ink}" stroke-width=".7"/>`).join('')}</g>`}
// five-storey pagoda after To-ji; H is the height with the spire. paint=false gives the ink drawing
function pagoda(x,y,H,C,paint){const u=H/220,ink=C.ink;let t='';const st=paint?`stroke="${C.wood2}" stroke-width=".8"`:`stroke="${ink}" stroke-width="1.15"`;const F=c=>paint?c:'none';
 // stone base
 t+=`<path d="M${f(x-34*u)} ${y}h${f(68*u)}l${f(-3*u)} ${f(-6*u)}h${f(-62*u)}z" fill="${F('#b9ab8d')}" ${st}/>`;
 const W=[59,57,55,52.5,50],bw=[27,24,22.5,21,19.5];let b=y-6*u;const sh=[37,32,32,31,36];
 for(let i=0;i<5;i++){const h=sh[i]*u,wall=h*.46,w=W[i]*u,q=bw[i]*u,top=b-wall;
  t+=`<rect x="${f(x-q)}" y="${f(top)}" width="${f(2*q)}" height="${f(wall)}" fill="${F(C.timber)}" ${st}/>`;
  const n=3;for(let k=0;k<n;k++){const cw=2*q/n;t+=`<rect x="${f(x-q+cw*k+cw*.2)}" y="${f(top+wall*.3)}" width="${f(cw*.6)}" height="${f(wall*.7)}" fill="${F(k===1?(C.lit===C.trunk?C.wood2:C.lit):C.timber2)}" ${st}/>`}
  if(i)t+=`<path d="M${f(x-q-5*u)} ${f(b-4*u)}h${f(2*q+10*u)}M${f(x-q-5*u)} ${f(b-1*u)}h${f(2*q+10*u)}" stroke="${paint?C.timber2:ink}" stroke-width="${paint?1.3:.8}"/>`;
  // brackets
  t+=`<path d="M${f(x-q-3*u)} ${f(top)}h${f(2*q+6*u)}l${f(6*u)} ${f(-5*u)}h${f(-2*q-18*u)}z" fill="${F(C.timber2)}" ${st}/>`;
  const e=top-5*u,rh=h-wall-5*u,rt=i===4?6:bw[i+1]+3;
  const r=i===4?rh+3*u:rh;
  t+=`<path d="M${f(x-w)} ${f(e-3*u)}Q${f(x-w*.55)} ${f(e-1*u)} ${f(x-rt*u)} ${f(e-r)}H${f(x+rt*u)}Q${f(x+w*.55)} ${f(e-1*u)} ${f(x+w)} ${f(e-3*u)}Q${f(x+w*.6)} ${f(e+2.6*u)} ${x} ${f(e+2.4*u)}Q${f(x-w*.6)} ${f(e+2.6*u)} ${f(x-w)} ${f(e-3*u)}z" fill="${F(C.tile)}" ${st}/>`;
  let d='';for(let k=-4;k<=4;k++)d+=`M${f(x+k*rt*u/4.6)} ${f(e-r+1)}Q${f(x+k*w*.11)} ${f(e-r*.35)} ${f(x+k*w*.19)} ${f(e+1*u-Math.abs(k)*.55*u)}`;t+=`<path d="${d}" fill="none" stroke="${paint?C.tileHi:ink}" stroke-width="${paint?.8:.5}" opacity=".7"/>`;
  b=e-r+.5}
 // spire
 const s0=b,sp=s0-(y-H);t+=`<path d="M${x} ${f(s0)}V${f(y-H)}" stroke="${paint?C.goldLo:ink}" stroke-width="${f(2*u)}"/><rect x="${f(x-5*u)}" y="${f(s0-4*u)}" width="${f(10*u)}" height="${f(4*u)}" fill="${F(C.goldLo)}" ${st}/>`;
 for(let k=0;k<9;k++){const yy=s0-sp*(.16+k*.072);t+=`<ellipse cx="${x}" cy="${f(yy)}" rx="${f((5.2-k*.32)*u)}" ry="${f(1.1*u)}" fill="${F(C.goldHi)}" ${st}/>`}
 t+=`<circle cx="${x}" cy="${f(y-H+3*u)}" r="${f(2.4*u)}" fill="${F(C.goldHi)}" ${st}/>`;return t}
// a temple hall seen from the front
function hall(x,y,w,C){const u=w/100;return `<rect x="${x}" y="${f(y-22*u)}" width="${w}" height="${f(22*u)}" fill="${C.plaster}"/>${[0,1,2,3,4,5].map(i=>`<rect x="${f(x+i*w/5-1.5*u)}" y="${f(y-22*u)}" width="${f(3*u)}" height="${f(22*u)}" fill="${C.vermil}"/>`).join('')}${[0,2,4].map(i=>`<rect x="${f(x+i*w/5+5*u)}" y="${f(y-17*u)}" width="${f(10*u)}" height="${f(17*u)}" fill="${C.lit===C.trunk?C.wood:C.lit}"/>`).join('')}
<path d="M${f(x-14*u)} ${f(y-24*u)}Q${f(x+8*u)} ${f(y-26*u)} ${f(x+20*u)} ${f(y-50*u)}H${f(x+80*u)}Q${f(x+92*u)} ${f(y-26*u)} ${f(x+114*u)} ${f(y-24*u)}Q${f(x+100*u)} ${f(y-19*u)} ${f(x+50*u)} ${f(y-19*u)}Q${f(x)} ${f(y-19*u)} ${f(x-14*u)} ${f(y-24*u)}z" fill="${C.tile}"/><path d="M${f(x+17*u)} ${f(y-50*u)}H${f(x+83*u)}" stroke="${C.tile2}" stroke-width="${f(5*u)}" stroke-linecap="round"/><path d="${[1,2,3,4,5,6,7,8,9,10,11].map(i=>`M${f(x+(20+i*5)*u)} ${f(y-47*u)}L${f(x+(-10+i*10)*u)} ${f(y-21*u)}`).join('')}" stroke="${C.tileHi}" stroke-width=".8" opacity=".7"/>`}
// what stands at the end of each avenue
const LAND={
 1:(x,y,C)=>`<path d="M${x} ${y}Q${x+24} ${y-22} ${x+48} ${y}" fill="none" stroke="${C.vermil}" stroke-width="5"/><path d="M${x} ${y-9}Q${x+24} ${y-32} ${x+48} ${y-9}" fill="none" stroke="${C.vermil}" stroke-width="2.4"/>${[4,14,24,34,44].map(a=>`<path d="M${x+a} ${f(y-Math.sin(a/48*3.14)*11-1)}v-13" stroke="${C.vermil}" stroke-width="2"/>`).join('')}`,
 2:(x,y,C)=>`<path d="M${x+2} ${y}l4 -12h36l4 12z" fill="#a99c82"/><rect x="${x+9}" y="${y-24}" width="30" height="12" fill="${C.white}"/><path d="M${x+3} ${y-23}l9 -8h24l9 8z" fill="${C.tile}"/><rect x="${x+15}" y="${y-37}" width="18" height="7" fill="${C.white}"/><path d="M${x+9} ${y-36}l8 -9h14l8 9z" fill="${C.tile}"/>`,
 3:(x,y,C)=>`<path d="M${x-2} ${y-10}h52" stroke="${C.wood}" stroke-width="5"/><path d="M${x-2} ${y-20}h52M${x} ${y-10}v-13M${x+12} ${y-10}v-13M${x+24} ${y-10}v-13M${x+36} ${y-10}v-13M${x+48} ${y-10}v-13" stroke="${C.wood}" stroke-width="2.2"/><path d="M${x+6} ${y-8}v8M${x+18} ${y-8}v8M${x+30} ${y-8}v8M${x+42} ${y-8}v8" stroke="${C.wood2}" stroke-width="3"/><path d="M${x-2} ${y}h52" stroke="${C.river}" stroke-width="4"/>${[0,24,48].map(a=>`<circle cx="${x+a}" cy="${y-25}" r="2.4" fill="${C.goldLo}"/>`).join('')}`,
 4:(x,y,C)=>`<rect x="${x+6}" y="${y-22}" width="36" height="22" fill="${C.white}"/>${[6,17,28,39].map(a=>`<rect x="${x+a}" y="${y-22}" width="3.4" height="22" fill="${C.vermil}"/>`).join('')}<rect x="${x+20}" y="${y-15}" width="8" height="15" fill="${C.wood2}"/><path d="M${x-3} ${y-21}Q${x+8} ${y-24} ${x+12} ${y-38}h24Q${x+40} ${y-24} ${x+51} ${y-21}z" fill="${C.tile}"/><path d="M${x+11} ${y-38}h26" stroke="${C.tile2}" stroke-width="3" stroke-linecap="round"/>`,
 5:(x,y,C)=>[0,1,2].map(i=>`<rect x="${x+15+i*1.5}" y="${y-11-i*13}" width="${18-i*3}" height="${10}" fill="${C.vermil}"/><path d="M${x+4+i*3} ${y-10-i*13}Q${x+14} ${y-12-i*13} ${x+18+i} ${y-17-i*13}h${12-2*i}Q${x+34} ${y-12-i*13} ${x+44-i*3} ${y-10-i*13}z" fill="${C.tile}"/>`).join('')+`<path d="M${x+24} ${y-43}v-10" stroke="${C.goldLo}" stroke-width="2"/>`,
 6:(x,y,C)=>hall(x+8,y,34,C),7:(x,y,C)=>hall(x+6,y,38,C),8:(x,y,C)=>LAND[4](x,y,C),9:(x,y,C)=>LAND[5](x,y,C),10:(x,y,C)=>LAND[2](x,y,C)};
let uid=0;
// one avenue = one project: clear view = done, mist = pace by the deadline, gold cloud = still missing then
function street(x,y,w,h,done,lands,color,no,C){const id='s'+(++uid);srand(40+no*13);let t='';const base=y+h-5,hh=h*.74;
 t+=`<clipPath id="${id}"><rect x="${x}" y="${y-14}" width="${w}" height="${h+14}"/></clipPath><clipPath id="${id}g"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath>`;
 t+=`<g clip-path="url(#${id}g)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.hill3}"/>`;
 for(let i=0;i<14;i++)t+=`<ellipse cx="${f(x+i*w/13)}" cy="${f(y+h*.62)}" rx="${f(rr(40,70))}" ry="${f(h*rr(.35,.55))}" fill="${i%2?C.hill2:C.hill1}" opacity=".75"/>`;
 t+=`<rect x="${x}" y="${f(base-2)}" width="${w}" height="9" fill="${C.street}"/>`;
 let px=x+4,k=no;while(px<x+Math.min(1,lands+.05)*w){const q=R();if(q<.17){t+=pine(px+9,base,h/52,C);px+=20}else if(q<.33){t+=maple(px+11,base,h/50,C);px+=24}else{const hw=rr(30,42)*h/50;t+=house(px,base,hw,hh*rr(.86,1.04),C,color,k++);px+=hw+rr(0,4)}}

 const ps=[];for(let q=x+26;q<x+done*w-24;q+=rr(34,80))ps.push([q,base+4.5]);t+=folk(ps,h/46,C);
 t+=`</g>`;
 const X=v=>x+v*w;
 if(lands>done)t+=`<g clip-path="url(#${id}g)"><rect x="${f(X(done))}" y="${y}" width="${f((lands-done)*w)}" height="${h}" fill="${C.fog}" opacity=".66"/>${[.25,.55,.82].map((p,i)=>`<rect x="${f(X(done)+6+i*5)}" y="${f(y+h*p-2.5)}" width="${f(Math.max(0,(lands-done)*w-18-i*7))}" height="5" rx="2.5" fill="${C.white}" opacity="${C===NIGHT?.22:.6}"/>`).join('')}</g>`;
 if(lands<1){const l=X(lands),n=3,bh=h/n;const bars=[];for(let i=0;i<n;i++)bars.push([l+[7,-9,2][i],y+i*bh-(i?4:1),X(1)-l+30,bh+(i?5:2)]);t+=`<g clip-path="url(#${id}g)">${cloud(bars,C,{ins:3.5,r:12})}</g>`}
 t+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${C.edge}" stroke-width="1.6"/>`;
 t+=float(f(X(done)),y+h-1,h*.86,color,C);
 return t}
module.exports={folk,DAY,NIGHT,cloud,leafGrid,hills,pine,maple,house,float,pagoda,hall,LAND,street,srand,R,rr,f};
