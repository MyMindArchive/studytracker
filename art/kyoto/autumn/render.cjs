// Candidates for the timer on an autumn night, not in the app: node render.cjs moon:0.55 fire:0.45 ghosts:1 writes to ../work
const fs=require('fs'),{chromium}=require('playwright');
fs.mkdirSync(__dirname+'/../work',{recursive:true});(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:727,height:836},deviceScaleFactor:2});
for(const a of process.argv.slice(2)){const [n,s]=a.split(':'),d=require('./'+n+'.cjs');const v=+s;await p.setContent(`<body style="margin:0;background:#111"><svg width="727" height="836" viewBox="0 0 727 836" style="display:block">${d(v,v>=1)}</svg>`);await p.screenshot({path:`${__dirname}/../work/autumn-${n}-${s}.png`})}await b.close()})()
