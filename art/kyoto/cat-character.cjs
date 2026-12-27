// A draft, not used by the app: the cat as a character, in few shapes. node cat-character.cjs draws the poses into work.
const {brush}=require('./forge.cjs'),{br}=brush;
const O='#db8a40',D='#b8642b',W='#f8f0e0',S='#d9cfc2',I='#2a1c20',P='#e7a896',A='#e3b23c';
let n=0;const p=(d,k,x='')=>`<path d="${d}" fill="${k}" ${x}/>`,ln=(d,w=3,k=I)=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const g=(x,y,s,r,q,fx=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s*fx} ${s})">${q}</g>`;
/** a shape with its patches inside and its line round it */
const form=(d,k,inner='',w=3)=>{const i='v'+(++n);return `<clipPath id="${i}"><path d="${d}"/></clipPath>`+(w?`<g transform="translate(1.5 1.9)">${ln(d,w*.8)}</g>`:'')+p(d,k)+`<g clip-path="url(#${i})">${inner}</g>`+(w?ln(d,w*.72):'')};
const bl=(d,k=D,o=.95)=>`<g filter="url(#soft)" opacity="${o}">${p(d,k)}</g>`;
/** strap and the silver paw */
const collar=(d,x,y)=>ln(d,8,I)+ln(d,4.6,'#3a4a63')+`<g transform="translate(${x} ${y})">`+[[-5,-3],[0,-6],[5,-3]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="4" fill="${I}"/>`).join('')+`<ellipse cx="0" cy="3" rx="8.4" ry="7.4" fill="${I}"/>`+[[-5,-3],[0,-6],[5,-3]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="2.4" fill="#cfd6da"/>`).join('')+`<ellipse cx="0" cy="3" rx="6.4" ry="5.4" fill="#cfd6da"/></g>`;
const HEAD='M-61 6C-63 -25 -40 -44 -2 -45C38 -45 62 -26 61 5C60 30 34 44 0 44C-34 44 -60 31 -61 6Z';
const EAR='M-58 -4C-68 -34 -73 -62 -70 -78C-69 -88 -61 -91 -52 -85C-36 -76 -20 -60 -8 -42Z',EIN='M-54 -18C-61 -40 -64 -60 -62 -72C-61 -78 -57 -78 -51 -74C-40 -66 -30 -55 -22 -42Z';
const eye=(s,m)=>{const X=s*27;if(m==='shut')return ln(`M${X-13} 1C${X-7} 9 ${X+7} 9 ${X+13} 1`,4);
 // flat lids that fall towards the nose: he is not impressed
 const [l,r]=s<0?[-3.4,-.4]:[-.4,-3.4],look=m==='side'?-6:0,i='e'+(++n);
 return `<clipPath id="${i}"><path d="M${X-14} ${l}L${X+14} ${r}L${X+15} 20L${X-15} 20Z"/></clipPath><g clip-path="url(#${i})"><ellipse cx="${X}" cy="1" rx="13.5" ry="12.5" fill="${I}"/><ellipse cx="${X}" cy="1" rx="11" ry="10" fill="${A}"/><ellipse cx="${X+look}" cy="1" rx="4.6" ry="9" fill="${I}"/></g>`+ln(`M${X-15} ${l-.4}L${X+15} ${r-.4}`,4.6)};
const head=(x,y,s,r,m='flat',o={})=>g(x,y,s,r,[1,-1].map(q=>g(0,0,1,0,form(EAR,O,p(EIN,P),3.2),q)).join('')
 +form(HEAD,O,p('M-7 -35C3 -27 8 -14 7 0C6 10 9 17 20 19C38 20 54 15 68 6L68 60L-68 60L-68 8C-52 18 -36 20 -23 15C-12 10 -10 -2 -12 -14C-13 -23 -11 -30 -7 -35Z',W)
  +p('M6 -14C10 -4 6 6 5 16C12 20 26 18 34 14L30 -10Z',O)+[-24,-9,8,23].map((a,i)=>ln(`M${a} -47L${a*.86} ${-30+Math.abs(i-1.5)*1.5}`,5,D)).join('')+bl('M-40 -60C0 -50 40 -56 72 -20C60 -40 30 -44 -4 -44Z',D,.6),3.2)
 +eye(-1,m)+eye(1,m)+p('M-6.5 15.5C-2 13.5 2 13.5 6.5 15.5C5 20 2 22.5 0 22.5C-2 22.5 -5 20 -6.5 15.5Z','#c9705c')
 +(o.lick?p('M-5 27C-5 38 5 38 5 27Z','#d9776f'):'')+ln(o.happy?'M-9 26C-6 30 -1 30 0 25C1 30 6 30 9 26':'M-8 29.5C-5 27.4 -2 27 0 27.6C2 27 5 27.4 8 29.5',2.8)
 +[-1,1].map(q=>ln(`M${q*40} 20L${q*78} 14M${q*40} 26L${q*76} 29`,1.8,o.wh??'#fff8ea')).join(''));
