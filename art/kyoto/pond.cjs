/** The timer on a spring night: cherry blossom at the temple pond. The smith lights five lanterns, the fox spirit carries the light, and over each lantern
 *  the weeping cherry comes out of the dark. In the water she is a fox. Drawn in parts, because the app moves some of them: see "The pond" in README.md. */
const fs=require('fs'),path=require('path'),{brush}=require('./forge.cjs'),{W,H,f,R,rr,seed,INK,cr,sh,po,br,T,E,SKIN}=brush;
const {inSpring,mix,cl,g,op,clip,grad,sky,fist,furs,FUR,herWalk,heKneel,sheKneel,cupIn,CAPLIGHT}=require('./window.cjs').kit,{halo,lamp}=require('./festival.cjs');
/** B is the edge of the bank, M the line the water mirrors in, F where the two stand. LAMPS are the places of the lanterns, FROM and TO the ends of the crown. */
const B=486,M=B+5,F=B-9,Z=.56,LAMPS=[124,202,280,358,436],FROM=178,TO=727;
const hex=k=>[1,3,5].map(i=>parseInt(k.slice(i,i+2),16)),blend=(a,b,t)=>{const p=hex(a),q=hex(b);return '#'+p.map((v,i)=>Math.round(mix(v,q[i],t)).toString(16).padStart(2,'0')).join('')};
const LIT=['#d58f9d','#e8b3b6','#f6d9d0'],DIM=['#3f4d6d','#50597a','#666b88'],MID=['#7d5c83','#a57d9d','#c9a1b3'];
/** The three inks of a blossom, from the dark, 0, to the light of a lantern, 1. */
const pinks=t=>LIT.map((k,i)=>t<.5?blend(DIM[i],MID[i],cl(t*2)):blend(MID[i],k,cl(t*2-1)));
const dab=(x,y,z,k)=>sh([[x-z,y-z*.2],[x-z*.3,y-z*.9],[x+z*.8,y-z*.6],[x+z*.9,y+z*.4],[x,y+z*.9]].map(([a,b])=>[a+rr(-.2,.2)*z,b+rr(-.2,.2)*z]),k);
const bark='#2a2638',barkl='#4c4152';
/** A standing paper lantern on the ground. */
const andon=(x,y,z,on)=>T(x,y,z,(on?halo(0,-26,74,'#e8ad60',.4,60):'')+po([[-15,0],[15,0],[13,-54],[-13,-54]],INK)+po([[-11.5,-5],[-1.2,-5],[-1.2,-49],[-10.5,-49]],on?'#f2d08a':'#50677c')+po([[1.2,-5],[11.5,-5],[10.5,-49],[1.2,-49]],on?'#dfa958':'#435a70')+(on?sh([[-6,-8],[-7,-24],[0,-38],[7,-24],[6,-8]],'#fbeec6'):'')+br([[-12,-28],[12,-28]],1.6,INK,1,1)+po([[-17,-53],[17,-53],[13,-59],[-13,-59]],INK));
/** Her hand lantern, hung from a short stick held at the hand, or in the fox's mouth. */
const handLamp=(x,y)=>br([[x-14,y+6],[x+44,y-20]],5,'#7a5a47',1,1)+br([[x+43,y-20],[x+43,y+4]],2,INK,1,1)+lamp(x+43,y+28,21,1,{hr:3.4,halo:.36});
const kneel=(who,x,y,fx,h,prop='')=>g(`translate(${x} ${y}) scale(${Z*fx} ${Z})`,who(h,prop)+(who===heKneel?CAPLIGHT:''));
const whiteFox=(x,y,z,fx=1)=>g(`translate(${x} ${y}) scale(${z*fx} ${z})`,furs('translate(-34 -40) scale(-.74 .7) translate(-556 -554)',FUR)
 +sh([[-36,0],[-46,-50],[-38,-110],[-14,-160],[4,-196],[30,-200],[44,-160],[42,-90],[46,0],[20,2],[4,-4],[-10,2]],'#c4d0cd')+sh([[-36,0],[-46,-50],[-38,-110],[-22,-140],[-20,-70],[-8,0]],'#93aab2')+br([[20,-6],[18,-70],[26,-120]],2.4,'#7f99a6')
 +sh([[-2,-190],[-6,-226],[8,-250],[34,-252],[52,-236],[84,-216],[86,-208],[56,-200],[34,-184],[14,-178]],'#d5ddd6')+sh([[2,-240],[-4,-288],[20,-256]],'#d5ddd6')+sh([[22,-250],[26,-292],[42,-248]],'#c4d0cd')+sh([[4,-246],[1,-272],[14,-254]],'#a88a88')+E(84,-213,4,3.4,INK)+br([[38,-230],[46,-233],[54,-228]],3.4,INK,.4,.4));

