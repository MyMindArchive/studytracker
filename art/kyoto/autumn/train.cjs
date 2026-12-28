/** The night train of the Eizan line, from the town into the tunnel of maples. The train stays in the picture and the land goes by: roofs, then single trees, then a
 *  crown that closes. The river carries it all a second time. At the goal it stands at the last station. */
const k=require('./common.cjs'),{W,R,rr,seed,INK,sh,po,br,E,g,op,clip,sky,halo,leaf,blend,mix,cl,herWalk,heKneel,sheKneel,CAPLIGHT,put,cupIn,grad}=k;
module.exports=(s,g)=>k.inSpring(()=>draw(s,g));
const RED=['#8f3b30','#b5532f','#cf7a3a','#dc9f4e','#a3442f'],DK=['#33283b','#46303d','#583a3e','#64483c','#3b2c40'];
const M=624,LONG=2100;
/** A maple: foot, height, width, how near. What is close to the line is lit by the train and the lamps. */
function maple(x,y,h,w,lit,sd,lean=0){seed(sd);const top=y-h,p=[[x,y],[x-4+lean*.1,y-h*.3],[x+5+lean*.4,y-h*.55],[x+lean,y-h*.78]],tw=h*.075;
 let q=br(p,tw,'#201c2b',1,.4)+br([[x+lean*.3,y-h*.45],[x-w*.22,y-h*.66],[x-w*.42,y-h*.74]],tw*.55,'#201c2b',1,.2)+br([[x+lean*.35,y-h*.5],[x+w*.24+lean,y-h*.7],[x+w*.42+lean,y-h*.76]],tw*.55,'#201c2b',1,.2);
 const L=[],n=Math.round(w*h/330);for(let i=0;i<n;i++){const t=rr(0,6.283),r=Math.sqrt(R()),c=[[0,.86,.34,.13],[-.27,.74,.26,.12],[.27,.76,.26,.12],[0,.68,.34,.09]][i%4];L.push([x+lean+(c[0]+Math.cos(t)*r*c[2])*w,y-h*(c[1]+Math.sin(t)*r*c[3]*1.15),rr(.75,1.25)*Math.sqrt(h)*.62,rr(0,360),Math.floor(R()*5)])}
 return q+L.sort((a,b)=>a[1]-b[1]).map(([X,Y,z,a,i])=>leaf(X,Y,z,a,blend(DK[i],RED[i],cl(lit*(.3+.9*(Y-top)/h+.18*(i%3-1)))))).join('')}
