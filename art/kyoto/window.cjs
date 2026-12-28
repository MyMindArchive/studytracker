// The timer on a winter night: we sit in a dark room, and through its round window we see the smith and the fox spirit build a rooster and a fox of snow.
// He builds the fox, she the rooster: first a frame of bamboo, then snow, one part after the other from the ground up, then the faces. At the goal the two come in for tea.
// `node window.cjs` draws every step into work/forge, for window.py. Tests take STEPS from here.
const {brush}=require('./forge.cjs'),{W,H,f,R,rr,seed,INK,cr,P,sh,po,br,T,E,tail,face,calm,SKIN}=brush;
/** In how many steps the work goes on; the end is a picture of its own. */
const STEPS=20;
let id=0;
const mix=(a,b,t)=>a+(b-a)*t;
const cl=x=>Math.max(0,Math.min(1,x));
const g=(t,q,o='')=>`<g transform="${t}" ${o}>${q}</g>`;
const op=(q,o)=>`<g opacity="${(+o).toFixed(2)}">${q}</g>`;
const clip=(pts,q)=>{const n='c'+(++id);return `<clipPath id="${n}"><path d="${P(pts)}z"/></clipPath><g clip-path="url(#${n})">${q}</g>`};
const grad=(stops,y0,y1)=>{const n='g'+(++id);return [`<linearGradient id="${n}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y0}" y2="${y1}">${stops.map(([o,k])=>`<stop offset="${o}" stop-color="${k}"/>`).join('')}</linearGradient>`,`url(#${n})`]};
const C={snow:'#b4c9d2',snow2:'#8dabba',snow3:'#6489a0',snow4:'#456b85',dark:'#13233a',dark2:'#1b3049',mid:'#2c4c68',ro:'#a3bcc3',rd:'#7d9aa7',ln:'#dcd9c6',in:'#2f5a7e',ind:'#24425f',go:'#c9a55f',cream:'#e8dab2',ember:'#ef8f3a',hot:'#fff0c2',red:'#8e4336',straw:'#a99667',strawd:'#7d6e4b',wood:'#4a3b41',woodl:'#6a5450',skin:'#ead6b4'};
const sky=(a='#0e1d38',b='#24496a',c='#4d7990',y=560)=>{const [d,u]=grad([[0,a],[.55,b],[1,c]],20,y);return d+`<rect width="${W}" height="${H}" fill="${u}"/>`};
const ear=(x,y,z,r,k)=>T(x,y,z,br([[0,26],[1,10],[0,-10]],1.7,k,.8,.5)+[-9,-4,1,6].map(q=>sh([[0,q+4],[4.5,q-1],[5.5,q-6],[1.5,q-2]],k)+sh([[0,q+4],[-4.5,q-1],[-5.5,q-6],[-1.5,q-2]],k)).join('')+sh([[0,-8],[2.2,-13],[0,-18],[-2.2,-13]],k),r);
const fist=(x,y,a,z=1,k=C.skin)=>T(x,y,z,sh([[-9,-10],[2,-13],[12,-4],[10,8],[-1,12],[-11,3]],k)+[0,1,2].map(q=>br([[-6+q*4.5,-8-q*.6],[-3+q*4.5,0],[-4+q*4.5,8-q]],1.1)).join(''),a);
const hisHead=(r=0)=>g(`rotate(${r}) translate(-176 -494)`,sh([[166,476],[186,474],[192,500],[164,504]],'#a78f7f')+po(cr([[152,440],[170,426],[192,430],[203,444],[204,455],[212,467],[206,471],[207,479],[202,484],[202,491],[188,497],[170,492],[156,476]],true,6),'#c0a189')+sh([[150,470],[166,464],[176,466],[181,478],[188,490],[200,493],[190,499],[170,496],[154,482]],'#a58a78')+sh([[146,446],[156,428],[176,424],[188,436],[176,448],[172,466],[164,470],[162,486],[150,478]],'#16243a')+`<path d="M146 444C138 414 130 380 136 346C146 336 168 336 180 346C190 372 197 404 199 436C182 429 164 432 146 444z" fill="#16243a"/>`+br([[139,362],[158,356],[184,360]],1.5,'#5a6270')+br([[150,362],[156,392],[166,426]],1.3,'#5a6270')+br([[186,451.5],[193,448.5],[201,451]],1.9,'#3a3a40',.4,.2)+T(196,461,1,calm(5.4),4,-1)+br([[196.5,483.8],[199.5,484.4],[203,483.3]],1.3,'#7d4a3c',.6,.4));
const herHead=(fx=-1,r=0)=>g(`rotate(${r}) scale(${fx} 1) translate(0 -39) scale(.8)`,face(0,0)+`<g transform="translate(33 -22) scale(1.1)">`+ear(0,0,.62,40,C.go)+ear(3,9,.52,66,C.go)+'</g>');
let mild=0;
/** Draws without scarves: on a spring night, see pond.cjs, she shows the edge of an under robe there. */
const inSpring=draw=>{mild=1;try{return draw()}finally{mild=0}};
const scarf=(k,kd,fx=1)=>mild?sh([[-13,1],[-4,7],[4,8],[17,-1],[20,8],[6,24],[-4,24],[-16,10]],'#e2dcc6')+br([[-14,3],[2,22],[19,2]],1.6):g(`scale(${fx} 1)`,sh([[-26,-12],[-20,-20],[0,-14],[20,-21],[29,-12],[27,4],[8,12],[-14,10],[-28,2]],k)+br([[-25,-6],[-4,2],[27,-9]],1.6)+sh([[-24,-4],[-40,2],[-58,20],[-64,44],[-50,48],[-42,30],[-24,12]],k)+sh([[-64,44],[-50,48],[-52,56],[-66,51]],kd)+br([[-26,0],[-44,12],[-55,40]],1.5));
const furs=(t,k)=>g(t,brush.TAILS.map((p,i)=>tail(p,20-i*.5,0,k)).join(''));
const FUR=['#c4d0cd','#93aab2','#ece7d3'];
const shade=(x,y,rx,ry=9,o=.5)=>op(E(f(x),f(y),rx,ry,'#2a4b66'),o);
// ---- the two of them on their feet and on their knees, looking right; 0,0 is the ground under them
/** An arm that reaches up from the shoulder `S`: the wide sleeve slides back and hangs down, and the forearm is bare. */
const raised=([sx,sy],[hx,hy],k,cuff,line,skin)=>{const h=Math.hypot(hx-sx,hy-sy),u=[(hx-sx)/h,(hy-sy)/h],n=[u[1],-u[0]],at=(q,d)=>[sx+u[0]*h*q+n[0]*d,sy+u[1]*h*q+n[1]*d],C0=at(.66,13),C1=at(.62,-13),b=[C1[0]+3,C1[1]+52],e=[C1[0]-24,C1[1]+60];
 return br([at(.5,0),[hx,hy]],13,skin,1,.85)+sh([at(-.12,14),at(.2,19),at(.45,17),C0,C1,[C1[0]+4,C1[1]+26],b,e,[mix(sx,C1[0],.45),sy+58],[sx-6,sy+62],[sx-22,sy+30]],k)+sh([C0,C1,[C1[0]+4,C1[1]+26],b,[b[0]-9,b[1]+4],[C1[0]-6,C1[1]+26],[C1[0]-8,C1[1]-3]],cuff)+br([at(-.12,14),at(.2,19),at(.45,17),C0],2.4,line)+br([C0,C1,[C1[0]+4,C1[1]+26],b],1.8,line)+br([b,e,[mix(sx,C1[0],.45),sy+58],[sx-6,sy+62]],2.4,line)};