/** What does not change: sky, moon, hills and the pagoda. */
const back=()=>{let q=sky('#0e1c37','#21435f','#64899a',B);
  q+=halo(112,104,120,'#a9b9b3',.3)+E(112,104,27,27,'#cbccb8')+op(sh([[88,112],[104,106],[126,110],[137,104],[134,118],[118,129],[100,127]],'#a9b3a8'),.5)+op(sh([[30,126],[80,118],[140,122],[178,116],[196,121],[140,130],[84,128]],'#547588'),.8);
  q+=sh([[-20,446],[70,398],[180,372],[290,396],[380,414],[500,378],[610,352],[727,380],[760,400],[760,500],[-20,500]],'#2b536d')+sh([[-20,470],[110,440],[240,452],[380,436],[540,448],[760,430],[760,500],[-20,500]],'#1e435c');
  // the pagoda of To-ji: five roofs, each a little smaller, with the walls in shadow under them
  {const K1='#3c6680',K2='#214860',K3='#527f94';let p=po([[-40,0],[40,0],[46,12],[-46,12]],K1);for(let i=0;i<5;i++){const b=-i*44,wl=33-i*3.4,e=66-i*6.2;p+=po([[-wl,b],[wl,b],[wl,b-26],[-wl,b-26]],K2)+[-.62,0,.62].map(u=>po([[u*wl-3.6,b-3],[u*wl+3.6,b-3],[u*wl+3.6,b-15],[u*wl-3.6,b-15]],'#2f5a73')).join('')+po([[-wl-5,b-1],[wl+5,b-1],[wl+5,b-5],[-wl-5,b-5]],K1)
    +po(cr([[-e-5,b-27],[-e*.8,b-25],[-wl,b-24],[wl,b-24],[e*.8,b-25],[e+5,b-27]],false,4).concat(cr([[e+5,b-28],[e*.62,b-35],[wl*.7,b-45],[-wl*.7,b-45],[-e*.62,b-35],[-e-5,b-28]],false,4)),K1)+br([[-e-4,b-28],[-e*.62,b-35],[-wl*.7,b-45]],2.4,K3,.4,.8)+br([[e+4,b-28],[e*.62,b-35],[wl*.7,b-45]],2.4,K3,.4,.8)}
   p+=br([[0,-220],[0,-286]],4,K1,1,.5)+[0,1,2,3,4,5,6].map(i=>br([[-7+i*.5,-234-i*6],[7-i*.5,-234-i*6]],2.4,K1,1,1)).join('');q+=g('translate(86 462) scale(.98)',p)}
  seed(12);for(let i=0;i<26;i++){const x=-10+i*30+rr(-8,8),h=rr(16,34),w=rr(20,34);q+=sh([[x-w,B],[x-w*.85,B-h*.6],[x-w*.25,B-h],[x+w*.4,B-h*.9],[x+w*.9,B-h*.45],[x+w,B]],i%3?'#17394d':'#1c4252')}
  return q+op(sh([[-20,456],[120,448],[330,455],[560,447],[760,453],[760,466],[540,463],[300,468],[-20,466]],'#7fa3a9'),.2)};

