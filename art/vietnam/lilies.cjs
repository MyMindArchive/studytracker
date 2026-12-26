/* The dashboard by night: water lilies that open by the light of the boats, and the shore where the words stand. */
const {rng,f,blob,mix,pick,brush,water,light,lily,leaf,sampan,palm,tree,tone}=require('./gouache.cjs');
// Measured in the same picture as the wall of the day: 1232 wide, 840 high, with more to its left and above it
const WARM=['#ffc24e','#f5914b','#ffdc92','#ec6f92'];
/** a ring of `m` flowers, every second one a little nearer to the boat. The app knows these numbers (src/lib/vietnam.ts) */
const LARGE={R:212,m:100,two:.85,fr:14.2,r0:.63,gl:.42},SMALL={R:96,m:40,two:.72,fr:13.6,r0:.36,gl:.30};
function ring({R,m,two,fr,r0,gl},open,col,s){const q=rng(s);let a='',b='',c='',d='';for(let i=0;i<m;i++){const g=(i+.5)/m*6.283-1.571,RR=R*(i%2?two:1)*(.985+.03*q()),u=Math.cos(g),v=Math.sin(g),X=u*RR,Y=v*RR;
 if(!open){d+=leaf(X,Y,fr*.74,s+i,1);continue}
 const cl=typeof col==='function'?col(q):col,w=1.6+fr*.13,cs=pick([mix(cl,'#2f6a5e',.42),mix(cl,'#2a4a6a',.38)],q),stem=`M${f(u*R*r0)},${f(v*R*r0)}Q${f(u*RR*.7-v*6)},${f(v*RR*.7+u*6)} ${f(X)},${f(Y)}`;
 a+=`<path d="${stem}" fill="none" stroke="#062330" stroke-width="${f(w)}" opacity=".35" transform="translate(2,4)"/><path d="${stem}" fill="none" stroke="${cs}" stroke-width="${f(w)}" stroke-linecap="round"/>`;b+=light(X,Y+3,fr*1.9,[cl,mix(cl,'#7a3a5a',.5)],gl,s+i*3+1);c+=lily(X,Y,fr*(.95+.14*q()),cl,s+i*7,1)}return b+d+a+c}
// all lilies of one ring in bloom; the app shows as many as there are percent
const bloom=(large,color)=>large?ring(LARGE,1,q=>pick(WARM,q),11):ring(SMALL,1,color,100);
// the leaves that wait, and the boat in the middle, laden with cut flowers
function pond(){let o=light(0,0,LARGE.R*.92,['#f0a049','#a5506a'],.75,5,{rot:-.35,sq:.6});
 {const q=rng(52);for(let i=0;i<34;i++){const u=(q()-.5)*170,v=(q()-.5)*46;o+=brush(-26+u-34,100+v+9,68,-18,13+7*q(),pick(['#0a1833','#0d1d3c'],q),q,.8)}}
 o+=ring(LARGE,0,null,11);const q=rng(8);let t='';for(let i=0;i<46;i++){const u=-92+i*2.9,v=(q()-.5)*46*(1-Math.pow(u/120,2));t+=lily(u,v,9.5+3*q(),pick(WARM,q),300+i,1)}
 return o+sampan(-2,-34,-20,262,61,1,{lit:1,shirt:'#c9404a',load:t})}
