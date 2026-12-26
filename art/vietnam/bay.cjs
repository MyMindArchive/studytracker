/* The bay by night: basket boats for the sessions that wait, the small boat of today, the menu and the page. */
const {rng,f,blob,mix,pick,person,brush,water,light,lily,palm,lan,sampan,tone,SH,shO}=require('./gouache.cjs');
// a round basket boat from above; `over` lies on the beach to dry
function thung(x,y,R,s,n,{rot=0,cargo=null,who=null,lamp=0,over=0}={}){const q=rng(s),T=tone(n);let t=`<path d="${blob(x+R*.16,y+R*.26,R*1.02,R,q,.03,18)}" fill="${SH(n)}" opacity="${shO(n)+.06}"/><path d="${blob(x,y,R,R,q,.022,18)}" fill="${T(over?'#a5713f':'#8a5a34',66)}"/>`;
 if(over){t+=`<path d="${blob(x-1,y-2,R*.92,R*.92,q,.03,18)}" fill="${T('#bf8b50',66)}"/><path d="${blob(x-R*.2,y-R*.24,R*.52,R*.5,q,.06,14)}" fill="${T('#d9ab6c',66)}"/>`}
 else t+=`<path d="${blob(x-1,y-1,R*.94,R*.94,q,.02,18)}" fill="${T('#e0b06c',70)}"/><path d="${blob(x,y,R*.83,R*.83,q,.02,18)}" fill="${T('#5e3b2c',72)}"/><path d="${blob(x+R*.05,y+R*.07,R*.7,R*.7,q,.03,18)}" fill="${T('#a8743f',62)}"/>`;
 // the weave runs two ways
 const id=`c${s}${n}`,rr=R*(over?.9:.76);t+=`<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${rr}"/></clipPath><g clip-path="url(#${id})" stroke="${T(over?'#8a5a34':'#7a4e2e',66)}" stroke-width="${f(R*.045)}" opacity=".75">${Array.from({length:13},(_,k)=>{const d=(k-6)*R*.17;return `<path d="M${f(x+d-R)},${f(y-R)}L${f(x+d+R)},${f(y+R)}M${f(x+d+R)},${f(y-R)}L${f(x+d-R)},${f(y+R)}"/>`}).join('')}</g>`;
 if(!over)for(let k=0;k<9;k++){const a=k*.698+q()*.05;t+=`<path d="M${f(x+Math.cos(a)*R*.86)},${f(y+Math.sin(a)*R*.86)}L${f(x+Math.cos(a)*R*.99)},${f(y+Math.sin(a)*R*.99)}" stroke="${T('#7a4e2e',70)}" stroke-width="${f(R*.07)}" stroke-linecap="round"/>`}
 if(over)return t;
 if(cargo==='net'){for(let k=0;k<26;k++){const a=q()*6.283,d=Math.sqrt(q())*R*.36;t+=`<path d="M${f(x+Math.cos(a)*d-9)},${f(y+R*.2+Math.sin(a)*d*.8)}q9,${f(-9+18*q())} 18,0" stroke="${T(pick(['#3f9a94','#6fc0b4','#2c756f'],q),76)}" stroke-width="2.2" fill="none"/>`}for(let k=0;k<6;k++)t+=`<circle cx="${f(x-R*.3+q()*R*.6)}" cy="${f(y+q()*R*.4)}" r="3.4" fill="${T('#f07a3c',82)}"/>`}
 if(cargo==='fish')for(let k=0;k<12;k++){const X=x-R*.3+q()*R*.55,Y=y+R*.02+q()*R*.4,a=q()*180;t+=`<g transform="translate(${f(X)},${f(Y)})rotate(${f(a)})"><path d="M-9,0Q0,-5.4 8,0L13,-4V4L8,0Q0,5.4 -9,0Z" fill="${T(pick(['#cfe0e6','#9fbecb','#e8f0ee'],q),78)}"/><circle cx="-5.6" cy="-.6" r=".9" fill="#24324a"/></g>`}
 if(cargo==='bag'){t+=`<path d="${blob(x+R*.02,y+R*.22,R*.34,R*.28,q,.06,12)}" fill="${T('#d2473e',76)}"/><path d="${blob(x-R*.03,y+R*.16,R*.22,R*.16,q,.08,12)}" fill="${T('#ee7a62',76)}"/>`}
 if(who){const g=rot/57.3,px=x+Math.cos(g)*R*.42,py=y+Math.sin(g)*R*.42,ax=x+Math.cos(g)*R*1.75,ay=y+Math.sin(g)*R*1.75;t+=`<path d="M${f(px)},${f(py)}L${f(ax)},${f(ay)}" stroke="${n?'#b98a58':'#8a5b34'}" stroke-width="4" stroke-linecap="round"/><path d="${blob(ax,ay,R*.24,R*.1,q,.04,10,g)}" fill="${n?'#b98a58':'#8a5b34'}"/>`+person(f(px),f(py),rot,R/52,n,s+9,who,1)}
 if(lamp){const lx=x-R*.62,ly=y-R*.5;t+=`<circle cx="${f(lx)}" cy="${f(ly)}" r="${R*.17}" fill="#e9a04a"/><circle cx="${f(lx)}" cy="${f(ly)}" r="${R*.1}" fill="#fff6cf"/>`}
 return t}
