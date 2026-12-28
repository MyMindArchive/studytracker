/** The timer on an autumn night, every other evening: the parade of a hundred ghosts. They come out of the dark and climb to a small shrine, one place on with
 *  every step of the session, while the smith and the fox spirit watch from a straw mat. Drawn in parts, because the app moves them: see "The parade" in README.md. */
const fs=require('fs'),path=require('path');
const {W,H,R,rr,seed,INK,sh,po,br,T,E,g,op,sky,halo,lamp,leaf,plume,blend,mix,cl,heKneel,sheKneel,CAPLIGHT,cr,inSpring}=require('./autumn/common.cjs');
const eye=(x,y,R0)=>{const r=R0*.8;return sh([[x-r*1.35,y+r*.1],[x-r*.6,y-r*.75],[x+r*.5,y-r*.75],[x+r*1.35,y],[x+r*.5,y+r*.75],[x-r*.6,y+r*.75]],'#e9e2cb')+E(x-r*.25,y,r*.5,r*.62,INK)+br([[x-r*1.5,y+r*.1],[x-r*.6,y-r*.85],[x+r*.5,y-r*.85],[x+r*1.5,y-r*.1]],2.6,INK,.4,.3)};
const foot=(x,l=10)=>sh([[x-l,1],[x-l*.8,-4],[x+3,-5],[x+4,1]],'#1d2f42');
const light=(x,y,z=1)=>br([[x+22,y+16],[x,y-10]],3,'#7a5a47',1,1)+br([[x,y-10],[x,y]],1.6,INK,1,1)+lamp(x,y+13*z,11*z,1,{hr:3.6,halo:.42});
/** Each stands on 0,0, walks to the left and is about a hundred high. */
const SOFT='#1d2f42';
const G=[
 // an old paper lantern that came to life
 ()=>halo(0,-58,92,'#f0b25a',.5)+foot(-6)+foot(12)+br([[-6,-4],[-5,-18]],4,INK,1,1)+br([[12,-4],[8,-18]],4,INK,1,1)+sh([[-24,-16],[-34,-40],[-36,-66],[-26,-92],[0,-100],[26,-92],[36,-66],[34,-40],[24,-16],[0,-12]],SOFT)+sh([[-22,-18],[-31,-40],[-33,-66],[-24,-90],[0,-97],[24,-90],[33,-66],[31,-40],[22,-18],[0,-15]],'#eeb560')+sh([[-18,-20],[-26,-44],[-26,-66],[-18,-88],[0,-94],[4,-60],[0,-18]],'#f8e3b0')+[-84,-72,-60,-30].map(y=>br([[-32,y],[0,y+4],[32,y]],1.5,'#a8672f',.8,.8)).join('')+po([[-17,-98],[17,-98],[14,-108],[-14,-108]],SOFT)+sh([[-31,-42],[-10,-37],[16,-42],[10,-28],[-8,-24],[-25,-31]],SOFT)+sh([[-16,-33],[-6,-33],[-9,-14],[-17,-4],[-23,-8],[-19,-20]],'#a4473a')+eye(-10,-64,10),
 // the umbrella on one leg
 ()=>br([[2,-20],[0,-3]],8,INK,1,1)+br([[2,-22],[0,-5]],5,'#c0a189',1,1)+po([[-13,-4],[13,-4],[13,0],[-13,0]],'#6a5450')+po([[-8,0],[-4,0],[-4,6],[-8,6]],SOFT)+po([[4,0],[8,0],[8,6],[4,6]],SOFT)+sh([[0,-122],[14,-84],[30,-34],[24,-22],[12,-27],[0,-20],[-12,-27],[-24,-22],[-30,-34],[-14,-84]],SOFT)+sh([[0,-117],[12,-84],[27,-34],[23,-26],[12,-31],[0,-24],[-12,-31],[-23,-26],[-27,-34],[-12,-84]],'#8e4336')+sh([[0,-117],[4,-84],[8,-30],[0,-24],[-12,-31],[-23,-26],[-27,-34],[-12,-84]],'#a85844')+br([[0,-114],[-6,-70],[-12,-32]],1.5)+br([[0,-114],[8,-70],[13,-32]],1.5)+br([[0,-126],[0,-112]],4,INK,1,1)+eye(-6,-62,9)+sh([[-16,-44],[-6,-42],[8,-44],[2,-36],[-10,-36]],SOFT)+sh([[-10,-39],[-2,-39],[-6,-20],[-13,-14],[-16,-22]],'#c56a58')+br([[18,-56],[36,-62],[34,-74]],4,'#c0a189',.9,.8)+light(38,-84,.9),
 // the young monk with one eye, who carries bean curd
 ()=>foot(-8)+foot(14)+sh([[-12,-70],[-22,-40],[-26,-6],[0,-2],[28,-6],[22,-40],[14,-70]],SOFT)+sh([[-10,-68],[-19.5,-40],[-23,-8],[0,-5],[25,-8],[19.5,-40],[12,-68]],'#5f7f92')+sh([[4,-66],[12,-40],[14,-7],[25,-8],[19.5,-40],[12,-68]],'#456679')+sh([[-10,-68],[0,-54],[12,-68],[4,-72],[-4,-72]],'#dcd9c6')+sh([[-22,-92],[-16,-110],[2,-116],[20,-108],[24,-90],[16,-74],[0,-69],[-15,-75]],SOFT)+sh([[-19.5,-92],[-14,-108],[2,-113],[18,-106],[21.5,-90],[14,-76],[0,-71.5],[-13,-77]],'#c9ab8c')+eye(-5,-93,8)+br([[-12,-79],[-6,-77],[2,-79]],1.6,INK,.5,.5)+br([[8,-60],[-6,-46],[-24,-48]],9,'#5f7f92',1,1)+br([[8,-55],[-6,-41],[-22,-43]],1.6)+po([[-46,-48],[-18,-48],[-21,-43],[-43,-43]],'#8e4336')+po([[-41,-60],[-23,-60],[-23,-48],[-41,-48]],'#e4e3d6')+po([[-38,-60],[-32,-60],[-32,-55],[-38,-55]],'#a4473a'),
 // a tea kettle that is also a badger
 ()=>[-22,-8,10,24].map(x=>br([[x,-22],[x-2,-2]],8,'#4a3b41',1,1)).join('')+sh([[36,-34],[58,-46],[66,-30],[52,-16],[36,-20]],'#6a5450')+br([[50,-42],[56,-20]],4,INK,.5,.5)+sh([[-36,-24],[-40,-44],[-26,-64],[0,-70],[28,-64],[40,-44],[36,-24],[16,-14],[-18,-14]],SOFT)+sh([[-33,-26],[-37,-44],[-24,-61],[0,-67],[26,-61],[37,-44],[33,-26],[14,-17],[-16,-17]],'#41566a')+br([[-28,-54],[0,-62],[26,-56]],3.4,'#7f98a8',.3,.3)+br([[-34,-38],[0,-33],[35,-38]],2,'#22344a',.8,.8)+br([[-18,-66],[-14,-92],[16,-92],[20,-66]],4.4,INK,1,1)+E(0,-69,10,3.4,'#22344a')+E(0,-74,4,3.4,'#22344a')+sh([[-32,-48],[-48,-58],[-62,-46],[-70,-36],[-58,-28],[-38,-30]],SOFT)+sh([[-34,-46],[-48,-55],[-60,-45],[-67,-37],[-57,-31],[-39,-33]],'#8a6a55')+sh([[-46,-54],[-44,-66],[-36,-56]],'#4a3b41')+sh([[-58,-44],[-48,-48],[-44,-40],[-52,-36]],SOFT)+E(-52,-43,2,2,'#e9e2cb')+E(-68,-37,3,2.6,INK),
 // a lute that wears a robe
 ()=>foot(-10)+foot(12)+sh([[-12,-62],[-24,-34],[-28,-4],[0,-1],[30,-4],[24,-36],[12,-62]],SOFT)+sh([[-10,-60],[-21,-34],[-25,-7],[0,-4],[27,-7],[21,-36],[10,-60]],'#6b5a78')+sh([[2,-56],[12,-32],[14,-6],[27,-7],[21,-36],[10,-60]],'#50455f')+po([[-22,-42],[21,-42],[23,-33],[-23,-33]],'#c9a55f')+br([[2,-118],[14,-146]],8,INK,1,1)+br([[2,-118],[14,-146]],4.6,'#6a5450',1,1)+br([[13,-144],[24,-138]],6,INK,1,.9)+sh([[0,-120],[14,-100],[20,-78],[10,-60],[-6,-58],[-20,-66],[-20,-86],[-10,-106]],SOFT)+sh([[0,-116],[11,-99],[17,-78],[8,-63],[-6,-61],[-17,-68],[-17,-86],[-8,-104]],'#a67a58')+br([[2,-114],[0,-66]],1.1,'#e8dab2',1,1)+br([[5,-112],[6,-67]],1.1,'#e8dab2',1,1)+br([[-15,-86],[-6,-83]],2.4,INK,.6,.6)+br([[-12,-74],[-5,-73]],2,INK,.5,.5)+br([[4,-50],[-14,-46],[-26,-54]],9,'#6b5a78',1,1)+light(-34,-70,.95),
 // the river child, with water in the dish on its head
 ()=>foot(-10,14)+foot(12,14)+br([[-8,-22],[-10,-4]],7,'#4d7566',1,1)+br([[10,-22],[12,-4]],7,'#4d7566',1,1)+sh([[10,-66],[32,-58],[36,-36],[24,-18],[8,-18]],SOFT)+sh([[12,-63],[29,-56],[33,-37],[23,-21],[10,-21]],'#5f5a48')+sh([[-14,-64],[-22,-40],[-16,-18],[6,-14],[18,-22],[18,-60]],SOFT)+sh([[-12,-62],[-19.5,-40],[-14,-20],[5,-17],[15,-24],[15,-58]],'#6d957d')+sh([[-12,-58],[-19,-40],[-14,-21],[-2,-19],[-4,-54]],'#a9bb97')+sh([[-24,-82],[-16,-98],[4,-102],[20,-92],[20,-72],[2,-62],[-16,-68]],SOFT)+sh([[-21.5,-82],[-14,-95.5],[4,-99.5],[17.5,-91],[17.5,-73],[2,-64.5],[-14,-70]],'#6d957d')+sh([[-30,-76],[-20,-84],[-10,-78],[-14,-69],[-24,-69]],'#c9a55f')+eye(-8,-87,5)+[[-18,-98],[-8,-104],[4,-106],[16,-101],[23,-92]].map(([x,y],i)=>br([[2,-98],[x,y],[x+(i-2)*5,y+12]],4.4,'#22344a',1,.2)).join('')+E(2,-103,14,4,INK)+E(2,-104,12,2.8,'#9fc0c6')+br([[-6,-54],[-22,-48],[-32,-58]],7,'#6d957d',1,1)+light(-38,-76,.95),
 // an old cat with two tails, a cloth on its head
 ()=>br([[18,-20],[40,-34],[36,-62],[46,-84]],8,'#b9b6a4',1,.5)+br([[18,-16],[50,-24],[56,-50],[68,-66]],8,'#93a0a0',1,.5)+foot(-8)+foot(12)+sh([[-12,-62],[-22,-32],[-20,-4],[0,-1],[22,-4],[22,-34],[12,-62]],SOFT)+sh([[-10,-60],[-19.5,-32],[-17.5,-6],[0,-4],[19.5,-6],[19.5,-34],[10,-60]],'#c9c5b1')+sh([[2,-56],[10,-32],[8,-6],[19.5,-6],[19.5,-34],[10,-60]],'#93a0a0')+sh([[-24,-74],[-22,-88],[-24,-106],[-12,-98],[6,-98],[18,-108],[20,-88],[20,-72],[8,-60],[-14,-60]],SOFT)+sh([[-21.5,-74],[-19.5,-88],[-21,-101],[-11,-95],[6,-95],[16,-103],[17.5,-88],[17.5,-73],[7,-62.5],[-13,-62.5]],'#d6d2bd')+sh([[-20,-90],[-10,-96],[6,-96],[18,-90],[24,-78],[16,-80],[0,-87],[-18,-84]],'#35607f')+br([[-17,-76],[-12,-79],[-7,-76]],2,INK,.6,.6)+br([[2,-76],[7,-79],[12,-76]],2,INK,.6,.6)+sh([[-6,-71],[0,-71],[-3,-68]],'#a4473a')+br([[4,-48],[-12,-42],[-24,-50]],8,'#c9c5b1',1,1)+light(-32,-68,.95),
 // a straw sandal that runs behind the others
 ()=>br([[-6,-18],[-14,-2]],5,'#a99667',1,1)+br([[8,-18],[14,-4]],5,'#a99667',1,1)+foot(-14)+foot(16)+sh([[-18,-20],[-20,-52],[-12,-84],[2,-90],[16,-82],[20,-52],[16,-20],[0,-14]],SOFT)+sh([[-15.5,-21],[-17.5,-52],[-10,-81],[2,-87],[13.5,-80],[17.5,-52],[13.5,-21],[0,-17]],'#b3a06c')+[-76,-66,-34,-25].map(y=>br([[-14,y],[0,y+3],[14,y]],1.5,'#7d6e4b',.8,.8)).join('')+br([[-15,-40],[0,-78],[15,-40]],4,'#8e4336',.8,.8)+eye(-3,-52,8)+br([[14,-46],[30,-54],[30,-66]],4,'#a99667',.9,.8)+light(34,-78,.85),
 // a woman whose neck goes where it likes
 ()=>foot(-8)+foot(12)+sh([[-12,-60],[-22,-36],[-26,-5],[0,-1],[28,-5],[22,-36],[12,-60]],SOFT)+sh([[-10,-58],[-19.5,-36],[-23,-7],[0,-4],[25,-7],[19.5,-36],[10,-58]],'#8a4a52')+sh([[2,-54],[12,-34],[13,-6],[25,-7],[19.5,-36],[10,-58]],'#6d3a46')+po([[-20,-42],[20,-42],[21,-32],[-21,-32]],'#c9a55f')+br([[0,-56],[14,-80],[-6,-104],[-16,-124],[-8,-140]],9,SOFT,1,1)+br([[0,-56],[14,-80],[-6,-104],[-16,-124],[-8,-140]],6,'#dfc9a8',1,1)+sh([[-28,-142],[-20,-160],[-2,-164],[12,-154],[12,-138],[0,-130],[-18,-130]],'#161d2e')+sh([[-24,-142],[-19,-152],[-6,-154],[2,-146],[0,-135],[-10,-130],[-20,-133]],'#dfc9a8')+E(-3,-168,8,6,'#161d2e')+br([[-10,-172],[8,-164]],2,'#c9a55f',1,1)+br([[-20,-144],[-16,-146],[-12,-144]],1.8,INK,.5,.5)+br([[-8,-144],[-4,-146],[0,-143]],1.8,INK,.5,.5)+sh([[-15,-137],[-9,-137],[-12,-134]],'#a4473a')+br([[4,-48],[-12,-42],[-24,-50]],8,'#8a4a52',1,1)+light(-32,-70,.95),
 // a goblin of the mountains, with a long nose and a fan of feathers
 ()=>[-9,11].map(x=>br([[x,-20],[x,-9]],5,'#b9674f',1,1)+po([[x-9,-9],[x+7,-9],[x+7,-5],[x-9,-5]],'#6a5450')+po([[x-3,-5],[x+1,-5],[x+1,1],[x-3,1]],SOFT)).join('')+sh([[8,-66],[38,-78],[46,-44],[34,-30],[12,-34]],'#22303f')+sh([[-14,-66],[-24,-44],[-24,-18],[0,-14],[26,-18],[24,-44],[14,-66]],SOFT)+sh([[-12,-64],[-21.5,-44],[-21,-20],[0,-17],[23,-20],[21.5,-44],[12,-64]],'#b9b08e')+sh([[2,-60],[12,-42],[12,-19],[23,-20],[21.5,-44],[12,-64]],'#8d8a78')+[-54,-42,-30].map(y=>E(-4,y,4,4,'#c9a55f')).join('')+sh([[-20,-82],[-16,-98],[2,-104],[18,-96],[20,-80],[10,-66],[-10,-66]],SOFT)+sh([[-17.5,-82],[-14,-95.5],[2,-101],[15.5,-94],[17.5,-80],[8,-68.5],[-9,-68.5]],'#a4473a')+br([[-8,-84],[-26,-84],[-42,-88]],8,SOFT,1,.8)+br([[-8,-84],[-26,-84],[-41,-88]],5,'#bb5a46',1,.8)+br([[-14,-93],[-6,-91]],3,'#dfe2d8',.6,.6)+E(-9,-87,1.8,1.8,INK)+po([[-5,-101],[7,-101],[5,-112],[-3,-112]],'#161d2e')+sh([[4,-92],[20,-98],[24,-78],[16,-62],[8,-68],[12,-80]],'#dfe2d8')+br([[-6,-50],[-22,-46],[-30,-54]],8,'#b9b08e',1,1)+[-40,-20,0,20,40].map(a=>T(-32,-58,1,sh([[-3,0],[-7,-20],[0,-32],[7,-20],[3,0]],a%40?'#6d957d':'#4d7566'),a-10)).join(''),
 // a paper door that looks back
 ()=>foot(-12)+foot(14)+br([[-10,-14],[-10,-3]],5,'#4a3b41',1,1)+br([[12,-14],[12,-3]],5,'#4a3b41',1,1)+po([[-30,-116],[30,-116],[30,-12],[-30,-12]],SOFT)+po([[-27,-113],[27,-113],[27,-15],[-27,-15]],'#6a5450')+po([[-22,-108],[22,-108],[22,-36],[-22,-36]],'#d9cda6')+po([[-22,-30],[22,-30],[22,-20],[-22,-20]],'#4a3b41')+[-7.4,7.4].map(x=>br([[x,-108],[x,-36]],2.4,'#6a5450',1,1)).join('')+[-90,-72,-54].map(y=>br([[-22,y],[22,y]],2.4,'#6a5450',1,1)).join('')+eye(-15,-81,5)+eye(0,-63,5)+eye(15,-99,5)+br([[26,-60],[38,-64],[40,-74]],4,'#6a5450',.9,.8)+light(44,-86,.85),
 // one who has no feet, and is a little see through
 ()=>op(sh([[-14,-74],[-24,-44],[-20,-22],[-6,-10],[8,-14],[22,-4],[30,-10],[24,-34],[20,-56],[12,-74]],'#a9c1cb'),.85)+op(sh([[2,-70],[10,-44],[14,-20],[26,-8],[24,-34],[20,-56],[12,-74]],'#7f9fb0'),.8)+sh([[-20,-84],[-14,-104],[4,-108],[18,-98],[22,-66],[18,-52],[10,-68],[-8,-70],[-18,-60]],'#161d2e')+sh([[-15,-84],[-12,-95],[0,-98],[9,-91],[9,-79],[0,-71],[-11,-74]],'#d5ddd6')+po([[-15,-97],[-3,-109],[9,-97]],'#e6e4d6')+br([[-11,-86],[-8,-85],[-5,-86]],1.6,INK,.5,.5)+br([[0,-86],[3,-85],[6,-86]],1.6,INK,.5,.5)+op(br([[-4,-60],[-18,-58],[-24,-48]],8,'#a9c1cb',1,.6)+br([[6,-60],[-8,-54],[-16,-44]],8,'#a9c1cb',1,.6),.95)+halo(-34,-84,34,'#8fc0d0',.5)+sh([[-34,-72],[-42,-82],[-36,-92],[-38,-104],[-28,-94],[-26,-80]],'#8fb7c6')+sh([[-34,-75],[-38,-82],[-33,-90],[-30,-80]],'#dfeceb')];