/** Grass and the stones along the water. */
const bank=()=>{let q=sh([[-20,B+6],[-20,B-20],[90,B-25],[240,B-21],[400,B-27],[560,B-22],[760,B-25],[760,B+6]],'#21504e')+sh([[-20,B-20],[90,B-25],[240,B-21],[400,B-27],[560,B-22],[760,B-25],[760,B-20],[560,B-16],[400,B-21],[240,B-15],[90,B-20]],'#33645d');
  // stones along the edge of the water
  seed(66);for(let x=-14;x<740;){const w=rr(16,42),h=rr(7,14);q+=sh([[x,B+6],[x+w*.06,B+3-h*.5],[x+w*.34,B+4-h],[x+w*.72,B+4-h*.92],[x+w*.98,B+3-h*.4],[x+w,B+6]],['#29495c','#23415a','#305265'][Math.floor(R()*3)])+br([[x+w*.12,B+2-h*.55],[x+w*.36,B+4.6-h],[x+w*.74,B+4.6-h*.9]],1.7,'#567c8b',.3,.3);x+=w+rr(-1,5)}
  return q};

/** The cherry. t0 is the light on its blossom: 0 dark, 1 lit. `which` leaves out the bunches that sway, or gives those of one bough alone. */
const BOUGHS=[['L1','t1'],['L2','L2a','L2b','t3'],['R1','R1a','R1b','t4','t6','t2'],['R2','R2a','R2b','t5']];
function cherry(t0,which='all'){
  // Ruskin: wood keeps its thickness and only divides. Each fork below keeps the sum of the squared widths: 46 = 26+38, 26 = 18+19, 38 = 22+31, 31 = 16+26
  const BG=[
   {n:'T',w:[52,46],p:[[404,474],[395,450],[391,424],[400,392],[398,356]]},
   {n:'L',w:[27,19],p:[[402,410],[394,376],[370,344],[344,310],[330,262]]},
   {n:'R',w:[39,27],p:[[399,408],[401,362],[417,318],[438,280],[444,242]]},
   {n:'L1',w:[18,4],p:[[354,322],[336,282],[304,242],[264,232],[226,248],[200,284],[190,326]],a:.42},
   {n:'L2',w:[19,15],p:[[336,288],[329,244],[324,206],[304,166],[290,146]],a:.8},
   {n:'L2a',w:[15,3.5],p:[[306,172],[288,140],[256,126],[224,142],[204,176]],a:.12},
   {n:'L2b',w:[14,3.5],p:[[318,192],[322,156],[340,122],[368,108],[392,122]],a:.32},
   {n:'R1',w:[23,17],p:[[440,284],[443,244],[434,198],[430,158],[436,130]],a:.86},
   {n:'R1a',w:[14,3.5],p:[[431,166],[422,126],[432,92],[462,76],[492,90]],a:.3},
   {n:'R1b',w:[14,3.5],p:[[434,144],[452,114],[492,100],[530,112],[552,142]],a:.22},
   {n:'R2',w:[31,28],p:[[437,284],[452,234],[486,204],[520,192],[546,190]],a:.7},
   {n:'R2a',w:[16,3.5],p:[[508,196],[546,168],[572,142],[610,130],[648,146],[672,178]],a:.3},
   {n:'R2b',w:[24,4],p:[[524,193],[570,188],[620,194],[664,216],[696,250],[708,284]],a:.12},
   {n:'t1',w:[8,3],p:[[322,250],[296,264],[276,290]],a:.3},{n:'t2',w:[8,3],p:[[470,216],[500,222],[524,240]],a:.3},{n:'t3',w:[8,3],p:[[326,224],[346,200],[372,196],[390,214]],a:.25},{n:'t4',w:[9,3],p:[[436,210],[462,176],[492,164],[516,176]],a:.3},{n:'t6',w:[10,3],p:[[432,300],[444,262],[464,244],[484,250],[494,266]],a:.35},{n:'t7',w:[8,3],p:[[404,372],[392,340],[398,318]],a:9},{n:'t5',w:[7,3],p:[[640,204],[684,196],[722,214]],a:.2}];
  const wood=({p,w:[w0,w1]})=>{const c=cr(p,false,10),m=c.length-1,A=[],Z=[],hi=[],lo=[];c.forEach(([x,y],i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(m,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,u=i/m,w=mix(w0,w1,w1>w0*.6?u:Math.pow(cl((u-.25)/.75),.85)).toFixed(2)/2*(w0>45?1:mix(.45,1,cl(u/.2)))*(1+.035*Math.sin(i*.43+w0)+.02*Math.sin(i*.97+w0*3));A.push([x-dy/l*w,y+dx/l*w]);Z.unshift([x+dy/l*w,y-dx/l*w]);hi.push([x+dy/l*w*.5,y-dx/l*w*.5]);lo.push([x-dy/l*w*.2,y+dx/l*w*.2])});
   return [po(A.concat(Z),bark),w0<12?'':br(hi.slice(5,Math.floor(m*.8)),w0*.12,barkl,.2,.05)+(w0>28?br(lo.slice(8,m-6),w0*.05,'#40384c',.2,.05):'')]};
  // roots grip the ground, some towards us
  const roots=sh([[383,436],[380,456],[371,468],[354,474],[342,479],[366,478],[383,475],[391,481],[402,477],[413,481],[422,476],[440,478],[460,479],[446,472],[430,466],[424,452],[420,436]],bark)+br([[386,446],[382,464],[364,476]],3,barkl,.2,.1)+br([[402,452],[404,466],[411,478]],2.4,barkl,.2,.1)+br([[417,452],[426,466],[442,475]],2.2,'#40384c',.2,.1);
  const floor=x=>x<460?364-18*Math.sin(x*.021):x<506?mix(350,302,(x-460)/46):x<690?300+10*Math.sin(x*.06):330;
  // a bunch: strands leave the twig outwards, then hang straight down
  const bunch=(x,y0,L,n,wd,sz,dim)=>{let q='';for(let a=0;a<n;a++){const u=n>1?a/(n-1)*2-1:0,xs=x+u*wd+rr(-2,2),r=R(),t=t0,ys=y0+rr(-3,4),e=Math.min(ys+L*(1-.5*u*u)*rr(.8,1.1),floor(xs)-rr(0,40)),out=(x-415)*rr(.02,.05)+u*5;
    const col=y=>{const m=cl((200-y)/130);return pinks(Math.round(cl(t*mix(1.06,.66,cl((330-y)/230)))*12)/12).map(k=>{k=m>.05?blend(k,'#a9b0cc',m*.26):k;return dim?blend(k,'#2f4364',dim):k})};
    const X=v=>xs+out*(1-Math.exp(-4*v)),E1=Math.max(e,ys+8);q+=br([[xs,ys],[X(.4),mix(ys,E1,.4)],[X(1),E1+5]],1.2,blend('#3a3f5c','#8a6474',t),1,.4);
    for(let y=ys;y<e;y+=rr(5,8)*sz){const v=(y-ys)/(e-ys+1),c=col(y),g=Math.abs(u)*.8+(1-v)*.25+rr(-.3,.3);q+=dab(X(v)+rr(-1,1)*mix(4.6,1.3,v),y,mix(6,2.2,Math.pow(v,.85))*sz*rr(.85,1.12),c[g<.42?2:g<.95?1:0])}}
   return q};
  const walk=(b,gap,fn)=>{const c=cr(b.p,false,14),m=c.length;let acc=gap*rr(.2,.9);for(let i=1;i<m;i++){acc-=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);const v=i/(m-1);if(acc>0||v<b.a)continue;acc=gap*rr(.7,1.4);fn(c[i],cl((v-b.a)/(1-b.a)))}};
  const hang=(sd,gap,k,sz,dim,skip,only)=>{seed(sd);let q='';for(const b of BG)if(b.a!==undefined)walk(b,gap,(p,v)=>{const z1=R(),L=mix(62,176,v)*rr(.65,1.2)*k*(b.w[0]<10?.7:1),n=3+Math.floor(R()*3),wd=rr(8,14),jx=rr(-4,4);if(z1>=skip){const o=bunch(p[0]+jx,p[1]-2,L,n,wd,sz,dim);if(!only||only.includes(b.n))q+=o}});return q};
  const tuft=(sd,gap)=>{seed(sd);let q='';for(const b of BG)if(b.a!==undefined)walk(b,gap,p=>{const n=3+Math.floor(R()*4),w=rr(7,13);for(let a=0;a<n;a++){const x=p[0]+rr(-w,w),t=(R(),t0),y=p[1]+rr(-8,3),k=pinks(Math.round(t*mix(1,.66,cl((330-y)/230))*12)/12).map(k=>blend(k,'#a9b0cc',cl((200-y)/130)*.26));q+=dab(x,y,rr(4,6.6),k[a%3])}});return q};
  const sway=only=>hang(523,31,1,1,0,.14,only);
  if(which!=='all'&&which!=='rest')return sway(BOUGHS[which]);
  const W=BG.map(wood);
  return hang(411,23,1,.96,.42,.05)+roots+W.slice().reverse().map(w=>w[0]).join('')+W.map(w=>w[1]).join('')+tuft(77,24)+(which==='all'?sway():'')}