const tail=(d,w=17)=>`<g transform="translate(1 1.4)">${ln(d,w+4.4)}</g>`+ln(d,w+4.2)+ln(d,w,O);
const shade=(x0,x1)=>`<ellipse cx="${(x0+x1)/2}" cy="0" rx="${(x1-x0)/2}" ry="7" fill="#2a1a18" opacity=".28"/>`;
const V={
 // a loaf of bread that judges you
 judge:shade(-84,132)+form('M-58 2C-84 0 -82 -24 -76 -44C-66 -74 -46 -80 -20 -86C34 -104 110 -94 126 -42C132 -18 128 2 104 2Z',O,bl('M10 -120C80 -114 134 -90 142 -40C110 -74 60 -84 0 -84Z')+p('M-90 6L-90 -60L6 -60C22 -40 20 -14 8 6Z',W))+ln('M78 0C62 -16 66 -44 92 -50')+tail('M108 -10C80 -5 50 -5 26 -8',15)+collar('M-64 -40C-44 -24 -8 -24 14 -40',-24,-19)+head(-26,-78,1,-4),
 // straight up, his back to you, and one look over the shoulder
 shoulder:shade(-56,60)+tail('M34 -10C64 -4 90 -14 92 -40C93 -54 86 -62 78 -62',15)+form('M-34 2C-60 2 -62 -20 -56 -44C-50 -74 -40 -98 -30 -122C-14 -146 26 -146 36 -118C44 -94 54 -72 58 -44C64 -18 60 2 36 2Z',O,bl('M-26 -150C40 -150 60 -90 70 -30C46 -60 30 -84 -30 -100Z'))+ln('M-34 -110C-14 -94 20 -94 38 -108',8,I)+ln('M-34 -110C-14 -94 20 -94 38 -108',4.6,'#3a4a63')+ln('M-46 -4C-38 -30 -22 -36 -12 -28')+ln('M48 -4C42 -30 26 -36 16 -28')+head(-8,-142,.94,7,'side'),
 // poured out along the boards
 melt:shade(-120,150)+tail('M132 -14C160 -12 176 -26 172 -46',15)+form('M-66 2C-92 0 -80 -48 -20 -52C40 -58 110 -62 140 -34C154 -14 146 2 124 2Z',O,bl('M0 -74C70 -80 140 -70 160 -26C110 -46 60 -44 0 -42Z')+p('M-90 6L-88 -44L-16 -40C10 -22 60 -12 100 6Z',W))+form('M70 -6C84 -14 112 -14 126 -8C134 -2 128 4 116 4L76 4C66 4 62 0 70 -6Z',W)+form('M-58 -14C-86 -18 -118 -14 -128 -8C-134 0 -126 5 -114 4L-52 4Z',W,p('M-100 -20L-78 -20L-76 10L-98 10Z',O))+head(-44,-46,.98,-15),
 // a cinnamon roll
 roll:shade(-84,86)+form('M-80 -30C-80 -66 -42 -88 4 -88C52 -88 84 -62 84 -32C84 -8 58 0 4 0C-52 0 -80 -6 -80 -30Z',O,bl('M-60 -100C20 -110 100 -90 106 -30C74 -66 20 -74 -50 -66Z'))+head(-26,-44,.88,-14,'shut',{wh:'none'})+tail('M78 -24C62 -4 10 -4 -30 -8C-46 -9 -58 -13 -66 -20',17),
 // it was not him
 thief:shade(-60,96)+tail('M70 -10C104 -6 118 -28 108 -50C102 -64 112 -76 122 -76',15)+form('M-34 2C-54 0 -50 -28 -48 -48C-46 -78 -40 -98 -26 -114C-8 -128 22 -126 34 -106C58 -80 82 -52 86 -26C88 -4 80 2 62 2Z',O,bl('M20 -140C70 -100 110 -50 100 -20C80 -60 50 -84 14 -96Z')+p('M-60 6L-54 -122L10 -120C24 -84 14 -30 -2 6Z',W))+ln('M76 -4C52 -4 44 -24 58 -44')+ln('M-8 0L-6 -34')+form('M-34 -78C-62 -76 -98 -62 -112 -50C-120 -40 -112 -32 -100 -36C-82 -44 -56 -50 -30 -48',W,p('M-84 -80L-60 -80L-58 -36L-80 -36Z',O),0)+ln('M-34 -78C-62 -76 -98 -62 -112 -50C-120 -40 -112 -32 -100 -36C-82 -44 -56 -50 -30 -48')+collar('M-28 -100C-10 -86 22 -86 38 -98',4,-80)+head(2,-134,.96,6,'flat'),
 // the slow blink: from a cat that is a kiss
 blink:shade(-56,92)+tail('M66 -10C96 -2 118 -14 116 -36',15)+form('M-34 2C-54 0 -50 -28 -48 -48C-46 -78 -40 -98 -26 -114C-8 -128 22 -126 34 -106C58 -80 82 -52 86 -26C88 -4 80 2 62 2Z',O,bl('M20 -140C70 -100 110 -50 100 -20C80 -60 50 -84 14 -96Z')+p('M-60 6L-54 -122L18 -120C32 -84 22 -30 6 6Z',W))+ln('M76 -4C52 -4 44 -24 58 -44')+ln('M-10 0L-8 -40')+collar('M-30 -100C-12 -86 20 -86 36 -98',0,-80)+head(-2,-134,.96,-5,'shut',{happy:1})};
module.exports={V};
if(require.main===module)(async()=>{const {chromium}=require('playwright');const b=await chromium.launch(),q=await b.newPage({viewport:{width:360,height:260},deviceScaleFactor:3});for(const k in V){await q.setContent(`<body style="margin:0"><svg width="360" height="260" viewBox="-160 -245 360 260"><defs><filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter></defs>${V[k]}</svg>`);await q.screenshot({path:`${__dirname}/work/cat-${k}.png`,omitBackground:true})}await b.close()})();
