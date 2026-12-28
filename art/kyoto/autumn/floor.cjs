/** The floor of a temple hall, wiped board after board from the garden towards us, so nobody steps on what is clean. The maples come to stand in it, trunk first,
 *  and at the goal the moon. Only then the two sit on the clean floor, and she is a fox in it. */
const k=require('./common.cjs'),{W,R,rr,seed,INK,sh,po,br,E,g,op,clip,sky,halo,leaf,blend,mix,cl,herWalk,heKneel,sheKneel,CAPLIGHT,SKIN,fist,whiteFox,put,grad}=k;
const M=392,SX=584;
module.exports=(s,g)=>k.inSpring(()=>draw(s,g));
const RED=['#8f3b30','#b5532f','#cf7a3a','#dc9f4e','#a3442f'],DK=['#43293a','#5b3036','#704035','#7d5638','#4b2e39'];
const crowns=(sd,list,z0,z1,lit)=>{seed(sd);const L=[];for(const [x,y,a,b,n] of list)for(let i=0;i<n;i++){const t=rr(0,6.283),r=Math.sqrt(R());L.push([x+Math.cos(t)*r*a,y+Math.sin(t)*r*b,rr(z0,z1),rr(0,360),Math.floor(R()*5),cl(.5+Math.sin(t)*r*.6)])}
 return L.sort((a,b)=>a[1]-b[1]).map(([x,y,z,a,i,u])=>leaf(x,y,z,a,blend(DK[i],RED[i],lit(x,y,u)))).join('')};
function garden(moonUp){let q=sky('#0f1f3a','#22496a','#5d8a96',M);
 seed(5);for(let i=0;i<14;i++)q+=E(rr(30,580),rr(60,190),rr(.7,1.3),rr(.7,1.3),'#93a9b3');
 q+=halo(494,122,96,'#c9cbb0',.2+.25*moonUp)+E(494,122,27,27,'#d6d3b9')+op(sh([[474,120],[486,110],[502,114],[508,126],[494,134],[480,132]],'#a9b3a8'),.5);
 q+=sh([[-20,262],[90,216],[230,250],[360,206],[500,244],[640,210],[760,232],[760,420],[-20,420]],'#2b566e');
 // the trees at the back, in the dusk
 for(const [x,h] of [[80,120],[236,104],[452,112],[548,126]])q+=br([[x,350],[x+4,350-h*.5],[x-6,350-h]],8,'#23344a',1,.4);
 q+=crowns(31,[[80,232,66,36,90],[210,244,60,28,70],[340,240,60,26,60],[455,240,54,30,70],[556,226,48,40,70]],5,8.5,(x,y,u)=>.05+u*.28);
 // the ground: moss in mounds
 q+=sh([[-20,338],[120,328],[300,336],[470,326],[760,338],[760,M+4],[-20,M+4]],'#35564f')+sh([[-20,356],[70,340],[190,344],[262,362],[240,M+4],[-20,M+4]],'#4f7350')+sh([[300,M+4],[310,364],[400,346],[520,348],[620,364],[620,M+4]],'#4f7350')+sh([[-20,372],[80,352],[170,356],[214,372],[190,M+4],[-20,M+4]],'#64884f')+sh([[360,M+4],[372,374],[440,360],[540,364],[620,380],[620,M+4]],'#64884f');
 for(const [x,y,w,h] of [[262,378,22,16],[236,384,12,8]])q+=sh([[x-w,y+3],[x-w*.7,y-h*.7],[x,y-h],[x+w*.8,y-h*.5],[x+w,y+3]],'#6b828b')+br([[x-w*.7,y-h*.6],[x,y-h],[x+w*.7,y-h*.5]],1.6,'#a3b5b8',.3,.3);
 // the great maple, lit from the moss below
 q+=halo(384,372,190,'#eab05c',.6,130)+halo(110,372,120,'#e9a955',.34,80);
 for(const [p,w] of [[[[372,384],[380,350],[368,310],[386,268],[372,226]],30],[[[372,300],[330,250],[270,222],[200,206]],17],[[[382,270],[430,226],[492,206],[552,200]],15],[[[374,236],[340,180],[290,140]],12],[[[374,232],[402,180],[430,140]],11],[[[262,220],[214,170],[160,140]],8]])q+=br(p,w,'#231d2c',1,.22);
 q+=sh([[340,390],[360,376],[362,350],[386,350],[390,376],[416,390]],'#231d2c');
 q+=crowns(62,[[160,120,120,46,110],[290,96,110,38,100],[400,112,64,40,60],[230,182,110,30,90],[350,170,70,34,60],[470,196,86,24,56],[108,190,70,34,50],[558,180,40,26,24]],7,12,(x,y,u)=>.12+cl((y-70)/170)*.5+u*.4);
 // the stone lantern
 q+=halo(112,322,56,'#eab05c',.45)+po([[92,378],[132,378],[126,366],[98,366]],'#6f8790')+po([[103,366],[121,366],[119,338],[105,338]],'#5d7681')+po([[92,338],[132,338],[128,331],[96,331]],'#7f979d')+po([[98,331],[126,331],[125,312],[99,312]],'#5d7681')+po([[104,328],[120,328],[120,315],[104,315]],'#f3cf86')+sh([[84,312],[96,304],[112,293],[128,304],[140,312],[112,310]],'#7f979d')+E(112,292,4,5,'#7f979d')+sh([[90,378],[84,372],[96,368],[104,376]],'#64884f');
 seed(3);for(let i=0;i<80;i++){const x=rr(26,SX);q+=g(`translate(${x} ${rr(358,389)}) scale(1 .5)`,leaf(0,0,rr(4,7),rr(0,360),RED[i%5]))}
 // posts, and the paper door that stands open: the garden throws the shadow of a bough on it
 const post=(x,w)=>po([[x,40],[x+w,40],[x+w,M+2],[x,M+2]],'#211d2b')+po([[x,40],[x+3,40],[x+3,M+2],[x,M+2]],'#6a5148');
 q+=po([[SX,40],[732,40],[732,M+2],[SX,M+2]],'#8b938b')+halo(SX+20,330,170,'#e8b467',.4,150);
 q+=clip([[SX,40],[732,40],[732,M],[SX,M]],op(br([[570,250],[620,214],[676,196],[724,204]],6,'#4c5a62',1,.3)+br([[620,214],[650,166],[690,140]],4,'#4c5a62',1,.3)+[[640,176,13,20],[668,150,14,60],[694,134,12,110],[616,204,12,200],[652,206,14,150],[684,190,13,30],[712,212,14,170],[672,232,12,190],[704,176,11,80],[632,240,11,220],[600,238,12,170]].map(([x,y,z,a])=>leaf(x,y,z,a,'#4c5a62')).join(''),.62))+po([[SX,330],[732,330],[732,M],[SX,M]],'#3b3038');
 for(const x of [SX+36,SX+73,SX+110])q+=po([[x,64],[x+2.6,64],[x+2.6,330],[x,330]],'#3b3038');for(const y of [118,171,224,277])q+=po([[SX,y],[732,y],[732,y+2.6],[SX,y+2.6]],'#3b3038');
 q+=po([[SX-4,40],[SX+6,40],[SX+6,M+2],[SX-4,M+2]],'#33283a')+po([[SX+6,326],[732,326],[732,331],[SX+6,331]],'#5b4748');
 return q+post(-4,28)+post(174,15)+po([[-5,M-7],[732,M-7],[732,M+2],[-5,M+2]],'#2b2430')+br([[-5,M-6],[732,M-6]],2,'#7a5d50',1,1)}