const herWalk=(o={})=>{const [hx,hy]=o.hand||[88,-236],lit=o.lit??1;let s='';
 s+=furs('translate(-34 -170) scale(-.74 .7) translate(-556 -554)',FUR);
 s+=sh([[30,-16],[58,-20],[72,-8],[74,2],[32,3]],C.straw)+br([[34,-7],[54,-9],[70,-5]],1.4,C.strawd,1,1)+br([[30,3],[54,4],[75,2]],2.2)+sh([[-54,-20],[-28,-18],[-20,-6],[-20,1],[-56,0]],C.strawd)+br([[-57,1],[-38,2],[-19,1]],2.2);
 const ro=[[-30,-298],[-39,-250],[-34,-208],[-46,-130],[-62,-54],[-68,-18],[-34,-10],[4,-16],[34,-9],[70,-16],[60,-66],[44,-138],[33,-208],[36,-252],[26,-300],[0,-308]];
 s+=sh(ro,C.ro)+sh([[-30,-210],[-46,-130],[-63,-54],[-68,-18],[-50,-14],[-40,-70],[-26,-140],[-16,-206]],C.rd)+sh([[12,-190],[24,-120],[32,-52],[34,-10],[18,-14],[12,-70],[6,-140]],C.rd)+sh([[-68,-18],[-34,-10],[4,-16],[34,-9],[70,-16],[68,-26],[34,-19],[4,-26],[-34,-20],[-66,-28]],'#8aa5ae');
 if(lit)s+=op(sh([[34,-206],[45,-138],[61,-66],[71,-16],[60,-15],[49,-66],[36,-136],[26,-200]],'#efd6a2'),.75*lit);
 s+=br([[-32,-296],[-40,-250],[-35,-208],[-47,-130],[-63,-54],[-69,-18]],2.6)+br([[34,-206],[45,-138],[61,-66],[71,-16]],2.6)+br([[8,-190],[20,-120],[30,-52],[34,-10]],2.2)+br([[-16,-188],[-24,-110],[-30,-40]],1.6)+br([[24,-186],[36,-110],[50,-40]],1.4);
 for(const [x,y,z,r,k] of [[-46,-52,.78,14,C.in],[-24,-46,.7,2,C.go],[-34,-88,.6,8,C.in],[46,-44,.74,-14,C.in],[52,-74,.0,-10,C.go],[34,-84,.6,-10,C.go],[4,-52,.62,4,C.in]])if(z)s+=ear(x,y,z,r,k);
 // sash, its knot at the back
 s+=sh([[-30,-222],[-52,-234],[-66,-222],[-60,-200],[-42,-194],[-56,-170],[-58,-146],[-44,-146],[-32,-176]],C.in)+br([[-34,-212],[-50,-220],[-62,-214]],1.4)+po(cr([[-38,-228],[0,-222],[35,-230],[35,-196],[0,-188],[-36,-196]],true,6),C.in)+br([[-37,-211],[0,-204],[35,-212]],3.6,C.go,1,1)+[-22,-6,14].map(x=>po([[x,-222],[x+3.6,-217],[x,-212],[x-3.6,-217]],C.ln)).join('');
 // near arm in its wide sleeve, then the rope and the hand
 const ex=mix(6,hx,.5)-6,ey=mix(-284,hy,.5)+22,cu=[hx-15,hy+3];
 if(hy<-262)s+=raised([8,-272],[hx,hy],C.ro,C.ln,INK,C.skin)+(o.rope||'')+fist(hx,hy,o.turn??-30);
 else{s+=br([[ex,ey],[hx,hy]],13,C.skin,1,.8)+(o.rope||'')+fist(hx,hy,o.turn??20);
 s+=sh([[-14,-294],[14,-292],[ex+10,ey-22],[cu[0],cu[1]-12],[cu[0]+2,cu[1]+12],[cu[0]-2,cu[1]+58],[cu[0]-12,cu[1]+84],[cu[0]-36,cu[1]+82],[cu[0]-42,cu[1]+50],[ex-14,ey+18],[-6,-240],[-18,-264]],C.ro)+sh([[cu[0],cu[1]-12],[cu[0]+2,cu[1]+12],[cu[0]-2,cu[1]+58],[cu[0]-12,cu[1]+84],[cu[0]-20,cu[1]+82],[cu[0]-10,cu[1]+54],[cu[0]-7,cu[1]+10]],C.ln)+sh([[cu[0]-36,cu[1]+82],[cu[0]-42,cu[1]+50],[ex-14,ey+18],[ex+2,ey+14],[cu[0]-32,cu[1]+48]],C.rd);
 s+=br([[12,-292],[ex+10,ey-22],[cu[0],cu[1]-12]],2.4)+br([[-16,-272],[-6,-240],[ex-14,ey+18],[cu[0]-42,cu[1]+50],[cu[0]-36,cu[1]+82],[cu[0]-12,cu[1]+85]],2.4)+br([[cu[0]+2,cu[1]+10],[cu[0]-2,cu[1]+58],[cu[0]-12,cu[1]+84]],1.6);
 s+=ear(cu[0]-26,cu[1]+46,.5,6,C.in)}
 return s+g('translate(4 -304)',herHead(-1,o.nod||0)+g('translate(0 0)',scarf('#e2dcc6','#a4473a')))};
const hisWalk=(o={})=>{let s='';const CO='#2b4a68',CD='#1f3850';
 s+=sh([[34,-18],[64,-22],[80,-9],[82,2],[36,3]],C.straw)+br([[38,-7],[60,-9],[78,-5]],1.4,C.strawd,1,1)+br([[34,3],[60,4],[83,2]],2.2)+sh([[-68,-20],[-40,-18],[-32,-6],[-32,1],[-70,0]],C.strawd)+br([[-71,1],[-52,2],[-31,1]],2.2);
 s+=sh([[-50,-130],[-60,-70],[-74,-16],[-46,-12],[-18,-16],[0,-62],[22,-14],[52,-10],[82,-16],[70,-70],[52,-130]],'#b3c1bf')+sh([[-50,-130],[-60,-70],[-74,-16],[-56,-13],[-40,-60],[-30,-124]],'#93a9ae')+sh([[0,-110],[0,-62],[22,-14],[36,-12],[22,-60],[16,-112]],'#93a9ae')+br([[-51,-126],[-61,-70],[-75,-16]],2.6)+br([[52,-126],[70,-70],[83,-16]],2.6)+br([[2,-112],[0,-62],[-18,-16]],2)+br([[0,-62],[22,-14]],2)+br([[34,-112],[46,-60],[52,-12]],1.6)+br([[-34,-112],[-44,-60],[-48,-14]],1.6);
 s+=sh([[-30,-340],[-48,-300],[-54,-210],[-62,-112],[-24,-102],[22,-103],[60,-112],[54,-210],[46,-300],[30,-340],[0,-350]],CO)+sh([[-30,-340],[-48,-300],[-54,-210],[-62,-112],[-42,-106],[-36,-200],[-30,-290]],CD)+br([[-32,-338],[-49,-300],[-55,-210],[-63,-112]],2.6)+br([[46,-298],[54,-210],[61,-112]],2.4)+br([[22,-334],[26,-220],[24,-104]],5,'#dcd9c6',1,1)+br([[28,-334],[32,-220],[29,-104]],1.4);
 s+=sh([[-26,-344],[0,-350],[26,-343],[22,-326],[4,-316],[-20,-324]],'#b3c1bf')+g('translate(0 -344)',hisHead(o.nod||0));
 if(o.pull){const A=(hx,hy,a,b)=>sh([[-10,-330],[20,-326],[56,-300],[hx-14,hy-12],[hx-10,hy+12],[hx-18,hy+52],[hx-40,hy+58],[44,-236],[8,-250],[-6,-280]],a)+sh([[hx-14,hy-12],[hx-10,hy+12],[hx-18,hy+52],[hx-27,hy+55],[hx-21,hy+10]],b)+br([[16,-327],[56,-300],[hx-14,hy-12]],2.3)+br([[hx-10,hy+12],[hx-18,hy+52],[hx-40,hy+58],[44,-236],[8,-250],[-6,-280]],2.4);s+=fist(140,-300,70,1,SKIN)+A(128,-268,CO,CD)+fist(134,-262,70,1.05,SKIN)}
 else if(o.bare){}
 else if(o.rest){const [x,y]=[92,-232];s+=sh([[-12,-330],[18,-324],[48,-286],[90,-250],[94,-222],[80,-176],[56,-180],[40,-226],[0,-270]],CO)+sh([[90,-250],[94,-222],[80,-176],[70,-178],[82,-220],[80,-256]],CD)+br([[16,-324],[48,-286],[90,-251]],2.3)+br([[94,-222],[80,-176],[56,-180],[40,-226],[-2,-272]],2.4)+fist(x+6,y-6,10,1,SKIN)}
 else if(o.fold){const [x,y]=[70,-214];s+=g('translate(78 4) rotate(4)',folded(300))+sh([[-12,-330],[18,-324],[44,-270],[72,-236],[74,-208],[58,-168],[34,-172],[24,-220],[0,-270]],CO)+sh([[72,-236],[74,-208],[58,-168],[48,-170],[62,-208],[62,-240]],CD)+br([[16,-324],[44,-270],[73,-236],[74,-208],[58,-168],[34,-172],[24,-220],[-2,-272]],2.4)+fist(x,y,60,1,SKIN)}
 else{const [x,y]=[72,-318];s+=g(`translate(${x} ${y})`,wagasa(244,164,o.tilt??5))+fist(x,y,70,1,SKIN)+sh([[-12,-330],[18,-324],[38,-296],[60,-322],[68,-304],[64,-262],[54,-214],[30,-202],[10,-218],[-4,-262]],CO)+sh([[60,-322],[68,-304],[64,-262],[54,-214],[43,-208],[53,-260],[54,-312]],CD)+br([[14,-326],[38,-297],[60,-322]],2.2)+br([[68,-304],[64,-262],[54,-214],[30,-202],[10,-218],[-4,-262]],2.4)}
 return s};