/** Hanami dango, the sweet of the blossom season: pink, white and green on one skewer, green nearest the hand. */
const dango=(x,y,a,z)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})">`+br([[0,4],[0,-44]],2.4,'#c9a55f',1,1)+[['#8fae72',-12],['#efe6d2',-24],['#e29aa6',-36]].map(([k,Y])=>E(0,Y,7,6.4,INK)+E(0,Y,5.8,5.2,k)).join('')+'</g>';
/** A stand of them between the two, and his tea beside it. */
const treats=()=>{const x=579,y=F+2,cup=po([[x+15,y-10],[x+27,y-10],[x+25,y+1],[x+17,y+1]],'#dfe4dc')+E(x+21,y-10,6,1.9,'#6f8f5c')+br([[x+15,y-10],[x+17,y+1],[x+25,y+1],[x+27,y-10]],1.2,INK,1,1);
  return po([[x-15,y],[x-1,y],[x-4,y-10],[x-12,y-10]],'#5b3038')+dango(x-15,y-15,58,.62)+dango(x-19,y-14,72,.62)+po([[x-28,y-14],[x+11,y-14],[x+7,y-9],[x-24,y-9]],'#8e4336')+br([[x-28,y-14],[x+11,y-14]],1.6,INK,1,1)+cup};