const ROWS=[M+2];for(let h=7;ROWS[ROWS.length-1]<775;h*=1.115)ROWS.push(ROWS[ROWS.length-1]+h);
function draw(share,goal){const G=garden(goal?1:share),N=ROWS.length-1,edge=M+2+share*(752-M),b=goal?N:ROWS.findIndex((y,i)=>edge<ROWS[i+1]),part=goal?0:(edge-ROWS[b])/(ROWS[b+1]-ROWS[b]),y0=ROWS[b],y1=ROWS[Math.min(N,b+1)];
 let q=G+po([[-5,M+2],[732,M+2],[732,775],[-5,775]],'#1a1a28');
 const size=y=>mix(.4,.74,cl((y-430)/310));
 // the clean floor: the garden upside down, a little darker the nearer it comes
 const Fg=596,he=246,she=432,zg=.6,pairs=m=>put(m?'':sheKneel([68,-128],k.cupIn(75,-136)),she,Fg,zg,-1)+(m?whiteFox(she,Fg,zg*.94,-1):'')+put(heKneel([68,-128],k.cupIn(75,-136)),he,Fg,zg,1,CAPLIGHT);
 const [d,u]=grad([[0,'#141a2a'],[1,'#10141f']],M,780),clean=(x,top,bot)=>[[-5,top],[x,top],[x,bot],[-5,bot]];
 const mir=g(`translate(0 ${2*M+2}) scale(1 -1)`,G),shine=op(mir,.88)+d+op(po([[-5,M],[732,M],[732,780],[-5,780]],u),.16);
 q+=clip(clean(732,M+2,y0),shine);const cx=mix(130,640,part);if(!goal)q+=clip(clean(cx,y0-.5,y1),shine);
 // what waits: old dark wood under dust, with only a breath of the light in it
 if(!goal){const dull=[[-5,y1],[cx,y1],[cx,y0],[732,y0],[732,775],[-5,775]];q+=clip(dull,po([[-5,M],[732,M],[732,775],[-5,775]],'#4a4146')+op(mir,.09)+halo(330,M+20,400,'#d9964a',.2,110))}
 for(let i=1;i<N;i++){const y=ROWS[i];q+=br([[-5,y],[240,y+.6],[500,y-.4],[732,y]],mix(.8,1.7,i/N),y<=y0+1?'#1a2434':'#2b2832',1,1);seed(90+i);const x=rr(40,690);q+=br([[x,y],[363+(x-363)*(ROWS[i+1]-150)/(y-150),ROWS[i+1]]],mix(.8,1.6,i/N),y<y0?'#1a2434':'#2b2832',1,1)}
 if(!goal){seed(9);for(let i=0;i<26;i++){const y=rr(M+12,752),x=rr(8,720);if(y>y1+4)q+=g(`translate(${x} ${y}) scale(1 .45)`,leaf(0,0,rr(8,11)*size(y)*1.5,rr(0,360),blend(DK[i%5],RED[i%5],.45)))}
  q+=br([[-5,y0],[cx,y0+.5]],1.2,'#d8a869',.2,.2)}
 // the beam, a carved panel over it, the blind rolled up
 q+=po([[-5,-5],[732,-5],[732,46],[-5,46]],'#191824');for(let i=0;i<13;i++){const x=14+i*58;q+=po([[x,8],[x+44,8],[x+44,34],[x,34]],'#23324a')+[8,16,24,32].map(v=>br([[x+v+2,8],[x+v+2,34]],2,'#191824',1,1)).join('')}
 q+=po([[-5,38],[732,38],[732,50],[-5,50]],'#33283a')+br([[-5,50],[732,50]],2.4,'#6a5148',1,1);
 q+=po([[23,51],[583,51],[583,73],[23,73]],INK)+po([[25,53],[581,53],[581,71],[25,71]],'#77744f')+[58,63].map(y=>br([[26,y],[580,y]],1.4,'#565640',1,1)).join('')+[96,252,398,528].map(x=>br([[x,50],[x,74]],4,'#365f7d',1,1)+po([[x-4,74],[x+4,74],[x+5,88],[x-5,88]],'#365f7d')).join('');
 if(goal){q+=clip([[-5,Fg-1],[732,Fg-1],[732,775],[-5,775]],op(g(`translate(0 ${2*Fg+3}) scale(1 -1)`,pairs(1)),.72));
  for(let i=1;i<N;i++)if(ROWS[i]>Fg)q+=op(br([[120,ROWS[i]],[560,ROWS[i]]],1.8,'#0e1420',1,1),.7);
  const bx=590,by=Fg+34;q+=pairs(0)+bucket(bx,by,.72,1);return q}
 const F=Math.min(750,y1+mix(22,30,share)),z=size(F),X=Math.max(z*150,Math.min(cx-z*96,470)),hand=[(cx-X)/z,(((y0+y1)/2)-F)/z];
 const reachX=Math.min(150,Math.max(70,hand[0])),wx=X+reachX*z,wy=(y0+y1)/2;
 const hx=X+z*270>640?X-z*250:X+z*260,right=hx>X;
 q+=op(E(X,F+3,76*z,9*z,'#14131c'),.6);
 q+=put(sh([[-24,3],[-10,-8],[18,-7],[32,2],[20,9],[-14,9]],'#e6e4d6')+br([[-14,3],[4,-3],[22,3]],1.8,'#8398a3'),wx,wy,z)+put(heKneel([reachX,hand[1]-8],''),X,F,z,1,CAPLIGHT);
 // she brings the water and wrings the second cloth
 const sF=Math.min(752,F+4),sx=Math.max(90,Math.min(640,hx));q+=op(E(sx,sF+3,76*z,9*z,'#14131c'),.6)+put(sheKneel([80,-104]),sx,sF,z,right?-1:1);
 const s=right?-1:1,cxh=sx+s*z*84;q+=put(sh([[-7,-8],[5,-9],[13,16],[7,40],[-5,36],[-12,14]],'#e6e4d6')+br([[-1,-4],[4,34]],1.6,'#8398a3')+fist(0,-4,20,1),cxh,sF-z*100,z,s)+bucket(cxh+s*z*20,sF+z*8,z);
 return q}
function bucket(x,y,z,cloth){return g(`translate(${x} ${y}) scale(${z})`,br([[-26,-40],[-20,-76],[20,-76],[26,-40]],3,INK,1,1)+po([[-32,-44],[32,-44],[25,0],[-25,0]],INK)+po([[-29,-41],[29,-41],[22.5,-3],[-22.5,-3]],'#8a6b4e')+[-15,0,14].map(v=>br([[v*1.1,-40],[v*.85,-4]],1.4,'#6a4f3b',1,1)).join('')+E(0,-42,29,6.4,'#6a4f3b')+E(0,-41,25,4.6,'#5b8794')+[-28,-12].map(v=>br([[-28,v],[0,v+4],[28,v]],3,'#c9a55f',1,1)).join('')+(cloth?sh([[2,-46],[26,-47],[30,-30],[26,-14],[12,-12],[6,-28]],'#e6e4d6')+br([[14,-44],[17,-16]],1.6,'#8398a3'):''))}