// the way winds up the hill to a small shrine
const WAY=cr([[800,694],[640,690],[470,682],[356,654],[326,616],[374,580],[480,560],[596,534],[640,498],[596,466],[490,450],[400,430],[368,402],[404,380],[486,366],[552,346],[564,324],[520,304],[460,292],[448,274],[474,254]],false,24);
/** Who walks behind whom, by their place in G. Some come twice, and the last is a second lantern, which closes the parade. */
const ORDER=[0,1,2,3,9,5,8,6,10,4,7,11,2,5,6,0];
const LEN=[0];for(let i=1;i<WAY.length;i++)LEN.push(LEN[i-1]+Math.hypot(WAY[i][0]-WAY[i-1][0],(WAY[i][1]-WAY[i-1][1])*1.5));
const TOT=LEN[LEN.length-1],size=y=>mix(.1,1.18,Math.pow(cl((y-245)/445),1.12));
// steps get shorter with the distance, so places are counted in sizes
const DEEP=[0];for(let i=1;i<WAY.length;i++)DEEP.push(DEEP[i-1]+(LEN[i]-LEN[i-1])/size(WAY[i][1]));const DT=DEEP[DEEP.length-1];
const on=d=>{let i=1;while(i<DEEP.length-1&&DEEP[i]<d)i++;const u=cl((d-DEEP[i-1])/(DEEP[i]-DEEP[i-1])),a=WAY[i-1],b=WAY[i];return [mix(a[0],b[0],u),mix(a[1],b[1],u),b[0]>a[0]?-1:1]};
/** What one of them takes up, and whether two of those meet. */
const boxOf=d=>{const [x,y]=on(d),z=size(y);return [x-57*z,y-112*z,x+57*z,y+5*z]},hits=(a,b,m=0)=>a[0]-m<b[2]&&b[0]-m<a[2]&&a[1]-m<b[3]&&b[1]-m<a[3];
/** Where they stand: the first place is wholly in the picture, and no two are so near that one covers the other, also not across a bend. */
const PLACES=[];for(let d=0;d<DT-12;d+=3){if(on(d)[0]>664)continue;if(PLACES.length&&d-PLACES[PLACES.length-1]<92)continue;const b=boxOf(d);if(PLACES.every(p=>!hits(b,boxOf(p))))PLACES.push(d)}
/** Stone lanterns stand on the far side of the way, clear of every place. A spirit light goes into each as the first of the parade comes by. */
const STONES=[];for(let p=.03,last=-1;p<.97;p+=.016){if(p-last<.06)continue;const d=p*DT,[x,y]=on(d),e=on(d+14),z=size(y)*.62,dx=e[0]-x,dy=e[1]-y,h=Math.hypot(dx,dy)||1,s=dx>0?-1:1,X=x-dy/h*s*size(y)*30,Y=y+dx/h*s*size(y)*22-2;if(X<290&&Y>560)continue;
 const b=[X-26*z,Y-92*z,X+26*z,Y];if(PLACES.some(q=>hits(b,boxOf(q),-18*size(on(q)[1]))))continue;last=p;STONES.push([X,Y,z,d])}