const hut=(x,y,z,on)=>g(`translate(${x} ${y}) scale(${z})`,po([[-34,0],[34,0],[34,-34],[-34,-34]],'#1c2f45')+po([[-46,-30],[46,-30],[32,-56],[-32,-56]],'#16263a')+br([[-46,-30],[46,-30]],2.4,'#3f5f78',1,1)+(on?po([[-22,-8],[-4,-8],[-4,-25],[-22,-25]],'#e2a857')+br([[-13,-25],[-13,-8]],1.6,'#1c2f45',1,1):'')+(on>1?po([[8,-8],[24,-8],[24,-25],[8,-25]],'#e2a857')+br([[16,-25],[16,-8]],1.6,'#1c2f45',1,1):''));
const LANDS=[];{seed(77);for(let i=0;i<34;i++){const u=i/33;LANDS.push({d:760+Math.pow(u,.8)*2350,y:rr(560,574),h:rr(200,320),w:rr(170,240),s:200+i})}}
const lampPost=(x,y,h)=>br([[x,y],[x,y-h]],4,INK,1,1)+halo(x,y-h-6,54,'#f0b25a',.55)+po([[x-9,y-h+4],[x+9,y-h+4],[x+7,y-h-16],[x-7,y-h-16]],INK)+po([[x-6,y-h+1],[x+6,y-h+1],[x+5,y-h-13],[x-5,y-h-13]],'#f6d89a')+po([[x-13,y-h-15],[x+13,y-h-15],[x,y-h-24]],INK);
function train(goal){let q='';const T0=366,B0=578,CR='#a7a99f',RD='#7b3b34',RD2='#562b31';
 const under=(x)=>po([[x-52,B0-2],[x+52,B0-2],[x+44,B0+12],[x-44,B0+12]],'#141c2c')+[-27,27].map(v=>E(x+v,B0+11,14,14,INK)+E(x+v,B0+11,9,9,'#4d6a76')+E(x+v,B0+11,3,3,INK)).join('');
 q+=under(190)+under(470)+under(700);
 q+=br([[-5,T0-58],[732,T0-58]],1.6,'#101a2b',1,1)+br([[392,T0-4],[416,T0-32],[388,T0-55]],3.2,INK,1,1)+br([[366,T0-56],[416,T0-56]],3.6,INK,1,1);
 q+=sh([[118,T0-8],[330,T0-13],[566,T0-10],[572,T0+8],[106,T0+10]],'#22374b')+po([[220,T0-20],[300,T0-20],[306,T0-8],[214,T0-8]],'#1a2b3d')+sh([[600,T0-10],[760,T0-12],[760,T0+8],[594,T0+8]],'#22374b');
 const shell=(pts)=>po(pts.map(([x,y])=>[x+(x<300?-2.6:x>560&&x<580?2.6:x>580&&x<620?-2.6:0),y+(y>560?2.6:y<380?-2.6:0)]),INK)+po(pts,CR)+clip(pts,po([[0,520],[760,520],[760,B0],[0,B0]],RD)+po([[0,514],[760,514],[760,520],[0,520]],'#c9a55f')+po([[0,562],[760,562],[760,B0],[0,B0]],RD2)+po([[0,T0],[760,T0],[760,T0+9],[0,T0+9]],'#84897f'));
 q+=po([[570,400],[600,400],[600,560],[570,560]],'#141c2c')+[410,430,450,470,490,510,530].map(y=>br([[572,y],[598,y]],2,'#2f4358',1,1)).join('');
 q+=shell([[112,T0],[570,T0],[570,B0],[92,B0],[84,B0-22],[86,480],[96,410]])+shell([[600,T0],[760,T0],[760,B0],[600,B0]]);
 // the front: one bent pane, the name of the last station over it
 q+=po([[92,500],[96,452],[106,402],[132,402],[132,500]],INK)+po([[95.5,497],[99,453],[108.5,405],[129,405],[129,497]],'#c4924e')+sh([[108,497],[106,470],[112,456],[122,458],[126,474],[126,497]],'#33475a')+E(116,447,8,9,'#33475a')+po([[108,440],[126,440],[124,434],[111,434]],'#22303f');
 q+=halo(88,546,84,'#f8e3b0',.5)+E(92,546,7,9,'#fbeec6')+po([[-5,528],[86,541],[86,551],[-5,606]],'#f3cf86','opacity=".2"');
 const win=(a,b,fill)=>{const y0=398,y1=504,w=[[a,y0],[b,y0],[b,y1],[a,y1]];return po([[a-3.4,y0-3.4],[b+3.4,y0-3.4],[b+3.4,y1+3.4],[a-3.4,y1+3.4]],INK)+clip(w,po(w,'#c4924e')+po([[a,y0],[b,y0],[b,y0+22],[a,y0+22]],'#d6ad69')+po([[a,y0+22],[b,y0+22],[b,y0+24.6],[a,y0+24.6]],'#a87840')+po([[a,y1-26],[b,y1-26],[b,y1],[a,y1]],'#b5813f')+fill)+br([[a,y1+1],[b,y1+1]],2,'#e9e2cb',1,1)};
 const strap=x=>br([[x,398],[x,414]],2,'#6a4b36',1,1)+E(x,420,5.4,6,'#6a4b36')+E(x,420,3.2,3.8,'#d6ad69'),seat=x=>sh([[x-17,508],[x-18,470],[x-11,458],[x+11,458],[x+18,470],[x+17,508]],'#2a4b66')+br([[x-11,462],[x,460],[x+11,462]],2.4,'#dfe2d8',.8,.8);
 const door=(a,open)=>po([[a-3,384],[a+59,384],[a+59,560],[a-3,560]],INK)+(open?po([[a,387],[a+56,387],[a+56,560],[a,560]],'#c4924e')+po([[a,387],[a+56,387],[a+56,410],[a,410]],'#d6ad69')+po([[a,540],[a+56,540],[a+56,560],[a,560]],'#8a6b4e')+strap(a+28):[0,28.5].map(v=>po([[a+v,387],[a+v+27,387],[a+v+27,557],[a+v,557]],'#94988f')+po([[a+v+5,398],[a+v+22,398],[a+v+22,500],[a+v+5,500]],'#c4924e')).join(''));
 q+=win(150,214,strap(168)+strap(196)+seat(182))+door(230,goal);
 // a table between two seats in the widest window
 q+=win(304,496,goal?seat(330)+seat(470)+strap(370)+strap(400)+strap(430):sh([[300,508],[300,458],[318,446],[338,458],[342,508]],'#2a4b66')+sh([[500,508],[500,458],[482,446],[462,458],[458,508]],'#2a4b66')+put(heKneel([74,-140],cupIn(80,-148)),358,564,.46,1,CAPLIGHT)+put(sheKneel([74,-140],cupIn(80,-148)),446,560,.5,-1)+po([[384,500],[420,500],[420,508],[384,508]],'#8a6b4e'));
 q+=win(512,556,strap(534)+seat(534))+win(614,680,strap(632)+strap(662)+seat(648))+win(694,760,strap(712)+seat(724));
 q+=op(po([[318,398],[332,398],[300,504],[286,504]].map(([x,y])=>[x+20,y]),'#fff6d8'),.14);
 for(const x of [262,410,560,690])q+=op(E(x,542,1,1,INK),0);
 return q}
