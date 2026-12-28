const k=require('./common.cjs'),{W,H,R,rr,seed,INK,sh,po,br,T,E,g,op,clip,sky,halo,plume,blend,mix,cl,fist,heKneel,sheKneel,cupIn,CAPLIGHT,SKIN,C}=k;
const Z=.8,G=694,CX=364;
const moon=(x,y,r,t)=>halo(x,y,r*2.5,'#b9c4b4',.34)+E(x,y,r,r,'#d6d3b9')+clip(Array.from({length:40},(_,i)=>[x+Math.cos(i/40*6.2832)*r,y+Math.sin(i/40*6.2832)*r]),
  // the marks of the moon: in Japan a rabbit that pounds rice
  g(`translate(${x} ${y}) scale(${r/100}) rotate(-6)`,op(sh([[-46,52],[-52,18],[-34,-6],[-16,-14],[-2,-6],[8,14],[6,40],[-8,56]],'#a6b0a4')+sh([[-20,-8],[-30,-28],[-18,-42],[0,-42],[10,-28],[4,-12]],'#a6b0a4')+sh([[-22,-26],[-42,-58],[-48,-80],[-34,-78],[-8,-36]],'#a6b0a4')+sh([[-8,-38],[-14,-70],[-6,-90],[4,-78],[4,-40]],'#a6b0a4')+br([[0,4],[22,-6],[36,-10]],11,'#a6b0a4',1,.9)+br([[34,-34],[37,30]],7,'#a6b0a4',1,1)+sh([[18,30],[58,30],[52,58],[60,66],[16,66],[24,58]],'#a6b0a4')+sh([[60,-70],[82,-50],[90,-20],[76,-30],[62,-50]],'#b9bda9'),.34)));
const ball=(x,y,r)=>E(x,y,r+1.3,r+.9,INK)+E(x,y,r,r-.4,'#b9c3c0')+E(x-1.2,y-1.6,r-1.8,r-2.2,'#ece7d6');
/** fifteen for the fifteenth night: nine, four and two, the last two in line with whoever looks */
const SPOTS=[];for(const [n,y] of [[3,0],[2,-19],[1,-38]])for(let d=0;d<(n===1?2:n);d++)for(let i=0;i<n;i++)SPOTS.push([(i-(n-1)/2)*25,y-((n===1?2:n)-1)*2.5+d*5]);
const stand=(n)=>{let s=op(E(CX,G+1,62,6,'#0d1a2b'),.5);
 s+=po([[CX-38,G],[CX+38,G],[CX+34,G-40],[CX-34,G-40]],INK)+po([[CX-35.5,G-2],[CX+35.5,G-2],[CX+32,G-40],[CX-32,G-40]],'#a98a63')+po([[CX+14,G-2],[CX+35.5,G-2],[CX+32,G-40],[CX+14,G-40]],'#8a6c50')
  +sh([[CX-9,G-20],[CX,G-30],[CX+9,G-20],[CX,G-10]],'#3f3034')
  +po([[CX-58,G-58],[CX+58,G-58],[CX+52,G-38],[CX-52,G-38]],INK)+po([[CX-55,G-56],[CX+55,G-56],[CX+49.6,G-40],[CX-49.6,G-40]],'#c4a577')+po([[CX-55,G-56],[CX+55,G-56],[CX+54,G-52],[CX-54,G-52]],'#dcc091');
 // white paper with its corner over the edge
 s+=po([[CX-47,G-60],[CX+47,G-60],[CX+38,G-55],[CX+4,G-38],[CX-36,G-55]],'#dfe2d8')+br([[CX-36,G-55],[CX+4,G-38],[CX+38,G-55]],1.2,'#8398a3',1,1);
 SPOTS.slice(0,n).forEach(([x,y])=>s+=ball(CX+x,G-68+y,12.4));return s};