const mound=(a,b,ln=1)=>sh([[-78,-4],[-82,-40],[-62,-84],[-34,-104],[24,-104],[62,-78],[84,-40],[82,-8],[40,4],[-40,4]],a)+sh([[-78,-4],[-82,-40],[-62,-84],[-40,-100],[-48,-56],[-40,-18],[-20,2],[-50,3]],b)+br([[-79,-4],[-83,-40],[-63,-84],[-36,-104]],2.6)+br([[24,-104],[62,-78],[85,-40],[83,-8],[40,4]],2.6)+br([[-10,-84],[34,-62],[62,-24]],2)+br([[-34,-70],[0,-34],[40,-12]],1.6);
const torso=(a,b,wide=1)=>sh([[-34*wide,-206],[-46*wide,-160],[-44*wide,-90],[0,-80],[42*wide,-92],[42*wide,-160],[28*wide,-208],[0,-216]],a)+sh([[-34*wide,-206],[-46*wide,-160],[-44*wide,-90],[-24*wide,-86],[-28*wide,-150]],b)+br([[-35*wide,-204],[-47*wide,-160],[-45*wide,-92]],2.6)+br([[29*wide,-204],[43*wide,-160],[43*wide,-94]],2.4);
const reach=(hx,hy,a,b,skin,prop='')=>{const ex=hx*.5+4,ey=mix(-190,hy,.5)+20;return br([[ex,ey],[hx,hy]],12,skin,1,.9)+prop+fist(hx,hy,20,1,skin)+sh([[-12,-198],[14,-194],[ex+8,ey-20],[hx-14,hy-10],[hx-12,hy+12],[hx-16,hy+40],[hx-34,hy+46],[ex-12,ey+20],[-8,-148]],a)+sh([[hx-14,hy-10],[hx-12,hy+12],[hx-16,hy+40],[hx-24,hy+44],[hx-22,hy+8]],b)+br([[12,-194],[ex+8,ey-20],[hx-14,hy-10]],2.3)+br([[hx-12,hy+12],[hx-16,hy+40],[hx-34,hy+46],[ex-12,ey+20],[-8,-148]],2.3)};
const heKneel=(hand,prop)=>mound('#b3c1bf','#93a9ae')+torso('#2b4a68','#1f3850',1.08)+sh([[-24,-212],[0,-218],[24,-210],[18,-194],[2,-186],[-18,-194]],'#b3c1bf')+g('translate(0 -210)',hisHead(5))+reach(...hand,'#2b4a68','#1f3850',SKIN,prop);
const sheKneel=(hand,prop)=>furs('translate(-36 -70) scale(-.72 .72) translate(-556 -554)',FUR)+mound(C.ro,C.rd)+[[-54,-34,.62,16,C.in],[-30,-52,.56,20,C.go],[44,-30,.62,-14,C.in],[20,-24,.56,0,C.go]].map(a=>ear(...a)).join('')+torso(C.ro,C.rd,.92)+po(cr([[-43,-136],[0,-130],[41,-138],[41,-104],[0,-96],[-42,-104]],true,6),C.in)+br([[-42,-119],[0,-112],[41,-120]],3.6,C.go,1,1)+g('translate(0 -206)',herHead(-1,3)+scarf('#e2dcc6','#a4473a'))+reach(...hand,C.ro,C.ln,C.skin,prop);
// ---- things of the garden and of the work
const part=(s,a,b)=>cl((s-a)/(b-a));
const cedar=(x,y,z,k,sn)=>sh([[x-z*.42,y],[x-z*.2,y-z*1.1],[x,y-z*2.5],[x+z*.2,y-z*1.1],[x+z*.42,y]],k)+(sn?sh([[x-z*.3,y-z*.5],[x-z*.16,y-z*1.2],[x,y-z*2.5],[x+z*.05,y-z*1.3],[x-z*.05,y-z*.6]],sn):'');
const pagoda=(x,y,z,k,sn,win)=>g(`translate(${x} ${y}) scale(${z})`,po([[-34,0],[34,0],[34,8],[-34,8]],k)+[0,1,2,3,4].map(i=>{const b=-i*27,w=52-i*5.4,c=24-i*2.4;return po([[-c,b],[c,b],[c,b-18],[-c,b-18]],k)+(win>i/5?po([[-4,b-3],[4,b-3],[4,b-14],[-4,b-14]],'#e2b565'):'')+sh([[-w,b-13],[-w*.55,b-20],[-c+2,b-29],[c-2,b-29],[w*.55,b-20],[w,b-13],[0,b-17]],k)+sh([[-w+3,b-15],[-w*.55,b-22],[-c+3,b-30],[c-3,b-30],[w*.55,b-22],[w-3,b-15],[w*.4,b-20],[-w*.4,b-20]],sn)}).join('')+br([[0,-134],[0,-176]],4,k,1,.6)+[-144,-151,-158].map(v=>br([[-6,v],[6,v]],2.4,k,1,1)).join(''));
const shovel=()=>br([[-26,0],[150,0]],9,INK,1,1)+br([[-25,0],[150,0]],6,'#8a6148',1,1)+po([[142,-19],[216,-23],[222,0],[216,23],[142,19]],INK)+po([[145,-16],[213,-20],[218.5,0],[213,20],[145,16]],'#a67a58')+po([[145,6],[217,7],[213,20],[145,16]],'#7f5a43')+po([[203,-20],[213,-20],[218.5,0],[213,20],[203,19]],'#4d5b6a');
const Y=694;
const YY=742;
const CO='#2b4a68';
const CD='#1f3850';
const ol=(p,w=2.6)=>br(p,w,O,.5,.4);
const L='#d6e2e3',M='#a9c1cb',D='#86a4b4',O='#36576f'; // the snow in the light, in the half light, in the shade, and its line
const builder=(a,load,[hx,hy]=[98,-232])=>{const r=a*Math.PI/180,q=u=>[hx+Math.cos(r)*u,hy+Math.sin(r)*u],F=q(66),arm=(X,Y,k,d)=>sh([[-10,-330],[20,-326],[52,-292],[X-14,Y-12],[X-10,Y+12],[X-18,Y+50],[X-40,Y+56],[38,-226],[6,-244],[-6,-280]],k)+sh([[X-14,Y-12],[X-10,Y+12],[X-18,Y+50],[X-27,Y+53],[X-21,Y+10]],d)+br([[16,-327],[52,-292],[X-14,Y-12]],2.3)+br([[X-10,Y+12],[X-18,Y+50],[X-40,Y+56],[38,-226],[6,-244],[-6,-280]],2.4);
 return hisWalk({bare:1,nod:a>0?7:-6})+arm(F[0]-8,F[1]+2,'#1f3850','#182c40')+g(`translate(${f(hx)} ${f(hy)}) rotate(${a})`,shovel()+(load?sh([[146,-14],[158,-34],[184,-42],[208,-32],[216,-12],[180,-8]],L)+sh([[184,-42],[208,-32],[216,-12],[190,-10],[196,-24]],M):''))+fist(F[0],F[1],a+90,1,SKIN)+arm(hx-6,hy,'#2b4a68','#1f3850')+fist(hx,hy,a+90,1,SKIN)};
