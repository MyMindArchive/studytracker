// The cat who lives on the veranda of the timer, drawn after photos: ginger with a white blaze that leaves the middle, white chest, a plain back, one white foreleg and one ginger with
// a white foot, very large ears, a silver paw on his collar. node cat.cjs draws every layer into work/forge, then python3 cat.py. 0,0 of a pose is the ground under him.
const {brush}=require('./forge.cjs'),{f,INK,cr,P,sh,br,T,E}=brush;
const {kit}=require('./window.cjs'),{clip,op}=kit;
const K={o:'#d98b42',s:'#bd6c2f',b:'#c67631',l:'#eab477',d:'#96491f',w:'#f6eedd',ws:'#cfcabf',p:'#e8ab98',nose:'#dc8a72',iris:'#cfa63a',ring:'#8f8b3c',strap:'#2b2f38',tag:'#c3cace',tagd:'#87919a'};
const L=3,line=(p,w=L)=>br(p,w,INK,.5,.35);
/** The silver paw on his collar. */
const tag=(x,y,r=0)=>T(x,y,1,br([[0,-9],[0,1]],2.4,INK,1,1)+[[-7,5],[0,1.5],[7,5]].map(([a,b])=>E(a,b,5.4,5.4,INK)).join('')+E(0,12,10.5,9.4,INK)+[[-7,5],[0,1.5],[7,5]].map(([a,b])=>E(a,b,3.7,3.7,K.tag)).join('')+E(0,12,8.7,7.6,K.tag)+E(2.5,14,5.4,4.4,K.tagd),r);
const collar=(x0,y0,x1,y1,dip=9)=>br([[x0,y0],[(x0+x1)/2,(y0+y1)/2+dip],[x1,y1]],6.5,K.strap,1,1);
const ear=(s,back)=>{const m=q=>q.map(([x,y])=>[x*s,y]),edge=[[18,-49],[35,-63],[57,-77],[74,-79],[78,-64],[72,-42],[58,-20],[50,-8]];
 return sh(m([[16,-46],[35,-63],[57,-77],[74,-79],[78,-64],[72,-42],[54,-12],[34,-26]]),K.o)+(back?sh(m([[52,-70],[74,-79],[78,-64],[72,-42],[50,-12],[56,-40]]),K.s,'opacity=".6"')
  :sh(m([[29,-43],[44,-59],[59,-70],[70,-73],[72,-61],[65,-42],[52,-21],[39,-28]]),K.p)+sh(m([[29,-43],[42,-57],[51,-63],[49,-46],[45,-30],[39,-28]]),K.l)+[[[36,-30],[47,-46],[60,-62]],[[41,-28],[53,-41],[65,-51]],[[33,-36],[42,-51],[52,-61]]].map(q=>br(m(q),1.6,K.w,1,.2)).join(''))+line(m(edge),L+.3)};
const FACE=[[-22,-49],[0,-54],[22,-49],[43,-33],[51,-8],[47,14],[34,33],[17,49],[0,54],[-17,49],[-34,33],[-47,14],[-51,-8],[-43,-33]];
/** One eye. half: as he mostly looks. round: something has his attention. shut. */
const eye=(s,how,up=0)=>{const X=s*23,m=q=>q.map(([a,b])=>[X+a*s,b]);
 if(how==='shut')return line(m([[-10,6],[-4,10],[4,9.5],[12,4]]),3.2);
 if(how==='round')return E(X,2,14.6,14.6,INK)+E(X,2,12.4,12.4,K.ring)+E(X,2,11,11,K.iris)+E(X,2-up,7.4,7.8,INK)+E(X-2.6,-1.4-up,2.3,2.3,K.w)+line(m([[-14,9],[-9,-7],[2,-12.6],[12,-7],[17,-2]]),3.2);
 const top=[[-10,7.5],[-6,2.6],[1,0],[7,-1.6],[13,-2.4]],bot=[[9,8],[2,11],[-5,10.5]];
 return sh(m([...top.map(([a,b])=>[a*1.13,b-1.7]),...bot.map(([a,b])=>[a*1.1,b+1.4])]),INK)+clip(cr(m([...top,...bot]),true),`<rect x="${X-20}" y="-14" width="40" height="34" fill="${K.iris}"/>`+E(X,11,11,3,K.ring)+E(X,3,4,6.6,INK)+E(X-2,.8,1.7,1.7,K.w))+line(m([[-13,8],[-7,1.6],[1,-1.6],[8,-3.2],[16,-4.4]]),4)};