const bowl=(x,left)=>{let s='';if(left)for(const [a,b] of [[-14,-24],[0,-28],[14,-24]].slice(0,left))s+=E(x+a,G+b,13,9,'#e2dfd0');
 return s+sh([[x-32,G-24],[x-26,G-8],[x-12,G+1],[x+12,G+1],[x+26,G-8],[x+32,G-24],[x,G-20]],INK)+sh([[x-29,G-22],[x-24,G-9],[x-11,G-1],[x+11,G-1],[x+24,G-9],[x+29,G-22],[x,G-18]],'#8e4336')+br([[x-27,G-18],[x-20,G-8],[x-9,G-3]],2.4,'#b36a50',.4,.3)};
const vase=(x)=>{let s='';for(const [h,l,z] of [[176,-34,1.25],[204,10,1.4],[150,44,1.15],[128,-58,1],[186,-8,1.2]])s+=plume(x,G-44,h,l,z,'#c6c5ac','#93a09c','#56707a');
 for(const [l,h] of [[-50,70],[46,86],[70,56]])s+=br([[x,G-44],[x+l*.4,G-44-h],[x+l,G-44-h*.7]],4,'#3f6a68',1,.05);
 return s+sh([[x-8,G-54],[x-8,G-42],[x-19,G-28],[x-17,G-6],[x-9,G],[x+9,G],[x+17,G-6],[x+19,G-28],[x+8,G-42],[x+8,G-54]],INK)+sh([[x-6,G-52],[x-6,G-41],[x-16.5,G-27],[x-15,G-7],[x-8,G-2],[x+8,G-2],[x+15,G-7],[x+16.5,G-27],[x+6,G-41],[x+6,G-52]],'#365f7d')+br([[x-12,G-29],[x-12,G-12]],3,'#6f9ab0',.5,.4)};