const BB='#cdbb7e';
const BB2='#8c8158';
const cane=(p,w=4.6,k=BB)=>br(p,w+2.6,INK,1,1)+br(p,w,k,1,1);
const arm=(X,Y,k,d)=>Y<-296?raised([22,-304],[X+6,Y],k,'#b3c1bf',INK,SKIN):sh([[-10,-330],[20,-326],[50,mix(-300,Y-30,.4)],[X-14,Y-12],[X-10,Y+12],[X-18,Y+50],[X-40,Y+56],[38,mix(-244,Y+10,.5)],[6,-244],[-6,-280]],k)+sh([[X-14,Y-12],[X-10,Y+12],[X-18,Y+50],[X-27,Y+53],[X-21,Y+10]],d)+br([[16,-327],[50,mix(-300,Y-30,.4)],[X-14,Y-12]],2.3)+br([[X-10,Y+12],[X-18,Y+50],[X-40,Y+56],[38,mix(-244,Y+10,.5)],[6,-244],[-6,-280]],2.4);
const his=(x,y,fx,lean,h1,h2,o={},hold='')=>shade(x,YY+2,56,9,.6)+g(`translate(${f(x)} ${y}) scale(${.6*fx} .6) rotate(${lean})`,(()=>{return hisWalk({bare:1,nod:o.nod||0})+arm(h2[0]-6,h2[1],CD,'#182c40')+fist(h2[0],h2[1],o.t??60,1,SKIN)+hold+arm(h1[0]-6,h1[1],CO,CD)+fist(h1[0],h1[1],o.t??60,1,SKIN)})());
const hers=(x,y,fx,lean,hand,rope='',nod=0)=>shade(x,YY+2,50,9,.6)+g(`translate(${f(x)} ${y}) scale(${.6*fx} .6) rotate(${lean})`,herWalk({hand,rope,lit:0,nod}));
const box=(x,h)=>op(E(x,YY+2,52,9,'#2a4b66'),.6)+po([[x-46,YY-h],[x+48,YY-h],[x+48,YY+2],[x-46,YY+2]],INK)+po([[x-44,YY-h+2],[x+46,YY-h+2],[x+46,YY],[x-44,YY]],'#7a5a47')+po([[x-44,YY-h+2],[x+46,YY-h+2],[x+46,YY-h+9],[x-44,YY-h+9]],'#a67a58')+br([[x-44,YY-20],[x+46,YY-21]],1.8,'#4a3b41',1,1);
// ---- the pair: the fox seen from the front, then the rooster, then the bamboo inside both. 0,0 is the middle of the foot
const mir=p=>p.map(([x,y])=>[-x,y]);
const RED='#a4473a';
const WA='#e9d8ab';
const WB='#d3cba9';
const CT=[[[44,-16],[92,-24],[124,-70],[124,-124],[146,-180]],[[38,-30],[80,-56],[106,-112],[102,-172],[122,-236]],[[30,-50],[62,-104],[82,-168],[80,-224],[95,-280]]];
const FB=[[0,6],[-60,5],[-82,-8],[-84,-52],[-68,-116],[-50,-172],[0,-196],[50,-172],[68,-116],[84,-52],[82,-8],[60,5]];
const FHD=[[0,-298],[-38,-292],[-62,-268],[-80,-228],[-48,-212],[-22,-186],[0,-179],[22,-186],[48,-212],[80,-228],[62,-268],[38,-292]];
const EA=[[-60,-266],[-66,-318],[-54,-358],[-28,-322],[-12,-292]];
const EI=[[-52,-276],[-56,-314],[-51,-338],[-34,-314],[-24,-292]];
const FT2=x=>g('rotate(-8 0 -190)',x);
const foxTails=n=>CT.slice(0,n).map((p,i)=>tail(p,24+2-i,0,[L,M,'#eaf0ea'])).join('');
const foxBody=()=>sh(FB,L)+clip(cr(FB,true,7),sh([[30,-200],[34,-120],[50,-70],[44,10],[110,10],[110,-200]],M)+sh([[64,-120],[70,-50],[62,10],[110,10],[110,-120]],D)+sh([[-5,-104],[5,-104],[8,-50],[5,4],[-5,4],[-8,-50]],M))+ol([...FB,FB[0]],2.6)
 +ol([[-40,-104],[-38,-50],[-41,-12]],2)+ol([[40,-104],[38,-50],[41,-12]],2)+ol([[-80,-46],[-58,-54],[-46,-30],[-46,2]],2.2)+ol([[80,-46],[58,-54],[46,-30],[46,2]],2.2)+[-1,1].map(d=>sh([[d*42,6],[d*44,-10],[d*24,-18],[d*5,-10],[d*4,6]],d<0?L:'#c6d7db')+ol([[d*42,6],[d*44,-10],[d*24,-18],[d*5,-10],[d*4,6]],2)+ol([[d*30,4],[d*30,-6]],1.4)+ol([[d*17,4],[d*17,-6]],1.4)).join('')+warmF();
const foxEars=()=>[EA,mir(EA)].map((p,i)=>sh(p,i?M:L)+ol(p,2.4)).join('')+[EI,mir(EI)].map(p=>sh(p,D)).join('');
const foxHead=()=>sh(FHD,L)+clip(cr(FHD,true,7),sh([[34,-300],[46,-250],[30,-214],[10,-176],[90,-176],[90,-300]],M))+ol([...FHD,FHD[0]],2.6);
const foxEyes=()=>[-1,1].map(d=>br([[d*44,-238],[d*36,-247],[d*25,-247],[d*17,-239]],4,INK,.45,.4)).join('')+sh([[-8,-209],[0,-212],[8,-209],[0,-200]],INK)+br([[-16,-198],[-8,-194],[0,-200]],2.2,O,.4,.6)+br([[16,-198],[8,-194],[0,-200]],2.2,O,.4,.6);
const foxRed=()=>[-1,1].map(d=>sh([[d*46,-250],[d*51,-262],[d*60,-269],[d*58,-256],[d*52,-247]],RED)).join('')+sh([[0,-284],[6,-274],[0,-262],[-6,-274]],RED);
const foxRice=()=>ear(56,-292,.95,24,C.go)+ear(64,-282,.8,56,C.go);
const bibF=()=>sh([[-50,-186],[0,-172],[50,-186],[62,-150],[38,-110],[0,-99],[-38,-110],[-62,-150]],RED)+sh([[34,-180],[50,-186],[62,-150],[38,-110],[10,-101],[30,-140]],'#7d3436')+br([[-50,-186],[-62,-150],[-38,-110],[0,-99],[38,-110],[62,-150],[50,-186]],2)+br([[-52,-187],[0,-171],[52,-187]],6,'#e2dcc6',1,1)+T(0,-138,1.2,sh([[0,-14],[9,0],[8,8],[0,13],[-8,8],[-9,0]],C.go)+br([[-8,3],[0,6],[8,3]],1.6,'#7a5326'));
const warmF=()=>sh([[-68,-52],[-72,-24],[-62,2],[-48,3],[-50,-22],[-58,-44]],WA)+sh([[-42,4],[-43,-9],[-30,-15],[-32,-5],[-28,5]],WB);
const HB=[[0,6],[-50,5],[-78,-14],[-88,-52],[-74,-98],[-44,-128],[-36,-166],[0,-196],[36,-166],[44,-128],[74,-98],[88,-52],[78,-14],[50,5]];
const HF=[[[-20,-116],[-34,-168],[-58,-206],[-88,-218],[-82,-190],[-68,-150],[-46,-100]],[[-36,-98],[-62,-144],[-92,-170],[-118,-170],[-106,-146],[-88,-118],[-60,-80]],[[-52,-78],[-84,-106],[-110,-116],[-128,-104],[-108,-90],[-84,-74],[-66,-56]]];
const WI=[[-66,-104],[-90,-64],[-88,-26],[-70,-10],[-54,-30],[-50,-66]];
const henTail=k=>{const p=HF[k];return sh(p,[L,L,'#c6d7db'][k])+clip(cr(p,true,7),sh(p.map(([x,y])=>[x+12,y+13]),M))+ol([...p,p[0]],2.4)};
const henBody=()=>sh(HB,L)+clip(cr(HB,true,7),sh([[18,-200],[22,-140],[46,-90],[52,-40],[30,10],[110,10],[110,-200]],M)+sh([[66,-110],[72,-50],[50,10],[110,10],[110,-110]],D))+ol([...HB,HB[0]],2.6)+warmH();
const henWings=()=>[WI,mir(WI)].map((p,i)=>sh(p,i?'#b4cad2':'#c9d9dc')+ol(p,2.4)).join('')+[-1,1].map(d=>ol([[d*84,-58],[d*73,-50],[d*60,-56]],1.8)+ol([[d*82,-40],[d*71,-32],[d*59,-37]],1.8)).join('');
const henDown=()=>[[-22,-44],[0,-36],[22,-44],[-11,-24],[11,-24]].map(([x,y])=>ol([[x-8,y],[x,y+5],[x+8,y]],1.8)).join('');
const henCap=()=>sh([[-27,-176],[-31,-206],[-25,-236],[0,-246],[25,-236],[31,-206],[27,-176],[0,-188]],INK)+sh([[-24,-180],[-28,-206],[-22,-233],[0,-242],[22,-233],[28,-206],[24,-180],[0,-191]],'#1b2b45')+br([[-23,-222],[0,-229],[23,-222]],1.5,'#5a6270')+br([[0,-229],[3,-212],[1,-200]],1.4,'#5a6270');
const henFace=()=>sh([[-17,-180],[-21,-200],[-10,-194],[0,-212],[10,-194],[21,-200],[17,-180],[0,-186]],RED)+br([[-17,-180],[-21,-200],[-10,-194],[0,-212],[10,-194],[21,-200],[17,-180]],2)
 +[-1,1].map(d=>br([[d*28,-157],[d*21,-164],[d*12,-157]],3.8,INK,.45,.4)+sh([[d*2,-138],[d*10,-134],[d*9,-120],[d*3,-122]],RED)+br([[d*2,-138],[d*10,-134],[d*9,-120],[d*3,-122]],1.6)).join('')+po([[-13,-148],[0,-157],[13,-148],[0,-132]],INK)+po([[-10,-148],[0,-154.5],[10,-148],[0,-146]],'#e8bd62')+po([[-9.5,-146.5],[0,-144],[9.5,-146.5],[0,-135]],'#b98a3c');
