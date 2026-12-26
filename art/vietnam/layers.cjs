/* Draws every layer of the Vietnam skin into a folder of raw pictures; press.py makes the files of the app from them. See README.md. */
const {chromium}=require('playwright');const fs=require('fs');const G=require('./gouache.cjs');
const Day=require('./bicycle.cjs'),Night=require('./river.cjs'),Street=require('./street.cjs'),Road=require('./road.cjs'),Lilies=require('./lilies.cjs'),Bay=require('./bay.cjs');
const OUT=process.env.RAW||'/tmp/vietnam-raw';const only=process.argv.slice(2);const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const box=(x,y,w,h)=>({x,y,w,h});
// name: [box, pixels per unit, how far the edges wobble, the drawing]. Pictures of one box share the grain of the paper that press.py lays over them
const J={},add=(name,b,k,wobble,draw)=>{J[name]=[b,k,wobble,draw]};
for(const n of seq(0,25))add(`timer-day-${n}`,Day.DAY,1.6,2.8,()=>Day.day(n));
add('timer-night-out',Night.NIGHT,1.6,3.2,()=>Night.night(0,0,0));add('timer-night-big',Night.NIGHT,1.6,3.2,()=>Night.night(0,1,0));
for(const n of seq(0,25))add(`timer-night-${n}`,Night.NIGHT,1.6,3.2,()=>Night.night(n,1,1));
const DOOR=box(712,-80,530,920);for(const n of seq(0,100))add(`door-${n}`,DOOR,1.5,2.6,()=>Street.door(n));
add('wall',box(-368,-460,1600,1300),1,2.6,Street.wall);add('ground',box(0,628,1600,212),1.5,2.6,Street.ground);add('lime',box(0,0,130,624),1.5,2.2,()=>Street.limeEdge(624));
// the bicycles are drawn three times as large as they stand on the page
const BIKE=box(-20,150,790,664);for(const i of seq(0,4))add(`bike-${i}`,BIKE,.56,2.6,()=>Street.bike(0,i,0));
for(const k of seq(0,3))for(const n of seq(0,10))for(const c of['black','white'])add(`bunch-${k}-${n}-${c}`,BIKE,.56,2.6,()=>Street.bike(k,1,n,c==='black'?'#000000':'#ffffff'));
add('field',box(0,0,1600,600),1.4,2.8,Street.field);for(const i of seq(0,2))add(`bucket-${i}`,box(-150,-338,420,366),1.8,2.8,()=>Street.bucket(i));
for(const n of seq(0,8))add(`today-day-${n}`,box(0,0,208,290),1.8,2.2,()=>Street.basket(n));
add('today-night-out',box(0,0,208,290),1.8,2.8,()=>Bay.boatOfToday(0,0));for(const n of seq(0,8))add(`today-night-${n}`,box(0,0,208,290),1.8,2.8,()=>Bay.boatOfToday(n,1));
add('menu-day',box(0,0,400,1200),1,3.2,()=>Street.menu(400,1200));add('menu-night',box(0,0,400,1200),1,3.2,()=>Bay.menu(400,1200));
add('page-day',box(0,0,1600,1000),1,3.2,()=>Street.plain(1600,1000,330,4));add('page-night',box(0,0,1600,1000),1,3.2,()=>Bay.strokes(1600,1000,460,4));
add('corner-day',box(812,470,420,430),1.2,3.2,Street.paper);add('corner-night',box(980,650,252,250),1.3,3.2,Bay.frond);
for(const n of[0,1])add(`pass-${n?'night':'day'}`,Road.PASS,1.4,2,()=>Road.pass(n));
for(const i of seq(0,4))for(const n of[0,1])add(`rider-${i}-${n?'night':'day'}`,box(-126,-184,218,212),1.8,1.6,()=>Road.rider(i,n));add('beam',box(-4,-40,270,80),1.5,2,Road.beam);
add('deep',Lilies.DEEP,1,3.2,Lilies.deep);add('shore',Lilies.SHORE,1.5,3.2,Lilies.shore);
const POND=box(-262,-262,524,524),BERTH=box(-132,-132,264,264);add('pond',POND,1.4,3.2,Lilies.pond);add('bloom',POND,1.4,3.2,()=>Lilies.bloom(1));
for(const i of seq(0,4)){add(`berth-${i}`,BERTH,1.5,3.2,()=>Lilies.berth(i));add(`crew-${i}`,box(-66,-66,132,132),1.7,3.2,()=>Lilies.crew(i))}for(const c of['black','white'])add(`lilies-${c}`,BERTH,1.5,3.2,()=>Lilies.bloom(0,c==='black'?'#000000':'#ffffff'));
add('bay',Bay.BAY,1.4,2.8,Bay.bay);for(const i of seq(0,2))add(`boat-${i}`,box(-310,-190,560,390),1.25,2.8,()=>Bay.basketBoat(i));