const berth=i=>ring(SMALL,0,null,100+i*50),crew=i=>sampan(0,0,[-24,152,-36,20,-22][i],92,70+i,1,{shirt:['#d8323c','#f2efe4','#7a5ab0','#2f8a86','#f0a030'][i],hatK:1.05});
// the water under all of it
const DEEP={x:-368,y:-500,w:1600,h:1340};
function deep(){let o=`<g transform="translate(${DEEP.x},${DEEP.y})">`+water(DEEP.w,DEEP.h,1250,3,(x,y,q)=>pick(['#0a1833','#0f2244','#13294f','#1a3a5e'],q),{op:[.5,.9]})+'</g>';const q=rng(31);
 [[772,520],[720,556],[1204,500],[1190,44],[1216,90],[262,792],[24,560],[496,566],[742,792],[986,556],[1010,592],[498,784],[1214,560],[782,28],[-120,570],[-60,790],[-250,640],[900,-60],[1100,-140],[960,-260],[1180,-330]].forEach(([x,y],i)=>{for(let k=0;k<4;k++)o+=leaf(x+(q()-.5)*52,y+(q()-.5)*36,7+9*q(),90+i*5+k,1);if(i%3==0)o+=lily(x+10,y-14,9,WARM[i%4],700+i,1)});return o}
// the shore runs down on the right of the words and back under them; land is the page itself
const SHORE={x:-420,y:-700,w:1290,h:1330};
function shore(){const v=y=>750+9*Math.sin(y/31)+5*Math.sin(y/17+1)+3*Math.sin(y/7.3),h=x=>516+5*Math.sin(x/37)+4*Math.sin(x/19+2)+2*Math.sin(x/8.1);let P=[];for(let y=-720;y<=488;y+=8)P.push([v(y),y]);P.push([744,500],[730,512]);for(let x=712;x>=-440;x-=8)P.push([x,h(x)]);const edge='M'+P.map(p=>f(p[0])+','+f(p[1])).join('L');let o='';
 for(const[c,w,op]of[['#28527a',58,.55],['#3a6a8c',30,.7],['#8fb0c4',12,1]])o+=`<path d="${edge}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${op}" stroke-linejoin="round"/>`;
 o+=`<path d="${edge}V-720Z" fill="#202e4e"/><path d="${edge}" fill="none" stroke="#3b4a70" stroke-width="9" transform="translate(-9,-9)" opacity=".9"/>`;
 for(const[a,w,op]of[[26,3,.55],[48,2.2,.35]])o+=`<path d="${edge}" fill="none" stroke="#7fa3ba" stroke-width="${w}" stroke-dasharray="70 34 26 46" stroke-linecap="round" opacity="${op}" transform="translate(${a*.62},${a*.62})"/>`;
 // a jetty, grass at the water's edge and a palm: nobody cuts a shore with a ruler
 {const q=rng(77),T=tone(1);let t='';for(let i=0;i<9;i++)t+=`<rect x="${f(226+q()*3)}" y="${f(507+i*11.5)}" width="44" height="10" fill="#062330" opacity=".4"/>`;for(let i=0;i<9;i++)t+=brush(224+q()*3,501+i*11.5,43,(q()-.5)*2,9.6,T(pick(['#b98a58','#a67747','#caa06d'],q),60),q,1,0);t+=`<path d="M231,492V602M262,492V602" stroke="${T('#7a5230',60)}" stroke-width="3" opacity=".7"/>`;for(const[x,y]of[[226,560],[269,560],[226,602],[269,602]])t+=`<circle cx="${x}" cy="${y}" r="5" fill="${T('#5a3a24',62)}"/><circle cx="${x-1}" cy="${y-1}" r="2.6" fill="${T('#d8b07a',66)}"/>`;o+=t;
  for(const[x,y]of[[40,517],[94,524],[330,512],[392,517],[560,522],[-90,516],[-240,520],[748,206],[744,318],[754,92],[750,-90],[746,-240],[752,-300],[748,-480]])o+=tree(x,y+3,8+q()*6,x+y+900,1)}
 // the land itself is the page: only a rim of it is drawn
 return `<mask id="rim"><rect x="-440" y="-720" width="1330" height="1370" fill="#fff"/><path d="${edge}V-740H-460V-720Z" transform="translate(-48,-48)" fill="#000"/></mask><g mask="url(#rim)">${o}</g>`+palm(784,516,58,6,1,12)}
module.exports={WARM,LARGE,SMALL,bloom,pond,berth,crew,DEEP,deep,SHORE,shore};
