/** The fire festival of Kurama: torches up a village street to the gate of the shrine. */
const k=require('./common.cjs'),{R,rr,seed,INK,sh,po,br,E,T,g,op,sky,halo,blend,mix,herWalk,hisWalk,put,cedar}=k;
module.exports=()=>k.inSpring(draw);
const fire=(x,y,z)=>halo(x,y-22*z,110*z,'#ee9a48',.5)+T(x,y,z,sh([[-13,6],[-19,-12],[-10,-30],[-14,-50],[2,-38],[6,-66],[17,-34],[21,-12],[13,6]],'#c4522c')+sh([[-9,6],[-12,-10],[-4,-28],[1,-22],[7,-44],[13,-22],[14,-8],[9,6]],'#ea9040')+sh([[-5,6],[-6,-6],[2,-22],[8,-8],[5,6]],'#f7d589'));
const torch=(x,y,z,lit)=>po([[x-3*z,y],[x+3*z,y],[x+3*z,y-70*z],[x-3*z,y-70*z]],INK)+sh([[x-5*z,y-58*z],[x+5*z,y-58*z],[x+13*z,y-104*z],[x,y-110*z],[x-13*z,y-104*z]],lit?'#8a6148':'#3f4a58')+[70,82,94].map(v=>br([[x-9*z,y-v*z],[x+9*z,y-v*z]],2.6*z,lit?'#d9b06a':'#5d6d78',1,1)).join('')+(lit?fire(x,y-106*z,z):'');
function draw(){let q=sky('#0b1730','#1b3552','#3c6076',430);
 seed(4);for(let i=0;i<34;i++)q+=E(rr(10,717),rr(14,220),rr(.7,1.4),rr(.7,1.4),'#93a9b3');
 q+=sh([[-20,330],[120,220],[260,170],[380,150],[500,172],[630,232],[760,320],[760,600],[-20,600]],'#1f435b');
 seed(16);for(let i=0;i<34;i++){const x=i*23-10,y=mix(170,330,Math.pow(Math.abs(x-370)/380,1.2));q+=cedar(x+rr(-6,6),y+46,rr(22,34),i%2?'#17364c':'#1b3e54')}
 // steps and the red gate
 q+=halo(368,300,150,'#e9a955',.4);for(let i=0;i<16;i++){const y=430-i*7,w=66-i*1.9;q+=po([[368-w,y],[368+w,y],[368+w,y-7],[368-w,y-7]],i%2?'#5b6f78':'#73878c')}
 q+=po([[320,318],[416,318],[416,262],[320,262]],'#33283a')+po([[340,318],[396,318],[396,272],[340,272]],'#f0c674')+[322,342,392,412].map(x=>po([[x-4,320],[x+4,320],[x+4,256],[x-4,256]],'#a4473a')).join('')+po([[314,268],[422,268],[422,258],[314,258]],'#a4473a')+sh([[286,256],[316,244],[334,220],[402,220],[420,244],[450,256],[368,250]],'#22384c')+br([[288,255],[318,243],[336,220],[400,220],[418,243],[448,255]],2.6,'#5f8296',.6,.6);
 // the street
 q+=po([[302,430],[434,430],[760,775],[-30,775]],'#3f5560')+po([[330,430],[406,430],[540,775],[196,775]],'#4f6670');
 q+=halo(368,640,340,'#dd8c40',.3,150);
 // houses on both sides, further ones first
 const vp=[368,392];for(const sd of [-1,1])for(let i=4;i>=0;i--){const d=[1,.68,.46,.31,.21][i],e=[.68,.46,.31,.21,.15][i],X=u=>vp[0]+sd*u,fx=d*330,bx=e*330,by=d*340+vp[1],cy=e*340+vp[1],ht=250,ty=by-ht*d,uy=cy-ht*e,wx=(a,b)=>{const x=mix(fx,bx,a),top=mix(ty,uy,a),bot=mix(by,cy,a);return [X(x),mix(top,bot,b)]},wall=['#3a3340','#44394a','#352f3e'][i%3];
  q+=po([[X(fx),by],[X(bx),cy],[X(bx),uy],[X(fx),ty]],wall)+(sd*1?po([[X(fx),by],[X(fx+220),by+20],[X(fx+220),ty-6],[X(fx),ty]],'#241f30'):'');
  for(const [a,b,c,h] of [[.1,.44,.45,.94],[.56,.9,.45,.94]])q+=po([wx(a,c),wx(b,c),wx(b,h),wx(a,h)],'#e2a857')+[.25,.5,.75].map(u=>br([wx(mix(a,b,u),c),wx(mix(a,b,u),h)],3.4*d,wall,1,1)).join('')+br([wx(a,mix(c,h,.35)),wx(b,mix(c,h,.35))],2.6*d,wall,1,1);
  q+=po([[X(fx-26*d),ty+66*d],[X(bx-26*e),uy+66*e],[X(bx+4),uy+46*e],[X(fx+4),ty+46*d]],'#2a4359')+po([[X(fx-36*d),ty+4],[X(bx-36*e),uy+3],[X(bx+60*e),uy-56*e],[X(fx+60*d),ty-56*d]],'#22384c')+br([[X(fx-36*d),ty+4],[X(bx-36*e),uy+3]],4*d,'#54768a',1,1)}
 // torches along the way: lit up to where they have come
 const ts=[];for(const sd of [-1,1])[[.24,0],[.33,0],[.46,sd<0?1:0],[.64,1],[.86,1]].forEach(([d,l])=>ts.push([vp[0]+sd*d*236,vp[1]+d*340,d*1.18,l]));ts.sort((a,b)=>a[1]-b[1]);for(const t of ts)q+=torch(...t);
 // the two with the large one between them
 const Y=722;q+=op(E(268,Y+2,64,8,'#14222e'),.6)+op(E(474,Y+2,60,8,'#14222e'),.6);
 q+=put(hisWalk({pull:1}),268,Y,.74,1,g('translate(0 -344) translate(-176 -494)',br([[146,442],[137,396],[136,348],[152,339],[180,346]],2.2,'#7f98a8',.7,.4)));
 q+=halo(368,470,170,'#ee9a48',.5)+sh([[362,620],[374,620],[392,500],[388,476],[348,476],[344,500]],INK)+sh([[363.5,617],[372.5,617],[389,500],[385,479],[351,479],[347,500]],'#8a6148')+[596,568,540,514,492].map((y,i)=>br([[361-i*3.2,y],[368,y+3],[375+i*3.2,y]],4,'#d9b06a',1,1)).join('')+fire(368,484,1.55);
 q+=put(herWalk({lit:.8,hand:[134,-196],nod:3}),474,Y,.74,-1)+put(k.fist(0,0,70,1.05,k.SKIN),366,Y-198,.74);
 for(const [x,y] of [[330,372],[410,350],[352,330],[392,402],[424,392]])q+=E(x,y,2,2.6,'#f0b25a');
 return q}