/** The two of them. 0: he reaches for the first lantern, still dark; 1 to 5: he has just lit that lantern; 6: the goal, tea and dango under the blossom, with her lantern hung from a bough. */
const ENDS=LAMPS.length+1;
function folk(at,mirrored){
  if(at===ENDS){const Y=530,X=628,cup=po([[X-50,F-96],[X-36,F-96],[X-38,F-82],[X-48,F-82]],'#dfe4dc')+E(X-43,F-96,7,2.2,'#6f8f5c');
    return halo(579,B-11,150,'#e9bb72',.6,12)+po([[474,F-9],[690,F-10],[704,F+1],[460,F+2]],'#8e4336')+po([[460,F+2],[704,F+1],[704,F+4],[460,F+5]],'#6d3036')
      +br([[579,198],[579,300]],1.7,INK,1,1)+g('translate(579 322) scale(.6)',lamp(0,0,23,1,{hr:3.4,halo:.4}))
      +(mirrored?whiteFox(X,F-3,.5,-1)+cup:kneel(sheKneel,X,F-4,-1,[66,-146],cupIn(73,-154)))+kneel(heKneel,Y,F-4,1,[66,-146],dango(76,-150,24,1.15)+fist(72,-148,60,1,SKIN))+treats()}
  const x=LAMPS[Math.max(0,at-1)]+69,X=x+107,up=at?-34:0,hers=g(`translate(${X} ${F-2}) scale(${-Z} ${Z})`,mirrored?handLamp(88,-236):herWalk({lit:0,hand:[88,-236],rope:handLamp(88,-236),nod:3}));
  return (mirrored?whiteFox(X,F-2,.62,-1):'')+hers+kneel(heKneel,x,F-2,-1,[88,-88+up*.6],br([[80,-84+up*.6],[118,-104+up]],4,'#c9a55f',1,1)+halo(120,-110+up,24,'#f0a850',.7)
    +sh([[114,-104+up],[116,-116+up],[121,-127+up],[125,-114+up],[123,-104+up]],'#f8dfa2'))}
/** A lantern that burns, with its light on the grass. The dark ones belong to the still picture. */
const lit=i=>halo(LAMPS[i],B-9,58,'#e9bb72',.95,11)+andon(LAMPS[i],B-7,.88,1);