// the land above, the sea under it; drawn 1232 wide with 368 more to its left
const BAY={x:-368,y:0,w:1600,h:600};
function bay(){const {x:X,w:W,h:H}=BAY,R=X+W,EDGE='M-388,130C-300,112 -220,146 -130,134C-90,128 -60,136 -20,128C60,104 130,140 220,126C320,110 380,146 480,132C580,118 650,150 760,134C850,120 930,152 1030,132C1110,116 1180,140 1260,118',LAND=EDGE+'V-20H-388Z';let o=`<rect x="${X-9}" y="-9" width="${W+18}" height="${H+18}" fill="#0a1833"/><g transform="translate(${X},0)">`;
 o+=water(W,H,560,3,(x,y,q)=>y<110?null:y<230?pick(['#1c4260','#17375a','#245070'],q):pick(['#0a1833','#0f2244','#13294f','#1a3a5e'],q),{sl:.14,op:[.5,.9]})+'</g>';
 o+=`<path d="${EDGE}" fill="none" stroke="#28527a" stroke-width="66" opacity=".6"/><path d="${EDGE}" fill="none" stroke="#3f7090" stroke-width="34" opacity=".75"/><path d="${EDGE}" fill="none" stroke="#9db9c9" stroke-width="15"/><path d="${LAND}" fill="#202e4e"/>`;
 {const q=rng(9);let t='';for(let i=0;i<260;i++)t+=brush(X+q()*W-60,q()*150-10,70+90*q(),-4+4*q(),8+12*q(),pick(['#23325a','#1d2a49','#283758'],q),q,.55);o+=`<clipPath id="ld"><path d="${LAND}" transform="translate(0,-8)"/></clipPath><g clip-path="url(#ld)">${t}</g><path d="${EDGE}" fill="none" stroke="#3b4a70" stroke-width="13" transform="translate(0,-12)" opacity=".9"/>`}
 for(const[a,w,op]of[[34,3.6,.6],[62,2.8,.42],[96,2.2,.28]])o+=`<path d="${EDGE}" fill="none" stroke="#7fa3ba" stroke-width="${w}" stroke-dasharray="86 40 30 54" stroke-linecap="round" opacity="${op}" transform="translate(${a*.4},${a})"/>`;
 // boats that already found their task, turned over to dry
 [[958,64,37],[1036,58,34],[1110,68,38]].forEach(([x,y,r],i)=>o+=thung(x,y,r,200+i,1,{over:1}));
 return o+light(884,76,46,['#ffc05c','#a5583f'],.7,9,{rot:0})+person(872,72,-60,1.05,1,44,'#f0a030',0)+'<circle cx="892" cy="62" r="7" fill="#e9a04a"/><circle cx="892" cy="62" r="4" fill="#fff6cf"/>'+palm(1262,628,200,9,1,6,3.1,4.75)}