const henBib=()=>sh([[-47,-124],[0,-108],[47,-124],[62,-96],[36,-64],[0,-54],[-36,-64],[-62,-96]],'#2b4a68')+sh([[32,-118],[47,-124],[62,-96],[36,-64],[10,-56],[28,-84]],'#1f3850')+br([[-47,-124],[-62,-96],[-36,-64],[0,-54],[36,-64],[62,-96],[47,-124]],2)+br([[-49,-125],[0,-107],[49,-125]],5.6,'#e2dcc6',1,1)+g('translate(0 -80) rotate(38)',po([[-2,-8],[2,-8],[3,20],[-3,20]],'#b08a5a')+po([[-14,-16],[8,-17],[14,-12],[8,-5],[-14,-6]],'#d3dfdf'));
const warmH=()=>op(sh([[73,-34],[62,-27],[52,-14],[46,5],[62,5],[77,-13]],WA),.8);
const hoop=(y,a,w=4)=>br([[-a,y],[0,y-10],[a,y]],3.2,BB2,1,1)+cane([[-a,y],[0,y+9],[a,y]],w-.4);
const leaf=(p,wd)=>{const c=cr(p,false,8),n=c.length,w=u=>u<.62?wd*(.3+.7*Math.sin(u/.62*Math.PI/2)):wd*Math.pow(Math.max(0,Math.cos((u-.62)/.38*Math.PI/2)),.72),at=(i,d)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(n-1,i+1)],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1,z=w(i/(n-1))*d;return [c[i][0]-(b[1]-a[1])/h*z,c[i][1]+(b[0]-a[0])/h*z]},side=d=>[0,.18,.36,.54,.7,.84,.94,1].map(u=>at(Math.round(u*(n-1)),d));return cane(side(1),3.2,'#a0955f')+cane(side(-1),3.2,'#a0955f')+[.46,.74].map(u=>{const i=Math.round(u*(n-1));return cane([at(i,1),[c[i][0],c[i][1]+4],at(i,-1)],2.4,'#857c55')}).join('')};
const both=f=>()=>f(1)+f(-1);
const FR=[()=>cane([[-80,0],[0,9],[80,0]]),()=>cane([[-80,0],[-84,-52],[-68,-116],[-50,-172],[-30,-190]]),()=>cane([[80,0],[84,-52],[68,-116],[50,-172],[30,-190]]),both(d=>cane([[d*22,-190],[d*28,-110],[d*30,6]],4)),()=>hoop(-40,85),()=>hoop(-88,77),()=>hoop(-134,62),()=>hoop(-176,46),
 ()=>FT2(cane([...FHD.slice(0,7)])+cane([...FHD.slice(6),FHD[0]])),()=>FT2(cane([[-70,-246],[0,-236],[70,-246]],3.6)+cane([[0,-298],[3,-240],[0,-180]],3.6)),()=>FT2(cane(EA,3.8)),()=>FT2(cane(mir(EA),3.8)),...CT.map(p=>()=>leaf(p,23))];
const HR2=[()=>cane([[-74,0],[0,9],[74,0]]),()=>cane([[-74,0],[-88,-52],[-74,-98],[-44,-128],[-36,-166],[0,-196]]),()=>cane([[74,0],[88,-52],[74,-98],[44,-128],[36,-166],[0,-196]]),both(d=>cane([[d*6,-194],[d*20,-140],[d*30,-70],[d*28,6]],4)),()=>hoop(-40,86),()=>hoop(-88,78),()=>hoop(-128,44),()=>hoop(-160,37),...HF.map(p=>()=>cane(p.slice(0,4),3.2,'#a0955f')+cane(p.slice(3),3.2,'#a0955f'))];
const FT4=[[0,-80,80],[52,-84,84],[116,-68,68],[172,-50,50],[186,-24,24],[228,-76,76],[268,-60,60],[292,-36,36]];
const HT4=[[0,-74,74],[52,-88,88],[98,-74,74],[128,-44,44],[166,-36,36],[192,-8,8]];
const rim=(t,yc)=>{const y=-yc;for(let i=0;i<t.length-1;i++)if(y>=t[i][0]&&y<=t[i+1][0]){const u=(y-t[i][0])/(t[i+1][0]-t[i][0]),a=mix(t[i][1],t[i+1][1],u),b=mix(t[i][2],t[i+1][2],u);return sh([[a+1,yc+3],[mix(a,b,.25),yc-8],[mix(a,b,.55),yc-5],[mix(a,b,.8),yc-9],[b-1,yc+3],[mix(a,b,.7),yc+10],[mix(a,b,.3),yc+11]],'#eef4ee')+br([[a+1,yc+4],[mix(a,b,.3),yc+12],[mix(a,b,.7),yc+11],[b-1,yc+4]],2.4,D,.6,.6)}return ''};
const filled=(yc,q)=>{const e=[[-240,yc+4],[-160,yc-5],[-90,yc+6],[-30,yc-5],[30,yc+5],[90,yc-6],[150,yc+4],[250,yc-3]];return clip([...cr(e,false,6),[260,yc],[260,40],[-260,40],[-260,yc]],q)};
// ---- the lantern, the only light
const lit=()=>sh([[-92,4],[-58,-10],[-6,-14],[52,-10],[88,3],[60,17],[4,23],[-56,18]],WB)+sh([[-54,4],[-26,-6],[6,-8],[38,-4],[54,4],[30,12],[-2,15],[-34,12]],WA);
const lamp=()=>(E(0,3,24,5,'#8d8f86')+po([[-21,3],[-18,-66],[18,-66],[21,3]],'#2b2430')+po([[-16.5,-5],[-14.5,-60],[-1.6,-60],[-1.8,-5]],'#f0cf86')+po([[1.8,-5],[1.6,-60],[14.5,-60],[16.5,-5]],'#e2b565')+sh([[-9,-8],[-10,-26],[-5,-40],[0,-46],[6,-38],[10,-24],[9,-8]],'#f9e9bd')+po([[-1.6,-5],[-1.4,-60],[1.4,-60],[1.6,-5]],'#2b2430')+br([[-17,-34],[17,-34]],2.2,'#2b2430',1,1)+po([[-23,-64],[-19,-71],[19,-71],[23,-64]],'#2b2430')+sh([[-22,-69],[-14,-78],[0,-81],[13,-78],[22,-69],[8,-68],[-9,-68]],'#dfe7e2'));
// ---- the work, step by step, drawn round 356,700. Whatever stands in a row below is what the picture shows at that step
const FX=438,FZ=.9,HX=278,HZ=1.13;
/** How many canes of FR and HR2 stand: first a ring on the ground, then what stands on it, then what ties it together, from the bottom up. */
const FOX=[0,1,3,5,7,8,10,12,15],HEN=[0,1,3,5,7,8,10,11,11],LAST=FOX.length-1;
/** From LAST on: how high the snow stands in the bodies. Each is packed whole before the next part begins. */
const FOXUP=[12,-46,-96,-146,-206],HENUP=[12,-36,-72,-106,-140,-172,-206],up=(L,i)=>L[Math.max(0,Math.min(L.length-1,i-LAST))];
/** From which step on a part is of snow, and what is put on it at the end. */
const ON={head:13,headUp:14,ears:15,tails:16,henTails:[16,15,15],wings:15,henFace:17,foxEyes:17,henCap:18,henBib:18,foxRed:18,foxBib:19,foxRice:19};
const step=s=>Math.round(s*STEPS);
const at=s=>{const i=step(s);return {canes:[FOX,HEN].map(L=>L[Math.min(LAST,i)]),snow:i>LAST,white:i>=ON.tails,hen:i>=ON.henBib,fox:i>=ON.foxRice}};
function pair(i){const {canes:[nf,nh]}=at(i/STEPS),yf=up(FOXUP,i),yh=up(HENUP,i),has=k=>i>=ON[k];
 const bars=(R,n,a,b)=>R.slice(a,Math.max(a,Math.min(n,b))).map(q=>q()).join(''),tie=([x,y])=>po([[x-4,y-3],[x+3,y-5],[x+5,y+3],[x-3,y+5]],'#6b3f39'),ties=p=>i<LAST?'':p.flatMap(([x,y])=>[[-x,y],[x,y]]).map(tie).join('');
 // the tails stand behind the rest
 let a=has('tails')?foxTails(3):bars(FR,nf,12,15);
 a+=yf<-200?foxBody():bars(FR,nf,0,8)+ties([[84,-42],[76,-88],[62,-134],[29,-81],[27,-126],[30,-33]])+(yf<0?filled(yf,foxBody())+rim(FT4,yf):'');
 a+=has('ears')?FT2(foxEars()):bars(FR,nf,10,12);
 a+=has('headUp')?FT2(foxHead()):bars(FR,nf,8,10)+(has('head')?FT2(filled(-238,foxHead())+rim(FT4,-238)):'');
 if(has('foxBib'))a+=bibF();
 a+=FT2((has('foxEyes')?foxEyes():'')+(has('foxRed')?foxRed():'')+(has('foxRice')?foxRice():''));
 let b=[0,1,2].map(k=>i>=ON.henTails[k]?henTail(k):bars(HR2,nh,8+k,9+k)).join('');
 b+=yh<-200?henBody():bars(HR2,nh,0,8)+ties([[86,-42],[78,-88],[44,-128],[26,-81],[29,-33]])+(yh<0?filled(yh,henBody())+rim(HT4,yh):'');
 b+=(has('wings')?henWings():'')+(has('henFace')?henDown():'')+(has('henCap')?henCap():'')+(has('henFace')?henFace():'')+(has('henBib')?henBib():'');
 return g(`translate(${FX} ${Y}) scale(${FZ}) rotate(-5)`,a)+g(`translate(${HX} ${Y+6}) scale(${HZ}) rotate(6)`,b)}