/** The front of his head. `eyes` see above, `tongue` for a treat, `whiskers` the sides that have room for them. */
const head=(x,y,z,r,{eyes='half',up=0,tongue=0,whiskers=[-1,1]}={})=>{const inner=sh(FACE,K.o)
  +sh([[-46,-8],[-34,-17],[-16,-14],[-9,2],[-14,18],[-34,19],[-45,10]],K.l)+sh([[46,-8],[34,-17],[16,-14],[9,2],[14,18],[34,19],[45,10]],K.l)+sh([[30,-46],[52,-20],[52,10],[38,30],[42,8],[40,-20]],K.s,'opacity=".5"')
  +[[-13,-52,-10,-24],[-6,-54,-5,-34],[3,-54,5,-32],[11,-52,11,-23],[-21,-48,-18,-26],[20,-48,19,-27]].map(([a,b,c,d])=>br([[a,b],[(a+c)/2+1,(b+d)/2],[c,d]],4.6,K.d,.7,.1)).join('')
  +br([[-49,14],[-39,16],[-31,20]],3,K.d,.8,.2)+br([[49,14],[39,16],[31,20]],3,K.d,.8,.2)
  // the blaze runs down on one side of the nose and opens into the muzzle; the other side of the nose stays ginger
  +sh([[-3,-37],[2,-28],[6,-14],[5,0],[7,14],[10,27],[25,28],[36,32],[20,52],[0,58],[-20,52],[-40,24],[-30,22],[-15,20],[-12,8],[-9,-4],[-6,-20]],K.w)
  +sh([[3,10],[10,12],[16,22],[15,32],[8,34],[4,26]],K.o)+[[-19,33],[-24,37],[-16,39]].map(([a,b])=>E(a,b,1.7,1.3,K.l)).join('')+sh([[-24,43],[-8,48],[8,48],[26,41],[14,54],[0,57],[-16,54]],K.ws,'opacity=".6"');
 return T(x,y,z,ear(-1)+ear(1)+clip(cr(FACE,true),inner)+line([[-49,-14],[-51,-4],[-47,14],[-34,33],[-17,49],[0,54],[17,49],[34,33],[47,14],[51,-4],[49,-14]],L+.3)+line([[-22,-49],[0,-54],[22,-49]],L)+eye(-1,eyes,up)+eye(1,eyes,up)
  +(tongue?sh([[-6,42],[6,42],[5.5,55],[0,60],[-5.5,55]],INK)+sh([[-4,42],[4,42],[3.6,54],[0,57.6],[-3.6,54]],'#dd7b72'):'')+sh([[-9.5,26],[0,24],[9.5,26],[5.5,33],[0,36.5],[-5.5,33]],INK)+sh([[-7.6,27.2],[0,25.6],[7.6,27.2],[4.4,32],[0,34.6],[-4.4,32]],K.nose)
  +line([[0,35],[0,40]],2)+line([[-12,41],[-6,44],[0,40],[6,44],[12,41]],2.3)+whiskers.map(s=>[[33,72],[37,74],[41,70]].map(([a,b],i)=>br([[s*16,33+i*4],[s*44,a-3+i*2],[s*b,a+i*8]],1.5,K.w,1,.3)).join('')).join(''),r)};
/** Only his closed lids, to lay over the open eyes for a moment. */
const lids=(x,y,z,r)=>T(x,y,z,[-1,1].map(s=>sh([[s*23-17,2],[s*23-10,-13],[s*23+8,-14],[s*23+18,-3],[s*23+12,15],[s*23-10,16]],K.l)).join('')+eye(-1,'shut')+eye(1,'shut'),r);
const nape=(x,y,z,r)=>{const F=[[-22,-49],[0,-53],[22,-49],[43,-33],[50,-8],[44,16],[26,32],[0,37],[-26,32],[-44,16],[-50,-8],[-43,-33]];
 return T(x,y,z,ear(-1,1)+ear(1,1)+body(F,K.o,sh([[-24,-60],[24,-60],[28,-10],[18,44],[-18,44],[-28,-10]],K.b,'opacity=".7"')+[[-9,-52,-8,-22],[0,-54,0,-18],[9,-52,8,-22]].map(([a,b,c,d])=>br([[a,b],[(a+c)/2,(b+d)/2],[c,d]],4.4,K.d,.8,.1)).join('')+sh([[28,-48],[54,-10],[40,24],[12,40],[36,6]],K.s,'opacity=".4"')),r)};
