// What falls through the air in winter and in spring: node weather.cjs. The app moves it, so no print may have snow or cherry petals in the air.
// Three sheets of snow, from far to near, each running on into itself on all four sides, and one row of petals in three inks.
const fs=require('fs'),OUT=__dirname+'/../../src/assets/kyoto/';
let z=1;const seed=n=>{z=n},R=()=>((z=(z*16807)%2147483647)/2147483647),rr=(a,b)=>a+(b-a)*R(),f=x=>Math.round(x*10)/10;
const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`;
/** One sheet: how wide and high it is before it repeats, how many flakes it has and how large they are. The widths have no common measure, so nobody sees a pattern. */
const SHEETS={far:[383,300,46,[.8,1.2]],mid:[461,360,27,[1.3,1.9]],near:[557,440,13,[2.1,2.9]]};
/** no two flakes of a sheet close together, also across its edges: a clump would come by again and again */
function places(w,h,n){const p=[],gap=.62*Math.sqrt(w*h/n),d=(a,b,s)=>{const q=Math.abs(a-b);return Math.min(q,s-q)};
 for(let i=0;p.length<n&&i<9999;i++){const q=[rr(0,w),rr(0,h)];if(p.every(a=>Math.hypot(d(a[0],q[0],w),d(a[1],q[1],h))>gap))p.push(q)}return p}
const flake=(x,y,r)=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r*rr(.86,1.1))}"/>`;
function snow(name){const [w,h,n,[a,b]]=SHEETS[name];seed(1000+w);
 return svg(w,h,`<g fill="#fdfefd">${places(w,h,n).map(([x,y])=>{const r=rr(a,b),e=r+1;
  // a flake on the edge is there twice, or half of it would be missing at the seam
  return [0,x<e?w:x>w-e?-w:0].flatMap((X,i)=>i&&!X?[]:[0,y<e?h:y>h-e?-h:0].flatMap((Y,j)=>j&&!Y?[]:[[X,Y]])).map(([X,Y])=>flake(x+X,y+Y,r)).join('')}).join('')}</g>`)}
/** A petal of a cherry is broad, with a notch at its tip. The night has mixes of its own: in those of the prints it would be lost against the gravel. */
const INKS={day:['#f6ccd4','#fbe3e4','#eeb0bd'],night:['#b98fa6','#c9a7b6','#a47a95']},EDGE={day:'#c98795',night:'#6b4f6c'};
const petals=t=>svg(72,24,INKS[t].map((k,i)=>`<path transform="translate(${i*24+12} 12)" d="M0 10C-6 7-9.500 1-7.500-4C-6-8-3-10-1.600-9.600L0-6.600L1.600-9.600C3-10 6-8 7.500-4C9.500 1 6 7 0 10Z" fill="${k}" stroke="${EDGE[t]}" stroke-width="1.200"/>`).join(''));
module.exports={SHEETS,snow,petals};
if(require.main===module){for(const n in SHEETS)fs.writeFileSync(`${OUT}snow-${n}.svg`,snow(n)+'\n');for(const t in INKS)fs.writeFileSync(`${OUT}petals-${t}.svg`,petals(t)+'\n')}