function draw(share,goal){const s=goal?1:share,off=s*LONG,at=(d,p)=>430-(d-off)*p;
 let q0=sky('#0b1730','#1a3857','#477385',560),q='';
 seed(4);for(let i=0;i<44;i++)q+=E(rr(6,722),rr(14,300),rr(.7,1.5),rr(.7,1.5),'#93a9b3');
 const mx=mix(600,540,s);q+=halo(mx,110,90,'#c9cbb0',.26)+E(mx,110,25,25,'#cfcdb4')+op(sh([[mx-19,108],[mx-6,98],[mx+8,104],[mx+12,116],[mx-2,122],[mx-14,120]],'#a9b3a8'),.5);
 const H=[[-900,300],[-700,250],[-520,304],[-360,236],[-200,280],[-60,214],[100,262],[260,196],[420,250],[600,206],[780,262],[960,330]];q+=sh([[-900,700],...H.map(([x,y])=>[x,mix(y+90,y-10,s)]),[960,700]].map(([x,y])=>[x+s*160,y]),'#28506a');
 q+=sh([[-900,700],...H.map(([x,y])=>[-x*1.05+60,mix(y+190,y+96,s)]).reverse(),[1000,700]].map(([x,y])=>[x+s*60,y]),'#1e4159');
 // the town that is left behind
 q+=sh([[-420,700],[-420,330],[-60,318],[300,326],[640,316],[860,352],[1000,480],[1000,700]].map(([x,y])=>[x+s*LONG*.4,y]),'#1b3a50');seed(12);for(let row=0;row<2;row++)for(let i=0;i<13;i++){const x=i*62-60+row*30+rr(-8,8)+s*LONG*(.34+.12*row);if(x<790)q+=hut(x,342+row*28+Math.sin(x*.012)*7,rr(.72,1.05)+row*.26,(i*7+row)%3)}
 q+=sh([[-20,548],[200,540],[420,546],[760,538],[760,M],[-20,M]],'#1b3a45');
 // trees behind the line, few at first
 const T=LANDS.map(t=>({...t,x:at(t.d,.62)})).filter(t=>t.x>-170&&t.x<900);for(const t of T)q+=maple(t.x,t.y,t.h*1.25,t.w*1.15,(.55+.5*s)*rr(.75,1.15),t.s,rr(-14,14));
 q+=halo(330,470,470,'#e9a955',.26,170);
 const behind=q;q=train(goal);
 // the bridge
 q+=po([[-5,590],[732,590],[732,595],[-5,595]],'#7f979d')+po([[-5,595],[732,595],[732,612],[-5,612]],'#2a3b4c')+br([[-5,612],[732,612]],2,INK,1,1);for(let x=-20+(off*1)%46;x<740;x+=46)q+=br([[x,596],[x+23,611]],2,'#4d6a76',1,1)+br([[x+23,611],[x+46,596]],2,'#4d6a76',1,1);
 for(const x of [96,396,676])q+=po([[x-15,612],[x+15,612],[x+18,M+6],[x-18,M+6]],'#40515d')+po([[x+5,612],[x+15,612],[x+18,M+6],[x+7,M+6]],'#2f3f4c');
 if(goal){ // the last station: a wooden platform, two lamps, a board with its name
  q+=po([[150,572],[732,572],[732,594],[150,594]],INK)+po([[153,574],[732,574],[732,582],[153,582]],'#8a6b4e')+po([[153,582],[732,582],[732,592],[153,592]],'#5f4a3d')+[200,250,300,350,400,450,500,550,600,650,700].map(x=>br([[x,574],[x,582]],1.6,'#5f4a3d',1,1)).join('');
  q+=lampPost(538,572,132)+br([[600,574],[600,500]],4.4,INK,1,1)+br([[680,574],[680,500]],4.4,INK,1,1)+po([[590,476],[690,476],[690,518],[590,518]],INK)+po([[593,479],[687,479],[687,515],[593,515]],'#dfe2d8')+po([[593,506],[687,506],[687,515],[593,515]],'#8e4336')+`<text x="640" y="501" font-size="21" text-anchor="middle" fill="#141c2c" font-family="Noto Serif JP,WenQuanYi Zen Hei" letter-spacing="7">鞍馬</text>`;
  const me=(fox)=>put(herWalk({lit:.6,hand:[84,-200],nod:4}),452,574,.43,-1)+put(k.hisWalk({rest:1}),330,574,.43,1,g('translate(0 -344) translate(-176 -494)',br([[146,442],[137,396],[136,348],[152,339],[180,346]],2.2,'#7f98a8',.7,.4)));q+=op(E(330,575,34,4,INK),.4)+op(E(456,575,34,4,INK),.4)+me()}
 // boughs in front, over the train: they come with the woods
 const near=cl((s-.3)/.6);let over='';if(near>0){const n=Math.round(330*near),r0=mix(-150,0,near);seed(52);const L=[];for(const [x,y,a,b,w] of [[60,60,170,70,1],[250,34,150,56,1],[440,40,150,54,1],[640,64,140,74,1],[30,180,70,90,.6],[716,190,48,80,.5],[170,128,110,40,.6],[560,126,100,38,.5]])for(let i=0;i<Math.round(105*w);i++){const t=rr(0,6.283),r=Math.sqrt(R()),u=R();if(u<near)L.push([x+Math.cos(t)*r*a,y+Math.sin(t)*r*b+r0*.5,rr(10,16),rr(0,360),Math.floor(R()*5)]);else R()}
  over+=br([[-10,250],[40,140],[140,70],[280,40]],18,'#1a1826',1,.2)+(near>.5?br([[740,260],[700,150],[600,80],[470,50]],16,'#1a1826',1,.2):'');over+=L.sort((a,b)=>a[1]-b[1]).map(([x,y,z,a,i])=>leaf(x,y,z,a,blend(DK[i],RED[i],cl(.06+(y-10)/210)))).join('')}
 // the river
 const land=behind+q+over,wv=`<filter id="tw" x="-10" y="${M-5}" width="${W+20}" height="230" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".006 .09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="11" xChannelSelector="R" yChannelSelector="A"/></filter>`;
 let o=q0+land+wv+clip([[-5,M],[732,M],[732,840],[-5,840]],po([[-5,M],[732,M],[732,840],[-5,840]],'#16344d')+op(`<g filter="url(#tw)">`+g(`translate(0 ${2*M}) scale(1 -1)`,q0+land)+'</g>',.72));
 const [d,u]=grad([[0,'#17364f'],[1,'#0f2138']],M,775);o+=d+op(po([[-5,M],[732,M],[732,775],[-5,775]],u),.24);
 seed(15);for(let i=0;i<26;i++){const y=rr(M+8,756),x=rr(0,727),l=rr(26,80);o+=op(br([[x-l,y],[x,y-1.5],[x+l,y]],rr(1.2,2.6),i%3?'#12293e':'#8fb0b6',.1,.1),.45)}
 seed(16);const fl=Math.round(8+46*s);for(let i=0;i<fl;i++)o+=g(`translate(${rr(0,727)} ${rr(M+10,752)}) scale(1 .42)`,leaf(0,0,rr(6,10),rr(0,360),blend(DK[i%5],RED[i%5],rr(.4,.95))));
 seed(17);for(let i=0;i<Math.round(9*near);i++)o+=leaf(rr(20,700),rr(230,600),rr(7,10),rr(0,360),RED[1+i%3]);
 // stones and grass on our side
 for(const [x,y,w,h] of [[40,764,74,32],[700,766,70,40],[640,768,44,22]])o+=sh([[x-w,y+12],[x-w*.8,y-h*.45],[x-w*.2,y-h],[x+w*.5,y-h*.8],[x+w,y+12]],'#12263b')+br([[x-w*.7,y-h*.5],[x-w*.2,y-h*.97],[x+w*.45,y-h*.78]],2.4,'#4d7680',.3,.3);
 return o}