/** The water takes a third of the light and wavers. `clear` is for what lies on a clear ground: its colours are mixed with those of the water. */
const wavers=`<filter id="wv" x="-10" y="${M-5}" width="${W+20}" height="${H-M+10}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".006 .085" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="A" result="w"/>`;
const TINT=wavers.replace('wv','wt')+'<feColorMatrix in="w" values=".588 0 0 0 .034 0 .588 0 0 .083 0 0 .588 0 .122 0 0 0 1 0"/></filter>';
const inWater=(q,clear)=>clip([[-5,M],[732,M],[732,H],[-5,H]],g(`translate(0 ${2*M}) scale(1 -1)`,q).replace(/^/,`<g filter="url(#${clear?'wt':'wv'})">`)+'</g>');
const defs=`<defs>${wavers}</filter>${TINT}</defs>`;
const both=draw=>defs+draw(false)+inWater(draw(true),true);
/** The whole picture without the two and without what moves on the water. */
function still(t0,sway){const land=back()+bank()+cherry(t0,sway?'all':'rest')+LAMPS.map(x=>andon(x,B-7,.88,0)).join(''),mirror=sway?land:back()+bank()+cherry(t0)+LAMPS.map(x=>andon(x,B-7,.88,0)).join('');
  const [d,u]=grad([[0,'#17364f'],[1,'#0f2138']],B,770),under=k=>`<rect y="${M}" width="${W}" height="${H-M}" fill="${k}"/>`;
  return defs+land+under('#1a3c57')+op(inWater(mirror),.84)+d+op(under(u),.3)+br([[-5,B+4],[200,B+6],[420,B+3],[732,B+5]],3,'#0f2336',1,1)}
/** Two stones with moss, and iris leaves, on our side of the water. */
const shore=()=>{let q=[[664,756,96,38],[728,742,58,48]].map(([x,y,w,h])=>sh([[x-w,y+14],[x-w*.82,y-h*.45],[x-w*.25,y-h],[x+w*.5,y-h*.85],[x+w,y+14]],'#12263b')+sh([[x-w*.74,y-h*.42],[x-w*.25,y-h*.93],[x+w*.42,y-h*.8],[x+w*.1,y-h*.62],[x-w*.36,y-h*.6]],'#2f5a5c')+br([[x-w*.7,y-h*.46],[x-w*.25,y-h*.95],[x+w*.42,y-h*.82]],2,'#6b9490',.3,.3)).join('');
  seed(8);for(let i=0;i<15;i++){const x=rr(-6,104),h=rr(56,138)*(1-x/230);q+=br([[x,772],[x+rr(-5,8),770-h*.6],[x+rr(-20,30),770-h]],6.4,i%3?'#15363f':'#235055',1,.1)}return q};

/** What the water carries: lines of current, and petals. Three sheets, each as wide as the picture and running on into itself, the far one slow and fine. `more` are the petals that gather while the session goes on. */
const FLOWS={far:{y:M+3,h:72,n:16,l:[26,60],w:[.9,1.6],p:14,z:[1.5,2.1],sd:31},mid:{y:548,h:112,n:15,l:[50,110],w:[1.5,2.6],p:16,z:[2.1,3],sd:32},near:{y:640,h:120,n:13,l:[80,170],w:[2.2,3.6],p:15,z:[3,4.2],sd:33}};
function flow(name,more){const {y,h,n,l,w,p,z,sd}=FLOWS[name],INKS=['#d99aa6','#efc9c6','#b97f92'],D=['','',''],r=v=>Math.round(v*10)/10;let q='';seed(sd+(more?50:0));
  const round=(x,half,put)=>[x,x<half?x+W:x>W-half?x-W:null].filter(v=>v!==null).map(put).join('');
  if(!more)for(let i=0;i<n;i++){const u=(i+R())/n,L=mix(...l,u)*rr(.7,1.3),t=mix(...w,u)/2,Y=6+u*(h-12),x=rr(0,W);q+=`<path d="${round(x,L/2+2,X=>`M${r(X-L/2)} ${r(Y)}Q${r(X-L*.1)} ${r(Y-t*2)} ${r(X+L/2)} ${r(Y)}Q${r(X+L*.1)} ${r(Y+t*2)} ${r(X-L/2)} ${r(Y)}Z`)}" fill="${i%3?'#17364e':'#7fa3b1'}" opacity="${i%3?.5:.42}"/>`}
  // petals drift in loose rafts, as wide as the current lets them, and a few alone
  const rafts=Array.from({length:4},(_,i)=>[(i+rr(.2,.8))/4*W,rr(.2,.8)*h]);
  for(let i=0;i<p*(more?4:1);i++){const alone=R()<.3,[a,b]=rafts[Math.floor(R()*4)],x=alone?rr(0,W):(a+(R()+R()-1)*W*.17+W)%W,Y=Math.max(5,Math.min(h-5,alone?rr(5,h-5):b+(R()+R()-1)*h*.3)),s=mix(...z,Y/h)*rr(.8,1.15),k=s*.4;
    D[i%3]+=round(x,s+1,X=>`M${r(X-s)} ${r(Y)}q${r(s*.5)} ${r(-k*1.6)} ${r(s*2)} ${r(-k*.3)}q${r(-s*.3)} ${r(k*.3)} 0 ${r(k*.8)}q${r(-s)} ${r(k)} ${r(-s*2)} ${r(-k*.5)}Z`)}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}">${q}${D.map((d,i)=>`<path d="${d}" fill="${INKS[i]}"/>`).join('')}</svg>`}