// where a point of the fox or of the rooster lies for the two who build them, so that their hands are where the work is
const turned=([x,y],a)=>{const r=a*Math.PI/180;return [x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)]};
const seen=([x,y])=>[(366+.86*(x-356)-364)/.82+364,(532+.86*(y-700)-574)/.82+744];
const onFox=(x,y)=>{if(y<-190){const [u,v]=turned([x,y+190],-8);x=u;y=v-190}const [u,v]=turned([x,y],-5);return seen([FX+u*FZ,Y+v*FZ])};
const onHen=(x,y)=>{const [u,v]=turned([x,y],6);return seen([HX+u*HZ,Y+6+v*HZ])};
const lump=(x,y,z=1.1)=>T(x,y,z,sh([[-14,4],[-10,-10],[2,-14],[13,-7],[14,6],[0,10]],L)+ol([[-14,4],[-10,-10],[2,-14],[13,-7]],2));
/** A basket, `full` of snow from 0 to 1. */
const basket=full=>(full?sh([[-27,-34],[-18,-36-14*full],[2,-38-18*full],[20,-37-12*full],[28,-34],[0,-28]],L)+sh([[8,-37-17*full],[20,-37-12*full],[28,-34],[6,-30]],M):E(0,-36,28,4.5,'#5e5136'))+sh([[-30,-36],[0,-31],[30,-36],[25,-6],[14,2],[-14,2],[-25,-6]],'#8c7a52')+br([[-31,-36],[0,-32],[31,-36]],5,'#b3a06c',1,1)+[-18,-7,5,16].map(a=>br([[a*1.2,-33],[a,0]],1.6,'#5e5136',1,1)).join('')+[-24,-13].map(a=>br([[-28,a],[0,a+4],[28,a]],1.6,'#5e5136',1,1)).join('')+br([[-31,-36],[25*-1,-6],[-14,2],[14,2],[25,-6],[31,-36]],2);
const brushOf=(a,k)=>g(`rotate(${a})`,br([[-30,0],[84,0]],7,INK,1,1)+br([[-29,0],[83,0]],4.4,'#a98a55',1,1)+sh([[82,-5],[96,-6],[112,0],[96,6],[82,5]],k)+br([[82,-5],[96,-6],[112,0],[96,6],[82,5]],1.6));
const BOX=46;
/** He at his work, his hand on `t`. `on` is how high he stands, `x` where, when it is not an arm's length away. */
const heAt=(t,{on=0,x=t[0]+70,nod=0,hold='',low=34,grip=60}={})=>{const h=[(x-t[0])/.6,(t[1]-(YY-on))/.6];return (on?box(x,on):'')+his(x,YY-on,-1,0,h,[h[0]-14,h[1]+low],{nod,t:grip},hold&&g(`translate(${f(h[0])} ${f(h[1])})`,hold))};
const heDown=(t,x=t[0]+64)=>shade(x,YY+2,60,9,.6)+g(`translate(${f(x)} ${YY}) scale(-.6 .6)`,heKneel([(x-t[0])/.6,(t[1]-YY)/.6],''));
/** With the shovel: its blade is over `t`, and tilts as much as that takes. */
const heDigs=(t,{on=0,x=t[0]+150,load=1}={})=>{const X=(x-t[0])/.6,V=(t[1]-(YY-on))/.6,hx=92,c=Math.min(1,(X-hx)/184),w=184*Math.sqrt(1-c*c),hy=[V+w,V-w].sort((p,q)=>Math.abs(p+235)-Math.abs(q+235))[0];
 return (on?box(x,on):'')+shade(x,YY+2,52,9,.6)+g(`translate(${f(x)} ${YY-on}) scale(-.6 .6)`,builder(Math.atan2(V-hy,X-hx)*180/Math.PI,load,[hx,hy]))};
const sheAt=(t,{on=0,x=t[0]-66,nod=0,hold=''}={})=>{const h=[(t[0]-x)/.6,(t[1]-(YY-on))/.6];return (on?box(x,on):'')+hers(x,YY-on,1,0,h,hold&&hold(...h),nod)};
const sheDown=(t,{x=t[0]-62,prop=''}={})=>shade(x,YY+2,60,9,.6)+g(`translate(${f(x)} ${YY}) scale(.6)`,sheKneel([(t[0]-x)/.6,(t[1]-YY)/.6],prop&&prop((t[0]-x)/.6,(t[1]-YY)/.6)));
const patting=(x,y)=>lump(x+12,y-6,1.5);
/** The two at work: he on the right at the fox, she on the left at the rooster. */
const HIS=[
 ()=>his(592,YY,-1,3,[128,-150],[118,-134],{nod:4},cane([[96,-132],[150,-150],[196,-196],[214,-250]],7)),
 ()=>heDown(onFox(80,-2)),
 ()=>heAt(onFox(56,-160),{x:580}),
 ()=>heDown(onFox(83,-44)),
 ()=>heAt(onFox(62,-134)),
 ()=>heAt(onFox(47,-178)),
 ()=>heAt(onFox(76,-226),{on:BOX,nod:-3}),
 ()=>heAt(onFox(60,-268),{on:BOX,nod:-6}),
 ()=>heAt(onFox(122,-120),{x:606,nod:4}),
 ()=>heDown(onFox(74,-40)),
 ()=>heDigs(onFox(14,-114)),
 ()=>heDigs(onFox(14,-164)),
 ()=>heDigs(onFox(10,-214)),
 ()=>heDigs(onFox(14,-258),{on:BOX}),
 ()=>heAt(onFox(72,-236),{on:BOX,nod:-3}),
 ()=>heAt(onFox(58,-296),{on:BOX,nod:-8}),
 ()=>heAt(onFox(122,-120),{x:606,nod:4}),
 ()=>heAt(onFox(88,-206),{on:BOX,nod:-3,x:578,hold:brushOf(-8,INK)}),
 ()=>heAt(onFox(106,-232),{on:BOX,nod:-4,x:582,hold:brushOf(-22,RED)}),
 ()=>shade(592,YY+2,52,9,.6)+g(`translate(592 742) scale(-.6 .6)`,g('translate(100 6) rotate(92) translate(-222 0)',shovel())+hisWalk({rest:1,nod:-6}))];