module.exports=(s,g)=>k.inSpring(()=>draw(s,g));
function draw(share,goal){
 const n=goal?15:Math.floor(share*15),t=goal?1:share,mx=mix(404,398,t),my=mix(478,196,Math.pow(t,.8)),r=mix(94,88,t);
 let q=sky('#0d1b36',blend('#1f4060','#2b5674',t),blend('#4d7284','#7f9fa4',t),560);
 seed(5);for(let i=0;i<34;i++){const x=rr(10,717),y=rr(14,300);if(Math.hypot(x-mx,y-my)>r*1.7)q+=E(x,y,rr(.7,1.5),rr(.7,1.5),'#9fb4bb')}
 q+=moon(mx,my,r,t);
 // thin clouds, and geese that cross late in the evening
 q+=op(sh([[60,300],[150,288],[250,292],[330,284],[372,290],[280,302],[150,304]],'#6f93a4'),.55)+op(sh([[470,232],[560,222],[640,226],[740,218],[740,232],[620,238],[540,240]],'#6f93a4'),.4);
 q+=sh([[-20,470],[90,424],[190,446],[300,418],[420,448],[540,410],[650,430],[760,400],[760,620],[-20,620]],'#2c556f')+sh([[-20,506],[120,480],[280,498],[430,476],[600,496],[760,470],[760,640],[-20,640]],'#214760');
 // mist, then the field in three rows, silver where the moon falls on it
 q+=op(sh([[-20,520],[180,508],[400,516],[600,506],[760,514],[760,534],[500,530],[240,536],[-20,534]],'#8fb0b6'),.3);
 seed(21);for(const [y,h,z,a,b,c,N] of [[566,34,.5,'#6f8f9b','#4a6d7f','#31566a',46],[606,56,.72,'#8ea6a6','#5d7f8d','#2a4c5f',30]]){q+=sh([[-20,y-6],[180,y-14],[400,y-6],[600,y-14],[760,y-6],[760,y+90],[-20,y+90]],blend('#1b3d53','#15324a',z));
  for(let i=0;i<N;i++){const x=(i+.5)/N*760-16+rr(-9,9),lit=cl(1-Math.abs(x-mx)/420);q+=plume(x,y+6,h*rr(.7,1.25),rr(4,13),z*rr(.85,1.15),blend(b,a,lit*(.45+.55*t)),blend(c,b,lit),c)}}
 q+=sh([[-20,640],[200,632],[500,638],[760,630],[760,770],[-20,770]],'#122b40');
 // the platform of bamboo, as at the villa of Katsura
 const P0=664,P1=716;q+=po([[-10,P0],[740,P0],[740,P1],[-10,P1]],'#3c4a4c');
 for(let i=0;i<=46;i++){const a=(i/46-.5)*700+363,b=(i/46-.5)*830+363;q+=br([[a,P0],[b,P1]],i%3?1.4:2.2,i%3?'#2a383d':'#22303a',1,1)+(i%2?br([[a+5,P0+2],[b+6,P1-2]],3,'#5b6a62',.8,.8):'')}
 q+=op(sh([[250,P0],[500,P0],[560,P1],[180,P1]],'#8ba39d'),.16+.16*t);
 q+=br([[-10,P0],[740,P0]],3,INK,1,1)+po([[-10,P1],[740,P1],[740,P1+13],[-10,P1+13]],'#2f3a40')+br([[-10,P1+1],[740,P1+1]],2.4,'#75827a',1,1)+br([[-10,P1+13],[740,P1+13]],3,INK,1,1);
 for(const x of [70,236,500,664])q+=po([[x-8,P1+13],[x+8,P1+13],[x+8,770],[x-8,770]],'#1c2833');
 seed(9);for(let i=0;i<44;i++){const x=rr(-6,733);q+=br([[x,772],[x+rr(-4,4),752],[x+rr(-12,12),rr(728,744)]],3.6,i%3?'#17374a':'#28505a',1,.1)}
 // the moon stands behind them, so their shadows come towards us, and hers has ears
 const he=186,she=544;
 q+=op(E(he,G+6,74,9,'#0e1c2c'),.55)+op(E(she,G+6,74,9,'#0e1c2c'),.55);
 // flat cushions
 for(const x of [he,she])q+=sh([[x-72,G+3],[x-66,G-7],[x+66,G-7],[x+72,G+3],[x+60,G+9],[x-60,G+9]],x===he?'#2d4a66':'#7a3b36')+br([[x-70,G+4],[x-58,G+9],[x+58,G+9],[x+70,G+4]],2,INK,.6,.6);
 q+=vase(682-34+4>0?56:56);
 const kn=(who,x,fx,h,prop='')=>g(`translate(${x} ${G}) scale(${Z*fx} ${Z})`,who(h,prop)+(who===heKneel?CAPLIGHT:''));
 const at=(x,fx,X,Y)=>[(X-x)/(Z*fx),(Y-G)/Z];
 if(goal){q+=kn(heKneel,he,1,[70,-140],cupIn(77,-148))+kn(sheKneel,she,-1,[70,-140],cupIn(77,-148))}
 else{const [sx,sy]=SPOTS[Math.min(14,n)],[hx,hy]=at(she,-1,CX+sx+16,G-68+sy-15);
  q+=kn(sheKneel,she,-1,[Math.min(150,hx),Math.min(hy,-92)],'');
  q+=kn(heKneel,he,1,[80,-128],'')}
 q+=stand(n);
 if(!goal){const [sx,sy]=SPOTS[n];const hx=she-Z*Math.min(150,(she-(CX+sx+16))/Z),hy=G+Z*Math.min((G-68+sy-15-G)/Z,-92);
  q+=ball(hx-9,hy+4,12)+g(`translate(${hx+3} ${hy-2}) scale(${-Z} ${Z})`,fist(0,0,38,.95));
  // he rolls the next one between his palms
  const px=he+Z*82,py=G-Z*128;q+=ball(px+9,py-10,11)+g(`translate(${px+11} ${py-22}) scale(${Z})`,fist(0,0,96,.9,SKIN));
  q+=bowl(268,n<6?3:n<11?2:1)}
 else q+=bowl(268,0);
 return q};