const cedar=(x,y,z,c)=>sh([[x-z*.5,y],[x-z*.36,y-z*.9],[x-z*.2,y-z*1.7],[x,y-z*2.6],[x+z*.2,y-z*1.7],[x+z*.36,y-z*.9],[x+z*.5,y]],c);
const MRED=['#9a3b2e','#bd5630','#d67f3a','#e2a64c','#aa4430'],MDUSK=['#4a2f41','#5f3840','#73463d','#7d5a42','#532f3f'];
/** The seven maples, far to near: foot x, foot y, size. Two small ones by the shrine, a pair at each bend, and a big one between him and her. No ghost on the way covers a crown. */
const MAPLES=[[412,284,14],[592,314,17],[638,397,21],[305,405,22],[676,422,34],[268,426,31],[160,500,46]];
/** A maple on the hill, foot on x,y. `lit` 0 is moonlight, 1 the lanterns of the parade. */
const maple=(x,y,z,sd,lit)=>{seed(sd);const q=[],n=Math.round(26+z*1.1),k=rr(-.12,.2);for(let i=0;i<n;i++){const t=rr(0,6.283),u=Math.sqrt(R()),c=[[0,1.5,.62,.5],[-.5,1.12,.5,.36],[.52,1.16,.5,.36]][i%3];q.push([x+(c[0]+Math.cos(t)*u*c[2])*z,y-(c[1]+Math.sin(t)*u*c[3])*z,rr(.16,.27)*z+1.2,rr(0,360),Math.floor(R()*5)])}
 const base=blend(MDUSK[sd%5],MRED[sd%5],.02+lit*.42);
 return br([[x,y],[x+z*.05,y-z*.6],[x-z*.04,y-z*1.2]],z*.17,'#1c1a28',1,.5)+sh([[x-z*.95,y-z*.98],[x-z*.72,y-z*1.42],[x-z*.2,y-z*1.92],[x+z*.3,y-z*1.9],[x+z*.8,y-z*1.44],[x+z*.98,y-z*1],[x+z*.4,y-z*.78],[x-z*.4,y-z*.76]],base)
  +q.sort((a,b)=>a[1]-b[1]).map(([X,Y,s,a,i])=>leaf(X,Y,s,a,blend(MDUSK[i],MRED[i],cl(.1+k*.8+lit*.72+(y-z*1.3-Y)/z*.1)))).join('')};