const HERS=[
 ()=>hers(136,YY,1,3,[104,-140],cane([[80,-110],[104,-140],[138,-166],[160,-206]],6),5),
 ()=>sheDown(onHen(-74,-2)),
 ()=>sheAt(onHen(-60,-114)),
 ()=>sheDown(onHen(-86,-42)),
 ()=>sheAt(onHen(-46,-126)),
 ()=>sheAt(onHen(-37,-162),{nod:-3}),
 ()=>sheAt(onHen(-90,-122),{x:136}),
 ()=>sheAt(onHen(-78,-88)),
 ()=>sheAt([198,612],{x:140,nod:5,hold:(x,y)=>T(x+22,y+26,1.5,basket(1))}),
 ()=>sheDown(onHen(-74,-44),{prop:patting}),
 ()=>sheDown(onHen(-70,-80),{prop:patting}),
 ()=>sheAt(onHen(-58,-112),{hold:patting,nod:5}),
 ()=>sheAt(onHen(-38,-146),{hold:patting}),
 ()=>sheAt(onHen(-26,-178),{hold:patting,nod:-3}),
 ()=>sheAt(onHen(-22,-196),{on:BOX,hold:patting}),
 ()=>sheAt(onHen(-92,-92),{x:134,nod:3}),
 ()=>sheAt(onHen(-78,-196),{x:138,nod:-8}),
 ()=>sheAt(onHen(-30,-150),{on:BOX,nod:4}),
 ()=>sheAt(onHen(-29,-204),{on:BOX}),
 ()=>hers(136,YY,1,2,[72,-226],'',-3)];
/** What lies ready on the ground gets less while they work: canes, then two baskets of snow. The shovel lies there until he takes it. */
const CANES=[12,11,10,8,6,5,3,1,0],SNOW=[1,.8,.55,.3,1,.8,.5,.2,0,0,0,0];
function ground(i){let q='';
 if(i<LAST)q+=g('translate(236 748) rotate(-3)',[...Array(CANES[i]).keys()].map(k=>cane([[-58+(k*7)%11,-Math.floor(k/3)*7-(k%3)*4+4],[50-(k*5)%9,-Math.floor(k/3)*7-(k%3)*4+6]],5,k%2?'#a89a66':BB)).join(''));
 if(i>LAST)q+=T(278,YY+13,.8,op(E(0,2,36,7,'#4b7089'),.6)+basket(SNOW[Math.min(SNOW.length-1,i-LAST-1)]));
 if((i<10||i>13)&&i!==19)q+=op(E(442,YY+13,54,5,'#4b7089'),.5)+g(`translate(396 ${YY+9}) rotate(2) scale(.45 .34)`,shovel());
 return q}
const crew=i=>ground(i)+(i<STEPS?HIS[i]()+HERS[i]():'');
const garden=s=>{let v=sky('#0c1c37','#1f4766','#6f9bad',400);
 v+=sh([[330,330],[420,292],[500,262],[560,250],[620,262],[727,240],[727,460],[330,460]],'#3c6a85');
 v+=sh([[-20,300],[50,268],[104,238],[160,221],[214,219],[262,233],[302,254],[344,262],[396,270],[452,296],[540,318],[640,322],[727,316],[727,480],[-20,480]],'#1d425f');
 v+=sh([[-20,302],[50,270],[104,239],[160,221],[214,219],[262,233],[302,254],[344,262],[396,270],[452,296],[540,318],[452,304],[396,281],[344,274],[300,268],[258,247],[212,232],[162,235],[108,254],[54,284]],'#38657f');
 seed(3);for(let i=0;i<46;i++){const x=rr(70,560),top=x<190?mix(268,221,cl((x-60)/120)):mix(221,318,cl((x-214)/320)),y=mix(top+24,372,R());v+=cedar(x,y,rr(7,12),'#173852',i%4===1?'#3b6680':'')}
 // mist in long flat bands, as the old prints have it
 const mist=(x0,x1,y,h,k)=>sh([[x0,y],[x0+26,y-h],[mix(x0,x1,.5),y-h-1],[x1-26,y-h],[x1,y],[x1-26,y+h],[mix(x0,x1,.5),y+h+1],[x0+26,y+h]],k);
 v+=mist(-40,300,346,6,'#3f6d87')+mist(430,780,334,6,'#4a7890');
 // the town, its windows, and the pagoda under the pine
 v+=sh([[-20,372],[200,364],[420,370],[727,362],[727,480],[-20,480]],'#234b67');seed(77);const hs=[];for(let r=0;r<4;r++)for(let x=60+rr(0,14);x<680;x+=rr(27,42)*(.72+r*.13))hs.push([x,374+r*13+rr(-2,2),(.72+r*.13)*rr(.85,1.2),R(),r]);
 let pg=0;for(const [x,y,z,l,r] of hs){if(!pg&&r>1){v+=pagoda(588,402,1,'#132c45','#a3bcc8',part(s,.3,.98));pg=1}
  const w=14*z,h=9*z;v+=po([[x-w,y],[x+w,y],[x+w,y-h],[x-w,y-h]],'#142d46')+po([[x-w*1.25,y-h],[x+w*1.25,y-h],[x+w*.7,y-h*2],[x-w*.7,y-h*2]],['#6d93a7','#7c9fb1','#5f879d'][(l*31|0)%3])+(l<.08+.7*s&&(s>.62||Math.abs(x-366)>196)?po([[x-w*.45,y-1.4*z],[x+w*.1,y-1.4*z],[x+w*.1,y-h*.84],[x-w*.45,y-h*.84]],l*77%1<.3?'#f2d9a0':'#e2b565'):'')}
 // the garden wall: earth, five pale lines, a roof of tiles under snow
 v+=po([[-10,424],[740,424],[740,480],[-10,480]],'#38566f')+po([[-10,424],[740,424],[740,434],[-10,434]],'#22394f')+[441,448,455,462].map(y=>br([[-10,y],[360,y+.6],[740,y]],1.6,'#64849a',1,1)).join('')+[70,170,270,370,470,570,670].map(x=>po([[x-4,430],[x+4,430],[x+4,478],[x-4,478]],'#22394f')).join('');
 v+=po([[-10,416],[740,416],[740,427],[-10,427]],'#152a40')+[...Array(50)].map((_,i)=>E(10+i*15,425,4,3.4,'#2b4860')).join('')+sh([[-20,419],[-20,406],[80,403],[180,406],[300,402],[430,406],[560,402],[660,406],[760,403],[760,419],[640,415],[540,420],[420,415],[300,420],[180,415],[80,420]],'#c3d3d9')+br([[-20,418],[80,419],[180,414],[300,419],[420,414],[540,419],[640,414],[760,418]],2.2,'#7f9fb1',1,1);
 // clipped bushes under snow, then the raked white of the garden
 v+=sh([[0,480],[180,472],[380,478],[560,470],[727,478],[727,660],[0,660]],'#8dabbb');
 v+=[[112,486,40,26],[166,492,30,18],[604,484,44,29],[556,492,28,17]].map(([x,y,w,h])=>sh([[x-w,y],[x-w*.86,y-h*.6],[x-w*.3,y-h],[x+w*.35,y-h*.96],[x+w*.88,y-h*.55],[x+w,y]],'#1f4a55')+sh([[x-w*.9,y-h*.42],[x-w*.76,y-h*.74],[x-w*.3,y-h*1.12],[x+w*.35,y-h*1.08],[x+w*.8,y-h*.68],[x+w*.92,y-h*.4],[x+w*.4,y-h*.56],[x-w*.1,y-h*.42],[x-w*.5,y-h*.58]],'#cbd9dd')).join('');
 v+=sh([[0,494],[170,488],[380,494],[560,486],[727,494],[727,660],[0,660]],'#a3bdc8')+sh([[0,556],[180,546],[380,554],[727,544],[727,660],[0,660]],'#bccfd5');
 // when they have gone inside, their steps show the way they took
 if(s>=1)v+=[[250,566,8],[262,577,4],[244,586,8],[256,597,4],[486,564,-8],[474,575,-4],[492,584,-8],[480,595,-4]].map(([x,y,a])=>g(`translate(${x} ${y}) rotate(${a})`,E(0,0,8,3.4,'#7f9fb0')+E(1,1.6,6.4,1.7,'#d3e0e2'))).join('');
 return v};