/** Where the reflection sways: lens after lens across the water, larger towards us, soft at the edge. */
function lenses(){seed(17);const h=760-M;let q='';for(let i=0;i<46;i++){const u=Math.pow((i+R())/46,1.15),ry=mix(2.4,8,u),rx=mix(60,170,u)*rr(.7,1.2);q+=`<ellipse cx="${Math.round(rr(-20,W+20))}" cy="${Math.round(4+u*(h-8))}" rx="${Math.round(rx)}" ry="${Math.round(ry*10)/10}" fill="url(#a)"/>`}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" preserveAspectRatio="none"><radialGradient id="a"><stop offset=".55"/><stop offset="1" stop-opacity="0"/></radialGradient>${q}</svg>`}

/** Every part that is printed, by the name of its drawing. */
const PARTS={still:()=>still(0),lit:()=>still(1),shore};
LAMPS.forEach((_,i)=>{PARTS[`lamp${i}`]=()=>both(()=>lit(i))});
for(let i=0;i<=ENDS;i++)PARTS[`folk${i}`]=()=>inSpring(()=>both(m=>folk(i,m)));
BOUGHS.forEach((_,i)=>{PARTS[`bough${i}-dark`]=()=>cherry(0,i);PARTS[`bough${i}-lit`]=()=>cherry(1,i)});
// the whole at the start and at the goal, drawn at once: pond.py compares it with the parts
for(const [n,t,at] of [['start',0,0],['goal',1,ENDS]])PARTS[`all-${n}`]=()=>still(t,true)+(t?both(()=>LAMPS.map((_,i)=>lit(i)).join('')):'')+inSpring(()=>both(m=>folk(at,m)))+shore();
module.exports={PARTS,FLOWS,LAMPS,FROM,TO,M,BOUGHS,flow};
if(require.main===module)(async()=>{const OUT=path.join(__dirname,'../../src/assets/kyoto/');for(const n in FLOWS){fs.writeFileSync(`${OUT}pond-${n}.svg`,flow(n)+'\n');fs.writeFileSync(`${OUT}pond-${n}-more.svg`,flow(n,1)+'\n')}fs.writeFileSync(OUT+'pond-lenses.svg',lenses()+'\n');
  const {chromium}=require('playwright'),Q=Object.keys(PARTS),b=await chromium.launch();
  fs.writeFileSync(path.join(__dirname,'work/forge/pond.json'),JSON.stringify({lamps:LAMPS,crown:[FROM,TO],water:M,flows:Object.fromEntries(Object.entries(FLOWS).map(([n,{y,h}])=>[n,[y,h]])),boughs:BOUGHS.length,folk:ENDS+1}));
  await Promise.all([1,2,3,4].map(async()=>{const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});while(Q.length){const n=Q.shift();
    await p.setContent(`<body style="margin:0"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${PARTS[n]()}</svg>`);await p.screenshot({path:path.join(__dirname,`work/forge/pond-${n}.png`),omitBackground:true})}}));await b.close()})();