const stone=(x,y,z,l)=>(l?halo(x,y-62*z,96*z+5,'#f0b25a',.55):'')+g(`translate(${x} ${y}) scale(${z})`,po([[-20,0],[20,0],[15,-12],[-15,-12]],'#4d6470')+po([[-8,-12],[8,-12],[7,-44],[-7,-44]],'#5d7681')+po([[2,-12],[8,-12],[7,-44],[2,-44]],'#465d69')+po([[-19,-44],[19,-44],[15,-51],[-15,-51]],'#6f8790')+po([[-13,-51],[13,-51],[13,-73],[-13,-73]],'#4d6470')+po([[-8,-54],[8,-54],[8,-70],[-8,-70]],l?'#f8dfa2':'#22374b')+sh([[-27,-72],[-14,-80],[0,-92],[14,-80],[27,-72],[0,-75]],'#6f8790')+E(0,-94,4,5,'#6f8790'));
/** The maples in the groups that stand together, or a lit one would shine through the dark one before it. */
const GROVES=[[0],[1],[2,4],[3,5],[6]];
const grove=(i,lit)=>GROVES[i].map(j=>{const [x,y,z]=MAPLES[j];return maple(x,y,z,Math.round(x),lit)}).join('');
/** How far along the way the first has to be before a grove takes light. */
const nearest=i=>Math.min(...GROVES[i].map(j=>{const [x,y]=MAPLES[j];let b=1e9,k=0;WAY.forEach(([a,c],n)=>{const h=Math.hypot(a-x,(c-y)*1.6);if(h<b){b=h;k=n}});return DEEP[k]}));
/** The hill with nobody on it. `warm`, 0 to 1, is the light in the shrine. */
function still(warm){
 let q=sky('#0b1730','#1a3856','#4a7486',430);
 seed(8);for(let i=0;i<40;i++){const x=rr(10,717),y=rr(16,230),z=rr(.7,1.5);if(Math.hypot(x-150,y-128)>76)q+=E(x,y,z,z,'#93a9b3')}
 {const x=150,y=128;q+=halo(x,y,110,'#a9b9b3',.26)+`<path d="M${x-8} ${y-36}A36 36 0 1 0 ${x+28} ${y+23}A31 31 0 1 1 ${x-8} ${y-36}z" fill="#c9cab4"/>`}
 q+=op(sh([[40,166],[130,156],[230,160],[320,154],[240,170],[120,174]],'#6f93a4'),.5)+op(sh([[560,120],[650,112],[740,116],[740,126],[640,126]],'#6f93a4'),.35);
 q+=sh([[-20,300],[80,238],[180,276],[290,214],[380,250],[560,206],[660,262],[760,222],[760,600],[-20,600]],'#2b556e')+sh([[-20,350],[90,310],[200,336],[330,286],[620,290],[760,320],[760,600],[-20,600]],'#234a62');
 q+=op(sh([[-20,346],[160,330],[330,342],[330,356],[-20,364]],'#8fb0b6'),.28)+op(sh([[600,322],[760,312],[760,330],[620,336]],'#8fb0b6'),.25);
 // the hill the way climbs
 q+=sh([[-20,520],[110,462],[220,396],[320,318],[400,262],[474,240],[556,262],[640,330],[760,398],[760,770],[-20,770]],'#17354a')+sh([[320,470],[400,420],[520,404],[700,430],[760,470],[760,770],[300,770]],'#1b3c50');
 const EDGE=x=>x<400?mix(500,262,Math.pow(cl((x+10)/410),1.05)):mix(256,396,cl((x-560)/200));
 seed(19);for(let i=0;i<30;i++){const x=i*26-10+rr(-6,6);if(x>384&&x<570)continue;const z=rr(16,27);q+=cedar(x,EDGE(x)+20,z,i%2?'#143045':'#1c3d52')}
 // the shrine at the top
 q+=halo(474,226,130,'#e9a955',.12+.5*warm)+po([[440,252],[508,252],[508,228],[440,228]],'#22303f')+po([[464,251],[484,251],[484,232],[464,232]],blend('#2c4458','#f3cf86',warm))+[448,496].map(x=>po([[x-4,248],[x+4,248],[x+4,234],[x-4,234]],blend('#2c4458','#d9a75c',warm))).join('')+po(cr([[420,231],[444,224],[458,208],[474,200],[490,208],[504,224],[528,231]],false,5),'#1a2b3d')+br([[421,231],[445,224],[459,208],[474,200],[489,208],[503,224],[527,231]],1.8,'#54768a',.6,.6)
  +br([[446,262],[448,228]],4,'#a4473a',1,1)+br([[502,262],[500,228]],4,'#a4473a',1,1)+br([[434,225],[474,229],[514,225]],5,'#a4473a',1,1)+br([[443,236],[505,236]],3,'#a4473a',1,1);
 for(const [x,z] of [[404,23],[388,28],[544,24],[562,30],[584,26],[370,24]])q+=cedar(x,z*.7+262,z,'#122c40');
 // the way itself
 const side=d=>WAY.map(([x,y],i)=>{const a=WAY[Math.max(0,i-1)],b=WAY[Math.min(WAY.length-1,i+1)],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=size(y)*17*d;return [x-(b[1]-a[1])/h*w,y+(b[0]-a[0])/h*w*.72]});
 q+=po(side(1.12).concat(side(-1.12).reverse()),'#122a3d')+po(side(1).concat(side(-1).reverse()),'#4d6a76');
 // grass between the turns
 seed(27);for(const [y,a,b,z,c] of [[414,470,650,.26,'#33566a'],[424,240,330,.3,'#33566a'],[500,430,560,.4,'#3a5c6c'],[476,120,330,.4,'#3a5c6c'],[532,660,745,.55,'#3a5c6c'],[556,20,290,.6,'#3f6272'],[606,420,745,.68,'#436676'],[634,480,745,.74,'#476b7b']])for(let x=a;x<b;x+=rr(16,30)*z*1.7)q+=plume(x,y+rr(-6,6),rr(26,40)*z,rr(4,10)*z,z*.8,c,blend(c,'#17354a',.35),'#22445a');
 GROVES.forEach((_,i)=>q+=grove(i,.12));
 for(const [x,y,z] of STONES)q+=stone(x,y,z,0);
 for(const [p,w] of [[[[745,30],[660,56],[570,50],[490,74]],13],[[[640,54],[600,84],[548,104]],6]])q+=br(p,w,'#171522',1,.2);
 seed(47);for(let i=0;i<86;i++){const u=R(),x=mix(738,470,u)+rr(-18,18),y=44+Math.sin(u*3)*14+rr(-34,46)*(1-u*.45);q+=leaf(x,y,rr(9,15),rr(0,360),['#3b2939','#553239','#74443a','#865a3c'][i%4])}
 return q}