const tail=(pts,w=14)=>{const c=cr(pts,false,9),d=q=>'M'+q.map(a=>f(a[0])+' '+f(a[1])).join('L'),st=(q,k,x)=>`<path d="${d(q)}" fill="none" stroke="${k}" stroke-width="${x}" stroke-linecap="round" stroke-linejoin="round"/>`;return st(c,INK,w+5.6)+st(c,K.o,w)+st(c.slice(Math.round(c.length*.8)),K.b,w)};
const body=(p,k,inner)=>clip(cr(p,true),sh(p,k)+inner)+line([...cr(p,true,3),p[0]].filter((_,i)=>i%2===0),L+.4);
/** A leg or an arm without a line where it joins him, from point 0 to `n` of its edge. */
const limb=(p,k,inner,n)=>clip(cr(p,true),sh(p,k)+inner)+line(p.slice(0,n),L+.3);
const paw=(x,y,rx,ry,k=K.w,patch='')=>{const p=[[x-rx,y+2],[x-rx*.8,y-ry*.8],[x,y-ry],[x+rx*.8,y-ry*.7],[x+rx,y+2],[x+rx*.7,y+ry],[x-rx*.7,y+ry]];return clip(cr(p,true),sh(p,k)+patch)+line([p[3],p[2],p[1],p[0],p[6],p[5],p[4]])+line([[x-rx*.55,y+ry*.15],[x-rx*.5,y+ry*.85]],2)+line([[x-rx*.12,y+ry*.2],[x-rx*.1,y+ry*.9]],2)};
const floor=(x0,x1)=>op(E((x0+x1)/2,0,(x1-x0)/2,8,'#241a1c'),.32);
const LOAF=[[-38,-62],[-50,-34],[-52,-10],[-30,0],[30,1],[110,0],[146,-8],[160,-38],[148,-76],[114,-100],[72,-104],[34,-94]];
const lying=floor(-66,174)+body(LOAF,K.o,sh([[30,-110],[80,-112],[130,-104],[156,-70],[120,-74],[70,-72],[40,-60]],K.b)+sh([[60,4],[90,-24],[150,-30],[170,-20],[150,6]],K.s,'opacity=".4"')+sh([[-44,-70],[40,-70],[48,-40],[38,-8],[0,4],[-54,2],[-60,-30]],K.w)+sh([[38,-60],[50,-38],[38,-6],[16,2],[28,-24]],K.ws,'opacity=".7"'))+line([[98,-4],[84,-26],[96,-52],[122,-60]],2.6);
const SIT=[[-26,-112],[-42,-84],[-48,-40],[-46,-6],[-20,1],[40,2],[74,-2],[84,-26],[76,-58],[52,-90],[28,-112]];
const sitting=body(SIT,K.o,sh([[24,-120],[60,-100],[90,-50],[70,-46],[46,-76],[26,-96]],K.b)+sh([[60,-30],[92,-26],[60,6],[44,-4]],K.s,'opacity=".4"')+sh([[-34,-124],[26,-122],[28,-80],[16,-30],[10,4],[-54,6],[-50,-60]],K.w)+sh([[24,-100],[28,-76],[14,-24],[8,4],[-4,4],[6,-50]],K.ws,'opacity=".6"'))+line([[80,-8],[54,-8],[40,-26],[48,-52]],2.6);
/** The ginger foreleg with its faint bars and its white foot. */
const gingerLeg=limb([[14,-60],[8,-30],[6,-9],[14,-1],[30,-1],[35,-10],[32,-34],[34,-58]],K.o,br([[8,-44],[22,-42],[34,-45]],3,K.s,.5,.3)+br([[8,-32],[20,-30],[34,-33]],3,K.s,.5,.3)+sh([[0,-18],[40,-20],[42,6],[0,6]],K.w),8)+line([[17,-7],[17.5,-1.5]],2)+line([[25,-7],[25,-1.5]],2);
const whiteLeg=limb([[-34,-64],[-36,-34],[-38,-10],[-30,-1],[-12,-1],[-6,-10],[-8,-34],[-6,-62]],K.w,sh([[-44,-44],[-20,-46],[-16,-28],[-26,-20],[-44,-24]],K.l),8)+line([[-26,-7],[-26,-1.5]],2)+line([[-18,-7],[-17.5,-1.5]],2);
const cream=sh([[-44,-30],[-20,-32],[-12,-16],[-30,-8],[-46,-14]],K.l);
/** Every pose as layers from back to front: [name, drawing, how it moves (see .cat in src/index.css)] */
const RING=[[-86,-26],[-72,-56],[-34,-76],[16,-82],[62,-71],[90,-42],[92,-14],[64,0],[0,2],[-64,0]];
const asleep=()=>[['body',floor(-100,108)+body(RING,K.o,sh([[-60,-84],[20,-92],[80,-76],[96,-44],[50,-54],[0,-60],[-40,-56]],K.b)+sh([[60,-30],[100,-30],[96,4],[20,6]],K.s,'opacity=".4"'))+line([[84,-8],[58,-10],[42,-28],[48,-50]],2.6),'breath'],['head',tail([[88,-13],[52,-3],[4,-2],[-34,-6],[-60,-8]],16)+head(-40,-46,.86,-16,{eyes:'shut',whiskers:[1]})+paw(-2,-13,22,9)]];
const content=()=>[['tail',tail([[58,-10],[92,-5],[116,-20],[112,-44],[122,-62]]),'tail'],['body',floor(-62,104)+sitting+gingerLeg+whiteLeg+collar(-24,-103,24,-104)+tag(4,-90,4)+head(0,-148,1,-9,{eyes:'round',up:2.4})],['lids',lids(0,-148,1,-9),'lids']];
const POSES={loaf:()=>[['body',lying+tail([[150,-13],[120,-4],[84,-3],[58,-6]])+paw(20,-10,26,10,K.l)+paw(-32,-13,29,13,K.w,cream)+collar(-24,-56,24,-58)+tag(-4,-44,8)+head(0,-104,1,-6)],['lids',lids(0,-104,1,-6),'lids']],
 nap:asleep,sleep:asleep,
 watch:()=>[['tail',tail([[30,-9],[66,-3],[94,-10],[106,-30],[98,-48]]),'tail'],['body',floor(-68,70)+(()=>{const b=[[-30,-112],[-42,-84],[-56,-46],[-58,-14],[-40,0],[0,2],[42,0],[60,-14],[58,-46],[44,-84],[30,-112]];return body(b,K.o,sh([[-26,-124],[26,-124],[34,-70],[30,-20],[0,-6],[-30,-20],[-34,-70]],K.b)+sh([[34,-110],[60,-70],[72,-10],[44,6],[50,-40]],K.s,'opacity=".4"'))})()+line([[-54,-8],[-44,-34],[-26,-42]],2.6)+line([[54,-8],[44,-34],[26,-42]],2.6)+nape(0,-132,.94,7)+collar(-28,-104,28,-103,7)]],
 // his nose in the cup, as he does with yoghurt; here it is shaved ice
 lick:()=>[['body',floor(-50,124)+tail([[72,-9],[104,-4],[126,-16],[132,-36]])+sitting+gingerLeg+whiteLeg+collar(-34,-92,20,-108)],['head',head(-24,-126,1,30,{eyes:'shut',tongue:1,whiskers:[1]}),'lick']],
 // low on the ground, all eyes, because of the hammer
 stare:()=>[['body',lying+tail([[150,-13],[120,-4],[84,-3],[58,-6]])+paw(26,-10,26,10,K.l)+limb([[-20,-30],[-44,-24],[-66,-20],[-78,-12],[-70,-1],[-44,0],[-10,-2]],K.w,sh([[-54,-30],[-34,-32],[-30,4],[-50,4]],K.l),7)+line([[-71,-13],[-64,-10]],2)+line([[-70,-6],[-63,-5]],2)+collar(-24,-42,26,-44)+tag(6,-32,4)+head(0,-88,1.02,-3,{eyes:'round'})],['lids',lids(0,-88,1.02,-3),'lids']],
 glad:content,goal:content};