const svg=({x,y,w,h},defs,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
const area=({x,y,w,h})=>`filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"`;
const picture=(b,wobble,body)=>svg(b,`<filter id="edge" ${area({x:b.x-6,y:b.y-6,w:b.w+12,h:b.h+12})}><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="${wobble}"/></filter>`,`<g filter="url(#edge)">${body}</g>`);
// the two grains of the paper: the long marks of a dry brush, and the fine tooth
const dry=(w,h)=>svg(box(0,0,w,h),`<filter id="dry" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".025 .32" numOctaves="4" seed="5"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  2.6 0 0 0 -1.05"/></filter>`,`<rect x="${-w*.3}" y="${-h*.6}" width="${w*1.6}" height="${h*2.2}" filter="url(#dry)" transform="rotate(-8 ${w/2} ${h/2})"/>`);
const tooth=(w,h)=>svg(box(0,0,w,h),`<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="8"/><feColorMatrix values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1"/></filter>`,`<rect width="${w}" height="${h}" filter="url(#t)"/>`);
async function shoot(b,file,w,h,k,src){const p=await b.newPage({viewport:{width:Math.ceil(w),height:Math.ceil(h)},deviceScaleFactor:k});await p.setContent(`<body style="margin:0;background:none"><img style="display:block" src="data:image/svg+xml;base64,${Buffer.from(src).toString('base64')}">`);await p.waitForFunction(()=>document.images[0].complete&&document.images[0].naturalWidth>0);await p.waitForTimeout(120);await p.screenshot({path:`${OUT}/${file}.png`,omitBackground:true});await p.close()}
(async()=>{fs.mkdirSync(OUT,{recursive:true});const names=Object.keys(J).filter(n=>!only.length||only.some(o=>o.endsWith('*')?n.startsWith(o.slice(0,-1)):n===o));
 const meta={};for(const n in J){const[{x,y,w,h},k]=J[n];meta[n]={x,y,w,h,k}}fs.writeFileSync(`${OUT}/layers.json`,JSON.stringify(meta));
 const grains=[...new Set(Object.values(J).map(([{w,h},k])=>`${w} ${h} ${k}`))].filter(g=>!only.length||names.some(n=>`${J[n][0].w} ${J[n][0].h} ${J[n][1]}`===g));
 const work=[...names.map(n=>b=>{const[a,k,wob,draw]=J[n];G.resetIds();return shoot(b,n,a.w,a.h,k,picture(a,wob,draw()))}),...grains.flatMap(g=>{const[w,h,k]=g.split(' ').map(Number);return[b=>shoot(b,`grain-dry-${w}-${h}`,w,h,k,dry(w,h)),b=>shoot(b,`grain-tooth-${w}-${h}`,w,h,k,tooth(w,h))]})];
 await Promise.all(seq(1,4).map(async()=>{const b=await chromium.launch();while(work.length)await work.shift()(b);await b.close()}));console.log(names.length,'layers')})();
