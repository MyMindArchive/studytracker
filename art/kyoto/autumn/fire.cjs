const k=require('./common.cjs'),{W,H,R,rr,seed,INK,sh,po,br,T,E,g,op,clip,sky,halo,leaf,blend,mix,cl,fist,herWalk,heKneel,sheKneel,CAPLIGHT,SKIN,C,cr}=k;
const Z=.76,G=690,FX=352;
const NIGHTK=['#5b3440','#6d3d40','#4b3044','#7a4a40'],LITK=['#b0502f','#cf7a3a','#9a3f30','#dc9a4a'];
/** share: up to .3 the leaves are raked together, to .6 they burn, then the potatoes lie in the embers */
module.exports=(s,g)=>k.inSpring(()=>draw(s,g));
function draw(share,goal){
 const raked=cl(share/.3),burn=share<.3?0:goal?.42:share<.6?1:mix(.8,.5,cl((share-.6)/.4)),flame=share>=.3&&share<.62?1:0,embers=share>=.62;
 let q=sky('#0d1b34','#1c3a57','#3d667d',520);
 seed(6);for(let i=0;i<30;i++)q+=E(rr(10,717),rr(20,330),rr(.7,1.4),rr(.7,1.4),'#93a9b3');
 q+=sh([[-20,470],[90,410],[210,436],[330,392],[470,430],[600,396],[760,428],[760,600],[-20,600]],'#264c66');
 // the roof of a temple hall behind the wall
 {const R1='#1a3650',R2='#142c44';q+=po(cr([[388,452],[430,440],[470,404],[500,372]],false,8).concat(cr([[640,372],[670,404],[712,440],[756,452]],false,8)),R1)+po([[494,376],[646,376],[640,364],[500,364]],R2)+po([[430,452],[714,452],[714,540],[430,540]],R2)+br([[388,453],[430,441],[470,405],[500,373]],2.6,'#4a7189',.6,.8)+[455,506,557,608,659].map(x=>po([[x,470],[x+34,470],[x+34,540],[x,540]],'#1f3f58')).join('')}
 // the earthen wall of a temple, five white lines, a tiled ridge
 const w0=508,w1=606;q+=po([[-10,w0],[740,w0],[740,w1+20],[-10,w1+20]],'#4f6f7c')+[0,1,2,3,4].map(i=>po([[-10,w0+14+i*17],[740,w0+14+i*17],[740,w0+17+i*17],[-10,w0+17+i*17]],'#64838d')).join('');
 q+=po([[-10,w0-20],[740,w0-20],[740,w0+4],[-10,w0+4]],'#1c3044')+po([[-10,w0-26],[740,w0-26],[740,w0-18],[-10,w0-18]],'#2a4359');for(let x=-6;x<740;x+=15)q+=br([[x,w0-18],[x,w0+4]],2,'#33506694'.slice(0,7),1,1)+E(x+7.5,w0+4,4.4,4,'#2a4359');
 q+=po([[-10,w1+8],[740,w1+8],[740,w1+26],[-10,w1+26]],'#2b4254');
 if(burn)q+=clip([[-10,w0+6],[740,w0+6],[740,w1+30],[-10,w1+30]],halo(FX,640,300,'#e59a4c',.62*burn+.08,170));
 // the ground
 q+=sh([[-20,w1+16],[180,w1+12],[420,w1+17],[760,w1+12],[760,780],[-20,780]],'#2c3e49')+op(sh([[-20,w1+44],[300,w1+34],[760,w1+48],[760,w1+62],[300,w1+48],[-20,w1+60]],'#3b5059'),.7);
 if(burn)q+=halo(FX,G-6,330,'#dd8c40',.62*burn+.06,84);
 // the maple: trunk at the left, its crown over both
 const bark='#241f30';
 q+=sh([[20,650],[42,636],[52,560],[50,470],[40,380],[62,300],[84,300],[80,380],[90,470],[96,560],[104,628],[138,650],[96,652],[70,646],[44,654]],bark);
 for(const [p,w] of [[[[66,330],[120,250],[210,206],[310,190],[400,170]],25],[[[72,350],[70,260],[40,190],[20,130]],22],[[[190,214],[260,150],[350,112],[440,100]],13],[[[300,192],[390,214],[470,212],[545,236]],11],[[[110,262],[150,180],[190,110],[250,66]],14],[[[390,172],[470,140],[560,136],[640,160]],9]])q+=br(p,w,bark,1,.2);
 // leaves hang in clusters along the boughs; from below the fire lights those above it
 seed(44);const L=[];for(const [cx,cy,rx,ry,n] of [[70,110,100,54,46],[196,74,90,44,38],[330,76,104,40,42],[466,84,96,40,36],[596,122,76,34,28],[120,196,86,34,26],[262,170,92,34,32],[408,176,96,32,32],[536,222,70,26,22],[676,152,46,26,12],[24,230,46,30,12]])for(let i=0;i<n;i++){const a=rr(0,6.283),r=Math.sqrt(R());L.push([cx+Math.cos(a)*r*rx,cy+Math.sin(a)*r*ry*1.1,rr(10,17),rr(0,360),Math.floor(R()*4),cy])}
 L.sort((a,b)=>a[1]-b[1]);
 for(const [x,y,z,a,i] of L){const l=cl((y-40)/220)*cl(1.25-Math.abs(x-FX)/420);q+=leaf(x,y,z,a,blend(NIGHTK[i],LITK[i],.18+l*(.25+.6*burn)))}
 // fallen leaves: on the ground until they are raked to the heap
 seed(15);const dist=[];for(let i=0;i<190;i++){const x=rr(-6,733),y=rr(w1+30,756),near=Math.abs(x-FX)/360;dist.push([x,y,near,rr(6,10),rr(0,360),i%4,R()])}
 dist.sort((a,b)=>a[1]-b[1]);const G0=y=>mix(.6,1.1,(y-w1)/140);
 for(const [x,y,n,z,a,i,u] of dist){if(u>.14&&u<.14+.86*raked)continue;const l=burn*cl(1.1-n*1.3);q+=g(`translate(${x} ${y}) scale(1 .5)`,leaf(0,0,z*G0(y),a,blend(NIGHTK[i],LITK[i],.16+l*.8)))}
 // the heap
 const hh=mix(34,82,raked)*(share<.3?1:share<.62?mix(1,.72,(share-.3)/.3):.36),hw=share<.3?mix(52,92,raked):92;
 q+=op(E(FX,G+4,hw+22,11,'#141f2c'),.6);
 const heap=[[FX-hw,G+4],[FX-hw*.72,G-hh*.5],[FX-hw*.25,G-hh*.95],[FX+hw*.2,G-hh],[FX+hw*.7,G-hh*.5],[FX+hw,G+4],[FX,G+9]];
 const flameAt=(x,y,h,w,lean,l)=>{const s=(m,kk)=>sh([[x-w*m,y],[x-w*.95*m,y-h*.32*m],[x-w*.35*m+lean*.3,y-h*.62*m],[x+lean,y-h*m],[x+w*.42*m+lean*.5,y-h*.6*m],[x+w*m,y-h*.26*m],[x+w*.8*m,y]],kk);return s(1,l[0])+s(.7,l[1])+s(.42,l[2])};
 if(flame){q+=halo(FX,G-70,170,'#f0a24c',.5)+flameAt(FX-40,G-hh*.45,92,22,-14,['#b9492b','#e2843a','#f3c36a'])+flameAt(FX+48,G-hh*.4,58,19,16,['#b9492b','#e2843a','#f3c36a'])+flameAt(FX+22,G-hh*.6,96,24,20,['#b9492b','#e2843a','#f3c36a'])+flameAt(FX-6,G-hh*.6,138,33,-12,['#c4522c','#ea9040','#f7d589'])}
 q+=sh(heap,embers?'#2a2230':blend('#4a2d38','#7c3a2c',burn));
 seed(71);const N=embers?46:Math.round(mix(40,150,raked));
 for(let i=0;i<N;i++){const u=rr(-1,1),top=hh*(1-u*u*.95),v=Math.sqrt(R()),x=FX+u*hw*.96,y=G+4-top*v,c=embers?['#3a2c36','#4b3436','#5c3a34','#2f2731'][i%4]:blend(NIGHTK[i%4],LITK[i%4],burn?cl(.5+v*.5):.3+.3*v);q+=g(`translate(${x} ${y}) scale(1 .8)`,leaf(0,0,rr(8,12.5),rr(0,360),c))}
 if(embers){seed(33);const e=goal?.75:1;for(let i=0;i<34;i++){const u=rr(-.85,.85),x=FX+u*hw,y=G+2-hh*(1-u*u)*rr(.05,.85);q+=op(sh([[x-rr(5,11),y],[x-2,y-rr(3,6)],[x+rr(5,11),y-1],[x+1,y+rr(2,4)]],i%3?'#e0702f':'#f6b95c'),e)}
  if(!goal)for(const [x,y,r] of [[-40,-15,-12],[-4,-24,8],[36,-16,-6]])q+=T(FX+x,G+y,1,sh([[-21,0],[-14,-8],[4,-9],[17,-5],[23,1],[14,7],[-6,8],[-17,6]],INK)+sh([[-19,0],[-13,-6.5],[4,-7.5],[16,-4],[21,1],[13,5.5],[-6,6.5],[-15,4.5]],'#7c3b4c')+br([[-13,-4],[2,-6],[14,-3]],2.4,'#a85a62',.4,.3),r)}
 // smoke, one thin line that bends once
 if(burn){const y0=flame?G-150:G-40,s=[[FX+8,y0],[FX+2,y0-60],[FX+26,y0-130],[FX+14,y0-210],[FX+44,y0-300]];q+=op(br(s,flame?15:11,'#8ea3aa',.15,.5),.28)+op(br(s.map(([x,y])=>[x+5,y-6]),5,'#c0c9c4',.15,.4),.3)}
 if(flame)for(const [x,y] of [[-30,-168],[22,-196],[44,-150],[-8,-226],[60,-214]])q+=E(FX+x,G+y,2,2.6,'#f0b25a');
 const he=156,she=552,kn=(who,x,fx,h,prop='')=>op(E(x,G+4,70,8,'#141f2c'),.6)+g(`translate(${x} ${G}) scale(${Z*fx} ${Z})`,who(h,prop)+(who===heKneel?CAPLIGHT:''));
 const half=(x,y,r)=>T(x,y,1,sh([[-15,6],[-17,-4],[-9,-13],[4,-14],[12,-8],[13,6],[0,11]],INK)+sh([[-13,5],[-15,-4],[-8,-11],[3,-12],[10,-7],[11,5],[0,9]],'#7c3b4c')+sh([[-11,-3],[-7,-13],[1,-17],[8,-12],[9,-5],[0,-2]],'#f3c763')+br([[-6,-8],[0,-12],[6,-9]],2.2,'#fae6a8',.4,.4),r);
 const steam=(x,y)=>op(br([[x,y],[x-5,y-16],[x+4,y-32],[x-2,y-50]],5,'#dfe4dc',.1,.3),.55)+op(br([[x+8,y-4],[x+12,y-18],[x+6,y-32]],3.6,'#dfe4dc',.1,.3),.45);
 if(goal){q+=kn(sheKneel,she,-1,[72,-138],T(80,-152,1.35,half(0,0,0)))+kn(heKneel,he,1,[72,-138],T(80,-152,1.35,half(0,0,0)))+steam(she-60,G-128)+steam(he+60,G-128)}
 else if(share<.3){ // she rakes towards the heap, he brings an armful
  const hx=74,hy=-206,rake=br([[-14,-292],[168,-14]],6.5,INK,1,1)+br([[-13,-290],[167,-15]],4,'#a99667',1,1)+[-3,-2,-1,0,1,2,3].map(i=>br([[162,-22],[176+i*3.4,-8+i*-3.4],[181+i*4.2,-1-i*2.2]],2.2,'#c9b27a',1,.7)).join('')+br([[158,-13],[186,-30]],2.4,'#7d6e4b',1,1);
  q+=op(E(she+20,G+2,60,7,'#141f2c'),.6)+g(`translate(${she+22} ${G}) scale(${-Z} ${Z})`,herWalk({lit:0,hand:[hx,hy],rope:rake,nod:4}));
  let arm='';seed(3);for(let i=0;i<16;i++)arm+=leaf(88+rr(-20,20),-112+rr(-14,10),rr(10,14),rr(0,360),blend(NIGHTK[i%4],LITK[i%4],.45));q+=kn(heKneel,he,1,[84,-92],arm)}
 else{const tip=[(FX-52-he)/Z,-20];const stick=br([[62,-136],[tip[0]+16,tip[1]]],7,INK,1,.9)+br([[63,-136],[tip[0]+15,tip[1]]],4.4,'#8a6148',1,.9);
  q+=kn(sheKneel,she,-1,[84,-116])+kn(heKneel,he,1,[84,-118],stick);
 }
 if(!goal&&share>=.3&&share<.62){ // potatoes wait in a basket beside her
  const x=462,y=G+18;for(const [a,b,r] of [[-14,-24,-14],[10,-26,12],[-2,-31,0]])q+=T(x+a,y+b,.95,sh([[-19,0],[-13,-7],[4,-8],[16,-4],[21,1],[13,6],[-6,7],[-15,5]],INK)+sh([[-17,0],[-12,-5.5],[4,-6.5],[14,-3],[19,1],[12,4.5],[-6,5.5],[-13,4]],'#7c3b4c')+br([[-11,-3],[2,-5],[13,-2]],2.2,'#a85a62',.4,.3),r);
  q+=sh([[x-32,y-22],[x+32,y-22],[x+26,y+3],[x,y+6],[x-26,y+3]],INK)+sh([[x-29,y-20],[x+29,y-20],[x+24,y+1],[x,y+4],[x-24,y+1]],'#93805a')+[-14,-7].map(v=>br([[x-28,y+v],[x,y+v+3],[x+28,y+v]],1.6,'#5f5340',1,1)).join('')+[-18,-6,6,18].map(v=>br([[x+v,y-20],[x+v*.85,y+2]],1.4,'#5f5340',1,1)).join('')}
 return q}
