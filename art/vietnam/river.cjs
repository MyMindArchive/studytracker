/* The river of Hoi An at night, for the timer: one great boat of lanterns, a small one behind it, and three on the quay. */
const {rng,f,blob,mix,pick,brush,water,light,lan,lotus,roof,boug,C,tree,sampan}=require('./gouache.cjs');
const NIGHT={x:-191,y:-364,w:1107,h:1200};
// `lit` lanterns burn; `big` and `small` are how much light falls from the two boats
function night(lit,big,sm){let o='';const {x:X0,y:Y0,w:WW,h:HH}=NIGHT,on=i=>i<lit?1:0;
 o+=`<g transform="translate(${X0},${Y0})">`+water(WW,HH,860,3,(x,y,q)=>pick(['#0a1730','#0f2142','#13294f','#1a3a5e','#0c1b38'],q),{op:[.45,.85]})+'</g>';
 const len=690,rot=-56,cx=356,cy=452,a=rot/57.3,at=(u,v)=>[cx+u*Math.cos(a)-v*Math.sin(a),cy+u*Math.sin(a)+v*Math.cos(a)];
 // u along the boat, v across; r, colour
 const D=[[-40,-30,44,'gold'],[-46,42,40,'org'],[46,-34,38,'red'],[42,34,46,'gold'],[-126,4,46,'red'],[118,2,42,'org'],[-10,6,30,'rose'],[-116,-58,28,'gold'],[-118,64,29,'rose'],[120,-56,27,'gold'],[118,58,28,'red'],[-196,-22,36,'org'],[-196,38,28,'gold'],[176,-28,27,'rose'],[176,34,28,'gold'],[-256,6,28,'red'],[78,-70,20,'grn']];
 const S=[[-58,0,25,'gold'],[-14,-9,29,'red'],[-16,24,20,'org'],[30,6,27,'vio'],[66,-4,18,'gold']],sx=640,sy=742,sr=-38/57.3,sat=(u,v)=>[sx+u*Math.cos(sr)-v*Math.sin(sr),sy+u*Math.sin(sr)+v*Math.cos(sr)];
 const Q=[[84,254,30,'red'],[42,336,24,'gold'],[656,430,28,'org']];
 const all=[...D.map(([u,v,r,c])=>[...at(u,v),r,c]),...S.map(([u,v,r,c])=>[...sat(u,v),r,c]),...Q];
 o+=light(cx-10,cy+20,400,['#f0a049','#c8523f'],.95*big,5,{rot:a,sq:.50});
 o+=light(cx-60,cy+110,210,['#ffc967','#e0703f'],.75*big,6,{rot:a,sq:.66});
 if(sm>0)o+=light(sx,sy,150,['#e7799b','#7b4d98'],.9*sm,7,{rot:sr});
 // glints that ride on the ripples
 {const q=rng(44);for(let i=0;i<150*big;i++){const u=(q()-.5)*820,v=(q()<.5?-1:1)*(118+150*Math.pow(q(),1.6)),[x,y]=at(u,v),l=8+20*q(),k=Math.max(.25,1-Math.abs(v)/300)*(1-Math.abs(u)/560);if(k>0)o+=`<path d="M${f(x-l)},${f(y+l*.4)}Q${f(x)},${f(y-4)} ${f(x+l)},${f(y-l*.4)}Q${f(x+2)},${f(y+4)} ${f(x-l)},${f(y+l*.4)}Z" fill="${pick(['#fff1c0','#ffd27a','#f59a55','#f08a8a'],q)}" opacity="${f(k*100)/100}"/>`}}
 {const q=rng(61);D.forEach(([u,v,r,c],i)=>{if(!big)return;for(const e of[-1,1])for(let j=0;j<5;j++){const vv=e*(128+16*j+26*q()),uu=u+(q()-.5)*46,k=Math.max(0,1-Math.pow(Math.abs(uu)/330,3)),[x,y]=at(uu,vv),l=(20+r*.5)*(1-j*.10);if(k>.1)o+=brush(x-l,y+l*.42,2*l,-.84*l,9-j*1.1,C[c][1],q,(.80-j*.13)*k*big)}})}
 // quays
 const bank=(d,e,q)=>`<path d="${d}" transform="translate(6,13)" fill="#040b1c" opacity=".65"/><path d="${d}" fill="#4b3c44"/><path d="${e}" fill="none" stroke="#d3a873" stroke-width="7" stroke-linecap="round"/><path d="${e}" fill="none" stroke="#2c2230" stroke-width="2" transform="translate(-6,-7)" opacity=".6"/>`;
 o+=bank('M-210,130C-140,150 -80,176 -20,196C50,214 108,236 122,282C130,326 96,366 60,392C30,412 0,420 -20,424C-90,440 -150,470 -210,500Z','M-210,130C-140,150 -80,176 -20,196C50,214 108,236 122,282C130,326 96,366 60,392C30,412 0,420 -20,424C-90,440 -150,470 -210,500');
 o+=bank('M930,270C870,300 800,336 745,352C690,366 640,388 622,424C612,462 640,500 690,520C760,548 860,560 930,610Z','M930,270C870,300 800,336 745,352C690,366 640,388 622,424C612,462 640,500 690,520C760,548 860,560 930,610');
 {const q=rng(8);for(let i=0;i<150;i++){const l=i<80,x=l?q()*290-200:650+q()*260,y=l?228+q()*150:386+q()*120;o+=brush(x,y,16+14*q(),-2,6,pick(['#5b4a50','#43363f','#6a5656'],q),q,.55)}}
 o+=roof(-190,250,104,90,-16,35)+roof(790,360,104,90,18,36)+tree(-86,250,26,49,1)+tree(850,540,32,50,1)+roof(-70,282,96,84,-10,31)+roof(700,420,90,80,14,33)+boug(16,262,26,45)+boug(716,398,26,46)+tree(8,400,30,47,1)+tree(728,520,34,48,1);
 // the two boats
 const load=(A,u)=>A.map(([U,V,r,c])=>`<path d="${blob(U+4,V+6,r*1.0,r*.95,rng(U+300),.04)}" fill="#160d1c" opacity=".55"/>`).join('');
 const wk=(x,y,g,l)=>{let t='';const q=rng(l);for(const e of[-1,1])for(let i=0;i<5;i++){const s=1+i*.30;t+=`<path d="M${-l*.50},${e*l*.03*s}Q${-l*.2},${e*l*.19*s} ${l*(.30-i*.05)},${e*l*.205*s}" stroke="#9fc4d2" stroke-width="${f(3.4-i*.55)}" opacity="${f(55-i*10)/100}"/>`}return `<g transform="translate(${x},${y})rotate(${g})" fill="none" stroke-linecap="round">${t}</g>`};
 o+=wk(sx,sy,-38,250)+sampan(sx,sy,-38,250,81,1,{shirt:'#4a6a9c',load:load(S)})+wk(cx,cy,rot,len)+sampan(cx,cy,rot,len,80,1,{lit:1,shirt:'#c9404a',load:`<g>`+D.map(([U,V,r,c],i)=>big?`<path d="${blob(U,V,r*1.75,r*1.5,rng(U+30),.06,14)}" fill="${C[c][2]}" opacity=".38"/><path d="${blob(U,V,r*1.35,r*1.2,rng(U+31),.06,14)}" fill="#ffb861" opacity=".42"/>`:'').join('')+'</g>'+load(D),seat:.735,hatK:.98});
 [22,23,24].forEach((i,j)=>{const[x,y,r]=all[i];o+=`<path d="M${f(x+(j==2?1:-1)*r*2.0)},${f(y+r*1.6)}L${f(x)},${f(y-r*.9)}" stroke="#a97d4c" stroke-width="4.4" stroke-linecap="round"/>`;if(on(i)>0)o+=light(x,y+8,r*2.6,[C[all[i][3]][1],C[all[i][3]][2]],.6*on(i),90+i)});
 all.map((l,i)=>[...l,i]).sort((p,q)=>p[1]-q[1]).forEach(([x,y,r,c,i])=>o+=lan(x,y-r*.16,r,c,on(i),300+i,i%3));
 [[330,120,13,'gold'],[372,150,10,'rose'],[300,160,9,'org'],[196,214,10,'rose'],[236,176,13,'gold'],[96,520,12,'org'],[62,556,9,'gold'],[112,574,9,'rose'],[60,690,14,'gold'],[104,790,10,'rose'],[30,744,10,'org'],[430,786,13,'org'],[470,752,9,'gold'],[600,590,10,'rose'],[560,622,12,'gold'],[-110,620,13,'gold'],[-64,672,10,'rose'],[-140,720,11,'org'],[-120,20,12,'org'],[-70,-30,9,'gold'],[60,-90,13,'gold'],[110,-130,10,'rose'],[250,-190,12,'org'],[420,-120,11,'gold'],[470,-160,9,'rose'],[600,-260,13,'gold'],[640,60,12,'rose'],[690,20,9,'gold'],[820,150,12,'org'],[860,110,9,'gold'],[840,690,11,'gold'],[790,-120,12,'org']].forEach(([x,y,s,c],i)=>o+=light(x,y+2,s*2.9,[C[c][1],C[c][2]],.95,900+i)+lotus(x,y,s,c,i));
 return o}
/** how much each lantern adds to the light of its boat */
const SHINE={big:[44,40,38,46,46,42,30,28,29,27,28,36,28,27,28,28,20],small:[25,29,20,27,18]};
module.exports={NIGHT,night,SHINE};