/** The two on their mat, in the dark, with the ground they sit on. */
function front(){
 const he=218,she=104,Y=748,Z=.74;
 let q=sh([[-20,690],[60,676],[180,680],[290,706],[420,728],[760,738],[760,775],[-20,775]],'#102437');
 // a straw mat with a blue border, and a few leaves beside it
 q+=po([[14,722],[318,722],[352,775],[-26,775]],'#0c1a28')+po([[18,725],[315,725],[344,775],[-19,775]],'#6f6f5a')+[735,746,758].map(y=>br([[8-(y-735)*.5,y],[322+(y-735)*.5,y]],1.4,'#565a4e',1,1)).join('')+po([[18,725],[36,725],[8,775],[-19,775]],'#2d4a6b')+po([[297,725],[315,725],[344,775],[317,775]],'#2d4a6b')+leaf(330,732,8,100,'#74443a')+leaf(356,752,9,200,'#a5633d')+leaf(388,744,7.5,40,'#8a5239');
 q+=`<filter id="shade" color-interpolation-filters="sRGB"><feColorMatrix values=".8 0 0 0 .01 0 .82 0 0 .02 0 0 .86 0 .035 0 0 0 1 0"/></filter>`+g('',g(`translate(${she} ${Y+6}) scale(${Z})`,sheKneel([62,-84],''))+g(`translate(${he} ${Y+4}) scale(${Z})`,heKneel([64,-84],'')+CAPLIGHT),'filter="url(#shade)"');
 return q}