/** Where he is: x and y of the ground under him in the picture, 727 x 836, his size, and whether it is night. */
const AT={loaf:[362,800,.48],nap:[372,800,.48],glad:[378,800,.48],watch:[385,800,.48,1],lick:[220,798,.48,1],stare:[362,800,.48,1],sleep:[119,735,.52,1],goal:[378,800,.48,1]};
const layers=()=>Object.entries(AT).flatMap(([n,[x,y,z,night]])=>POSES[n]().map(([part,q,move])=>({name:`${n}-${part}`,pose:n,night:!!night,move:move??null,svg:T(x,y,z,q)})));
module.exports={POSES,AT,layers};
if(require.main===module)(async()=>{const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),D=path.join(__dirname,'work/forge/'),Q=layers();fs.writeFileSync(D+'cat.json',JSON.stringify(Q.map(({svg,...q})=>q)));
 const b=await chromium.launch();await Promise.all([1,2,3,4].map(async()=>{const p=await b.newPage({viewport:{width:727,height:836},deviceScaleFactor:2});while(Q.length){const q=Q.shift();await p.setContent(`<body style="margin:0"><svg width="727" height="836" style="display:block">${q.svg}</svg>`);await p.screenshot({path:`${D}cat-${q.name}.png`,omitBackground:true})}}));await b.close()})();