// a boat with its lamp and the light it throws, for a session that has no task yet
const LOAD=[{rot:24,cargo:'net',who:'#2468a8'},{rot:205,cargo:'fish',who:'#d8323c'},{rot:160,cargo:'bag',who:'#f0a030'}];
function basketBoat(i){const R=110;let o=light(-R*.4,0,R*2.1,['#ffc05c','#a5583f'],1,60+i,{rot:-.14,sq:.62});for(const[k,op]of[[1.16,.8],[1.36,.5],[1.6,.3]])o+=`<path d="M${f(-R*k)},${f(R*.3*k)}A${f(R*k)},${f(R*k)} 0 0 0 ${f(R*.62*k)},${f(R*.80*k)}M${f(R*.3*k)},${f(-R*k*.96)}A${f(R*k)},${f(R*k)} 0 0 1 ${f(R*k)},${f(-R*.1*k)}" fill="none" stroke="#f0c27a" stroke-width="3" stroke-linecap="round" opacity="${op*.6}"/>`;return o+`<g transform="scale(${R/52})">`+thung(0,0,52,20+i,1,{...LOAD[i],lamp:1})+'</g>'}
// the boat of today: `k` of its eight lanterns are lit, and `glow` is the light on the water
function boatOfToday(k,glow){const n=1;const S=[[-104,0],[-70,-15],[-68,17],[-32,-17],[-30,16],[6,-17],[8,17],[42,0]],rt=-64/57.3,cx=88,cy=146;const at=([a,b])=>[cx+a*Math.cos(rt)-b*Math.sin(rt),cy+a*Math.sin(rt)+b*Math.cos(rt)];
 let o=water(208,290,130,3,(x,y,q)=>pick(n?['#0a1730','#0f2142','#13294f']:['#0e3d56','#134a64','#0b3550'],q),{op:[.35,.75]});
 if(n)o+=light(cx-14,cy+42,104,['#f0a049','#a5506a'],.95*glow,3,{rot:rt,sq:.6});
 for(const e of[-1,1])for(let i=0;i<4;i++)o+=`<g transform="translate(${cx},${cy})rotate(-64)"><path d="M-140,${e*7*(1+i*.3)}Q-60,${e*50*(1+i*.3)} ${70-i*14},${e*54*(1+i*.3)}" stroke="${n?'#9fc4d2':'#bfe6ea'}" stroke-width="${2.6-i*.4}" fill="none" stroke-linecap="round" opacity="${.5-i*.1}"/></g>`;
 o+=sampan(cx,cy,-64,268,5,n,{shirt:'#d8323c',seat:.70,ol:.60,lit:1});const cols=['red','gold','org','rose','gold','red','grn','vio'];
 S.map((s,i)=>[...at(s),i]).sort((a,b)=>a[1]-b[1]).forEach(([x,y,i])=>{o+=lan(x,y-3,18,cols[i],i<k?1:0,30+i,i%3)});
 return o}
const strokes=(W,H,N,s)=>{const q=rng(s);let t='';for(let i=0;i<N;i++)t+=brush(q()*W-60,q()*H,70+110*q(),-8+5*q(),9+15*q(),pick(['#23325a','#1d2a49','#283758'],q),q,.45);return t};
const frond=()=>palm(1262,936,268,5,1,6,3.05,4.8);
const menu=(W,H)=>water(W,H,520,6,(x,y,q)=>pick(['#0a1730','#0f2142','#0a1833'],q),{op:[.3,.65]});
module.exports={BAY,bay,basketBoat,boatOfToday,strokes,frond,menu};