/** One of them, on 0,0 and in the size of the first place. The tall ones are made smaller, or they would reach into the turn above. */
const SMALL={3:.84,4:.76,8:.78};
const ghost=i=>op(E(0,2,34,6,'#0d1d2d'),.45)+halo(0,-6,90,'#e9a955',.34,22)+g(`rotate(${((i*53)%7-3)*1.3}) scale(${SMALL[i]||1})`,G[i]());
/** The umbrella that comes too late and leans into its run, over a light that stays level. */
const late=()=>op(E(0,2,34,6,'#0d1d2d'),.45)+halo(0,-6,100,'#e9a955',.4,24)+g('rotate(-24)',G[1]());
/** Far up only a dark shape with its light is left of them. */
const far=()=>halo(0,-10,78,'#f0b25a',.6)+sh([[-16,0],[-13,-66],[0,-96],[13,-66],[16,0]],'#182a3b')+E(-20,-52,19,22,'#f3cf86');
/** Where a single one is drawn, and how large. */
const FOOT=[360,520],LARGE=1.17,FAR=.36;
const alone=(q,z)=>g(`translate(${FOOT}) scale(${z})`,q);
/** Every part that is printed, by the name of its drawing. */
const PARTS={still:()=>still(0),warm:()=>still(1),front,far:()=>alone(far(),FAR),late:()=>alone(late(),LARGE)};
GROVES.forEach((_,i)=>{PARTS[`grove${i}`]=()=>grove(i,.85)});
STONES.forEach(([x,y,z],i)=>{PARTS[`stone${i}`]=()=>stone(x,y,z,1)});
G.forEach((_,i)=>{PARTS[`ghost${i}`]=()=>alone(ghost(i),LARGE)});
// the whole with everything lit and nobody on the way, drawn at once: parade.py compares it with the parts
PARTS['all']=()=>still(1)+GROVES.map((_,i)=>grove(i,.85)).join('')+STONES.map(([x,y,z])=>stone(x,y,z,1)).join('')+front();
for(const n in PARTS){const f=PARTS[n];PARTS[n]=()=>inSpring(f)}
/** The way from place to place in eighths, for the app: x, y, and the size, which is less than 0 for whoever looks to the right. It begins out of the picture. */
const PIECES=8,track=()=>{const at=[],r=v=>Math.round(v*1e3)/1e3,put=(x,y,s)=>at.push([r(x),r(y),r(s)]),[x0,y0]=on(PLACES[0]);
 for(let q=0;q<PIECES;q++){const u=q/PIECES;put(mix(850,x0,u),mix(697,y0,u),size(y0))}
 PLACES.forEach((d,i)=>{const e=PLACES[i+1];for(let q=0;q<(e?PIECES:1);q++){const [x,y,s]=on(e?mix(d,e,q/PIECES):d);put(x,y,size(y)*s)}});return at};
const PLAN={pieces:PIECES,track:track(),order:ORDER,groves:GROVES.map((_,i)=>nearest(i)),stones:STONES.map(s=>s[3]),places:PLACES,foot:FOOT,large:LARGE,far:FAR,ghosts:G.length};
module.exports={PARTS,PLACES,STONES,MAPLES,ORDER,PLAN,WAY,size,on,boxOf,hits};
if(require.main===module)(async()=>{const {chromium}=require('playwright'),Q=Object.keys(PARTS),b=await chromium.launch(),out=path.join(__dirname,'work/forge/');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'parade.json',JSON.stringify(PLAN));
  await Promise.all([1,2,3,4].map(async()=>{const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});while(Q.length){const n=Q.shift();
    await p.setContent(`<body style="margin:0"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${PARTS[n]()}</svg>`);await p.screenshot({path:`${out}parade-${n}.png`,omitBackground:true})}}));await b.close()})();