const pine=()=>{const W1='#4d3d42',b1=[[650,60],[590,98],[540,112],[488,116],[436,132]],b2=[[566,106],[536,142],[498,158]],b3=[[512,115],[482,90],[446,84]],up=(p,w)=>br(p.map(([x,y])=>[x,y-w*.36]),w*.45,'#a9c2cc',.9,.2);
 let v=br(b1,17,INK,1,.25)+br(b2,11,INK,1,.3)+br(b3,10,INK,1,.3)+br(b1,13,W1,1,.2)+br(b2,7.5,W1,1,.3)+br(b3,6.5,W1,1,.3)+up(b1,12)+up(b2,7)+up(b3,6);
 for(const [a,b,w] of [[440,84,40],[428,134,44],[492,164,40],[556,134,30],[520,84,30]]){
  v+=[...Array(17)].map((_,i)=>{const t=i/8-1;return br([[a+t*w*.9,b-3],[a+t*w*1.02,b+5+(1-t*t)*3],[a+t*w*1.16,b+9+(1-t*t)*7]],3.2,i%2?'#2a5f57':'#1f4c4b',1,.15)}).join('')+sh([[a-w,b+3],[a-w*.7,b-9],[a-w*.2,b-13],[a+w*.3,b-10],[a+w*.75,b-9],[a+w,b+3],[a+w*.5,b+8],[a-w*.4,b+8]],'#24564f')
   +sh([[a-w*.96,b],[a-w*.72,b-14],[a-w*.34,b-19],[a+w*.04,b-16],[a+w*.4,b-20],[a+w*.78,b-12],[a+w*.96,b],[a+w*.62,b+1],[a+w*.4,b-4],[a+w*.05,b+1],[a-w*.35,b-4],[a-w*.66,b+1]],'#cbd9dd')}
 return v};
const cupIn=(x,y)=>po([[x-13,y-18],[x+13,y-18],[x+9.5,y+4],[x-9.5,y+4]],INK)+po([[x-10.6,y-15.6],[x+10.6,y-15.6],[x+7.6,y+1.6],[x-7.6,y+1.6]],'#cfd8d2')+E(x,y-17,11,3,'#6f8f62');
const circle=(x,y,r,n=40)=>[...Array(n+1)].map((_,i)=>[x+Math.cos(i/n*6.28319)*r,y+Math.sin(i/n*6.28319)*r]);
// a line of light along the back of his cap, or black would stand on black
const CAPLIGHT=g('translate(0 -210) rotate(5) translate(-176 -494)',br([[146,442],[137,396],[136,348],[152,339],[180,346]],2.2,'#7f98a8',.7,.4));
/** The whole picture at `s` of the session. `gone` is the moment between the last two: nobody is outside any more, and nobody inside yet. `front` is the two of them at the end and nothing else. */
function room(s,gone=false,front=false){const X=364,Yc=322,RR=286,end=s>=1&&!gone;let q=`<rect width="${W}" height="${H}" fill="#162238"/>`;
 seed(4);for(let i=0;i<70;i++){const x=rr(0,727),y=rr(0,640);q+=br([[x,y],[x+rr(10,46),y+rr(-2,2)]],1.2,'#1f2f49',.2,.2)}
 let v=garden(s);
 v+=op(E(368,532,186,13,'#5d8299'),.5)+g('translate(364 560) scale(.9)',lit())+g('translate(366 532) scale(.86) translate(-356 -700)',pair(step(s)))+g('translate(364 560) scale(.86)',lamp());
 v+=g('translate(364 574) scale(.82) translate(-364 -744)',crew(step(s)));
 // a pine branch from above, heavier with snow the longer it snows
 v+=pine();
 q+=E(X,Yc,RR+17,RR+17,INK)+E(X,Yc,RR+14,RR+14,'#5a4043')+E(X-2,Yc-3,RR+6,RR+6,'#7a5a50')+clip(circle(X,Yc,RR),v)+br(circle(X,Yc,RR),4,INK,1,1);
 // floor: straw mats, the light of the snow lying on them
 q+=po([[0,622],[727,620],[727,640],[0,642]],'#43313a')+po([[0,622],[727,620],[727,625],[0,627]],'#6a5050')+po([[0,641],[727,639],[727,836],[0,836]],'#33484f')+sh([[150,672],[260,652],[364,648],[470,652],[580,672],[640,720],[600,770],[364,784],[130,770],[90,720]],'#55707a')+sh([[210,682],[364,664],[520,682],[560,722],[500,760],[364,768],[230,760],[168,722]],'#637e86');
 seed(8);for(let i=0;i<120;i++){const x=rr(0,727),y=rr(650,776);q+=br([[x,y],[x+rr(14,40),y]],1,'#2b3f47',.3,.3)}
 // brazier with the kettle between them
 const Y=740,cu=(x,k,d)=>op(E(x,Y+6,96,12,'#1b2c36'),.6)+sh([[x-88,Y-6],[x-60,Y-18],[x,Y-22],[x+60,Y-18],[x+88,Y-6],[x+80,Y+6],[x,Y+11],[x-80,Y+6]],INK)+sh([[x-84,Y-6],[x-58,Y-15],[x,Y-19],[x+58,Y-15],[x+84,Y-6],[x+76,Y+3],[x,Y+8],[x-76,Y+3]],k)+sh([[x-84,Y-5],[x,Y+1],[x+84,Y-5],[x+76,Y+3],[x,Y+8],[x-76,Y+3]],d);
 q+=cu(122,'#8e4336','#6d332f')+cu(606,'#2f5a7e','#234563');
 const cup=(x,y)=>po([[x-11,y-16],[x+11,y-16],[x+8,y],[x-8,y]],INK)+po([[x-9,y-14],[x+9,y-14],[x+6.6,y-2],[x-6.6,y-2]],'#cfd8d2')+E(x,y-15,9.6,2.6,'#6f8f62');
 q+=op(E(364,Y+4,66,10,'#1b2c36'),.7)+po([[318,Y-44],[410,Y-44],[402,Y+2],[326,Y+2]],INK)+po([[321,Y-41],[407,Y-41],[400,Y-1],[329,Y-1]],'#7a4f3e')+po([[321,Y-41],[407,Y-41],[405,Y-32],[323,Y-32]],'#a4775a')+E(364,Y-43,40,6,'#3a2a2c')+E(364,Y-43,27,3.8,'#e08038')
  +sh([[334,Y-54],[340,Y-78],[352,Y-88],[376,Y-88],[388,Y-78],[394,Y-54],[380,Y-46],[348,Y-46]],INK)+sh([[338,Y-56],[344,Y-76],[354,Y-85],[364,Y-85],[354,Y-70],[352,Y-52]],'#3d4f63')+po([[354,Y-93],[374,Y-93],[377,Y-86],[351,Y-86]],'#46586b')+br([[392,Y-66],[406,Y-74],[411,Y-84]],7,INK,1,.7)+br([[342,Y-82],[348,Y-112],[364,Y-120],[380,Y-112],[386,Y-82]],3.4,INK,1,1)
  +op(br([[411,Y-90],[404,Y-116],[418,Y-140],[408,Y-168]],9,'#c7d6da',.1,.1),.5);
 if(end){const two=g(`translate(124 ${Y-10}) scale(.86)`,sheKneel([92,-150],cupIn(100,-158)))+g(`translate(600 ${Y-10}) scale(-.86 .86)`,heKneel([92,-150],cupIn(100,-158))+CAPLIGHT);if(front)return two;q+=two}
 else q+=cup(232,Y+2)+cup(496,Y+2);
 return q}
module.exports={room,STEPS,at,kit:{inSpring,mix,cl,g,op,clip,grad,C,sky,fist,furs,FUR,herWalk,hisWalk,cedar,heKneel,sheKneel,cupIn,CAPLIGHT}};
if(require.main===module)(async()=>{const {chromium}=require('playwright'),Q=[...Array(STEPS+3).keys()],b=await chromium.launch();
 await Promise.all([1,2,3,4].map(async()=>{const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});while(Q.length){const i=Q.shift();
  await p.setContent(`<body style="margin:0"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${room(Math.min(1,i/STEPS),i===STEPS+1,i===STEPS+2)}</svg>`);await p.screenshot({path:`work/forge/window${i}.png`,omitBackground:true})}}));await b.close()})();
