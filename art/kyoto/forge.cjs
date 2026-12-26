// The forge on an autumn night: a smith and a fox spirit beat a sword, after the play Kokaji. node forge.cjs, then python3 forge.py
// Drawn flat, without the outlines of the other prints, cut into what stays, what moves and what grows. The box is 727 x 836, as the garden's
const W=727,H=836;const f=n=>(+n).toFixed(1);let sd=1;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},rr=(a,b)=>a+(b-a)*R();
const INK='#141c2c',PAPER='#e8dab2',SKIN='#d8b48c';
// smooth shapes through points, and brush strokes that swell and thin out
const cr=(p,closed,n=7)=>{const o=[],m=p.length,at=i=>closed?p[(i+m)%m]:p[Math.max(0,Math.min(m-1,i))];for(let i=0;i<(closed?m:m-1);i++){const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];for(let j=0;j<n;j++){const t=j/n,q=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);o.push([q(0),q(1)])}}if(!closed)o.push(p[m-1]);return o};
const P=a=>'M'+a.map(q=>f(q[0])+' '+f(q[1])).join('L');
const sh=(p,k,o='')=>`<path d="${P(cr(p,true))}z" fill="${k}" ${o}/>`,po=(p,k,o='')=>`<path d="${P(p)}z" fill="${k}" ${o}/>`;
const br=(p,w,k=INK,a=.25,z=.15)=>{const c=cr(p,false,8),n=c.length,L=[],Q=[];for(let i=0;i<n;i++){const u=i/(n-1),A=c[Math.max(0,i-1)],B=c[Math.min(n-1,i+1)],h=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/h,ny=(B[0]-A[0])/h,e=w*.5*((a+(1-a)*Math.min(1,u*5))*(z+(1-z)*Math.min(1,(1-u)*2.6)))*(1+.14*Math.sin(u*9+w));L.push([c[i][0]+nx*e,c[i][1]+ny*e]);Q.unshift([c[i][0]-nx*e,c[i][1]-ny*e])}return `<path d="${P([...L,...Q])}z" fill="${k}"/>`};
const T=(x,y,s,q,r=0,fx=1)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${r}) scale(${(s*fx).toFixed(3)} ${s.toFixed(3)})">${q}</g>`;
/** An eye without white, looking down at the work. */
const calm=w=>`<ellipse cx="${-w*.14}" cy="${w*.06}" rx="${w*.23}" ry="${w*.35}" fill="${INK}"/>`+br([[-w*.62,-w*.04],[-w*.1,-w*.34],[w*.42,-w*.26],[w*.92,w*.02]],w*.19,INK,.35,.2);
// ---- drawn poses, as in animation by hand: lean, dip, hand at the end of the shaft, angle of the shaft, second hand, step back, hair and sleeve that follow late.
// Then what only some have: `near` when the arm next to us passes in front of her, `long` how much of the shaft is seen when it points towards us,
// `bend` to which side the elbows go.
// The hammer goes round one way: from the floor (R) up at her side (L), over her head (A), down on the steel (E), and back in front of her to the floor (M)
const PO={R:[1,0,462,516,90,28,14,0,2,{near:1}],R2:[1,0,462,516,90,28,14,4,8,{near:1}],
 L1:[7,8,470,498,66,58,14,-3,-4,{near:1}],L2:[8,5,474,462,26,72,16,-5,-9,{near:1}],L3:[6,1,472,440,-16,84,24,-3,-6,{near:1,bend:[-1,1]}],
 A:[5,0,481,315,-24,80,36,0,0],B:[9,0,487,315,-15,80,34,-3,-6],C:[-6,2,468,322,-92,46,10,9,14],D:[-13,6,404,424,-150,46,8,15,26,{near:1}],
 E:[-15,13,498,553,-180,46,12,3,12,{near:1}],F:[-14,12,498,551,-179,46,12,-9,-9,{near:1}],F2:[-12,9,497,540,-174,46,12,-3,-4,{near:1}],
 M1:[-7,6,498,484,-200,46,12,-5,-10,{near:1,long:.8,bend:[1,-1]}],M2:[-2,5,488,488,-228,42,12,-4,-8,{near:1,long:.72}],M3:[1,3,470,506,-256,32,14,-2,-4,{near:1,long:.88}]};
const rot=(x,y,d)=>{const c=Math.cos(d*Math.PI/180),q=Math.sin(d*Math.PI/180);return [x*c-y*q,x*q+y*c]};
const ik=(S,H,sg,mn=1)=>{const d=[H[0]-S[0],H[1]-S[1]],n=Math.hypot(...d),k=Math.max(mn,n/138),a=68*k,b=71*k,t=(a*a-b*b+n*n)/(2*n),h=Math.sqrt(Math.max(0,a*a-t*t));return [S[0]+d[0]/n*t-d[1]/n*h*sg,S[1]+d[1]/n*t+d[0]/n*h*sg]};
// a sleeve hangs from the upper arm and swings a little late
const sleeve=(S,E,lag,k,ln,len=94)=>{const n=Math.hypot(E[0]-S[0],E[1]-S[1])||1,u=[(E[0]-S[0])/n,(E[1]-S[1])/n];let p=[u[1],-u[0]];if(p[1]>0||(Math.abs(p[1])<.15&&p[0]>0))p=[-p[0],-p[1]];const g=rot(0,1,-lag),a=(b,q,w=0)=>[b[0]+u[0]*q+p[0]*w,b[1]+u[1]*q+p[1]*w],C=a(E,13,6),dn=(b,q)=>[b[0]+g[0]*q,b[1]+g[1]*q];const back=Math.sign(S[0]-E[0])||1,B1=dn(C,len),M=dn(C,len*.5),B2=[B1[0]+back*17,B1[1]+4],B3=[B2[0]+back*13,B2[1]-20],un=[S[0]-(S[0]-E[0])*.28,Math.max(S[1],E[1]*.3+S[1]*.7)+26],Q=[C[0]-u[0]*16+p[0]*4,C[1]-u[1]*16+p[1]*4];
 const o=back*7;return {body:sh([a(S,-2,7),a(S,n*.5,15),Q,C,[C[0]+(M[0]-C[0])*.5-back*5,C[1]+(M[1]-C[1])*.5],[M[0]-back*7,M[1]],[B1[0]-back*3,B1[1]-12],B1,B2,B3,un,[S[0]+back*5,S[1]+20]],k)+sh([C,[C[0]+(M[0]-C[0])*.5-back*5,C[1]+(M[1]-C[1])*.5],[M[0]-back*7,M[1]],[B1[0]-back*3,B1[1]-12],B1,[B1[0]+o,B1[1]-2],[M[0]+o*.8,M[1]],[C[0]+o*1.2,C[1]+10]],ln),lines:br([a(S,0,7),a(S,n*.5,15),Q,C],2.2)+br([[B1[0]-back*2,B1[1]],B2,B3,un],2.4)+br([[C[0]+back*20,C[1]+20],[M[0]+back*17,M[1]+4],[B1[0]+back*12,B1[1]-14]],1.5)}};
const E=(x,y,a,b,k)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${k}"/>`;
const HC={S:'#ead6b4',D:'#d9bf9c',L:'#8f6552',H:'#161d2e',G:'#46536c',R:'#a4473a',W:'#dfe2d8',W2:'#a9bcc0',I:'#a88a88'};
const pth=(d,k,x='')=>`<path d="${d}" fill="${k}" ${x}/>`,ln=(d,w,k)=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const foxear=(x,y,r,z,back)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})">`+pth('M-12 4C-12 -10 -7 -24 3 -36C9 -25 13 -10 13 5C5 1 -5 0 -12 4z',back?HC.W2:HC.W)+pth('M-6 2C-6 -8 -2 -19 3.5 -27C7 -18 8.5 -8 8 3C4 0 -2 0 -6 2z',back?'#7f7c88':HC.I)+(back?'':pth('M-12 4C-12 -10 -7 -24 3 -36C-1 -24 -4 -12 -3.5 2C-7 1 -10 2 -12 4z','#eeeadb'))+'</g>';
// her face, turned towards whoever looks on
const face=(hl=0,tw=0)=>{const {S,D,L,H,G,R}=HC,h=hl;let q='';
 q+=foxear(-21,-49,-20+tw,.9,1);
 q+=pth(`M-24 -44C-14 -62 10 -66 26 -55C40 -45 44 -26 44 -6C44 10 ${45+h*.8} 24 ${49+h*1.2} 38C${40+h*1.2} 45 ${28+h} 46 ${20+h*.9} 42C${14+h*.8} 46 6 45 0 40L-20 0z`,H);
 q+=pth('M-26 -34C-30 -24 -30.5 -12 -29.5 -2C-29 6 -27.5 13 -23.5 19C-19.5 24.5 -14 29.5 -9 30.5C-3 31 5 26.5 12 19.5C18.5 13 22.5 5 24 -4L24 -34L0 -52z',S);
 q+=pth('M24 -14C22 0 16 11 6 19C0 23.5 -4.5 26 -6 30.4C0 29.8 6.5 25 12 19.5C18.5 13 22.5 5 24 -4z',D);
 // features
 q+=pth('M-3.5 -3C0 -8.5 9 -10 17.5 -5.5C12 -7 8.6 -6.4 7.8 -5C7.6 -.8 5.6 1.5 3 1.5C.3 1.5 -1.2 -.8 -1.1 -4.2C-2 -3.9 -2.8 -3.5 -3.5 -3z',H)+ln('M1.5 2.6C5.5 3.6 10 2.3 13 -.6',.6,L);
 q+=pth('M-14.5 -3C-16.5 -8 -22 -9.3 -28 -5.8C-26.5 -6.3 -25.4 -6 -25 -5C-25 -.9 -23.4 1.5 -21.1 1.5C-18.9 1.5 -17.9 -1.3 -18.1 -5.2C-16.7 -4.8 -15.3 -4 -14.5 -3z',H)+ln('M-17.3 2.4C-20 3.2 -23 2.5 -25 .4',.55,L);
 q+=pth('M13 -3C15.5 -3.6 18.5 -5.6 20.5 -8.6C20.3 -4.6 18 -1.5 13.6 -.8z',R)+pth('M-25.5 -3.2C-27 -4 -28.4 -5.2 -29.3 -7C-29.6 -4.3 -28.6 -1.8 -25.8 -1.3z',R);
 q+=pth('M-3.5 -14.5C2 -18.5 10 -19 17 -14.8C10 -16.6 3 -16.2 -3 -13z','#2c3345')+pth('M-14 -14.6C-18 -18.3 -23.5 -18.3 -28 -14.8C-23.5 -16.2 -18.5 -15.8 -14.3 -13z','#2c3345');
 q+=ln('M-14.8 7.2C-16.3 9.3 -15.3 10.5 -13 10.6',1,L)+ln('M-9.2 10.3C-8.5 9.9 -8.2 9.3 -8.3 8.6',.8,L);
 q+=pth('M-17.5 17.3C-15.8 15.8 -14.3 15.7 -12.8 16.3C-11 15.6 -8.5 16 -5.8 17.5C-9.5 18.2 -14 18.2 -17.5 17.3z','#a5493c')+pth('M-17.5 17.3C-14 18.2 -9.5 18.2 -5.8 17.5C-7.5 20.3 -9.7 21.4 -12 21.3C-14.3 21.1 -16.3 19.8 -17.5 17.3z','#bb6353');
 // fringe swept to one side, locks on both cheeks
 q+=pth(`M-12 -56C-24 -52 -31 -40 -33 -26C-35 -10 -34 6 ${-31+h*.3} 24C${-29+h*.2} 12 -29.5 2 -28.5 -8C-28 -16 -24 -24 -17 -31C-13 -35 -10 -40 -9 -46z`,H)+pth(`M-14 -54C0 -64 24 -60 34 -42C40 -30 41 -12 40 4C${39+h*.5} 18 ${36+h*.9} 32 ${30+h*1.1} 42C${30+h} 28 ${27+h*.4} 12 24 -2C21 -14 14 -24 3 -29C-4 -32 -9 -37 -12 -44z`,H)+pth('M-13 -46C-15 -36 -20 -28 -26 -22C-21 -34 -20 -42 -16 -49zM-8 -46C0 -39 13 -33 22 -11C14 -20 -6 -28 -13 -44z',H);
 q+=ln('M31 -32C34 -20 35 -6 34 8',1.1,G)+ln('M7 -44C17 -42 24 -33 27 -21',.9,G)+ln('M-18 -49C-26 -42 -30 -31 -31 -18',.8,G);
 q+=foxear(16,-51,12+tw,.95,0)+pth('M-1 -47C3 -55 12 -57 20 -55.5C29 -53 34 -45 35 -36z',H)+ln('M1 -51C14 -54 25 -46 31 -32',1.1,G);
 return q};
/** The large hammer, lying along x from the hand at 0. The shaft goes right through the head and shows behind it; the bright end strikes. `k` paints all of it in one colour. */
const HEAD=[[154,-53],[160,-60],[190,-60],[196,-53],[196,30],[191,36],[159,36],[154,30]];
const hammer=k=>br([[-37,0],[70,1],[207,0]],10,k??'#7a5136',1,1)+(k?po(HEAD,k):br([[-35,-3],[70,-2],[152,-3]],2,'#b98a5a',1,1)+br([[199,-3.5],[206,-3]],1.8,'#b98a5a',1,1)+po(HEAD,'#3b434f')+po([[154,-53],[160,-60],[164,-60],[164,36],[159,36],[154,30]],'#56616d')+po([[154,-46],[154,-53],[160,-60],[190,-60],[196,-53],[196,-46]],'#8a959c')+br([[155,-45],[175,-44.5],[195,-45]],1.6,'#252c37',1,1)+br([[155,28],[175,28.5],[195,28]],1.4,'#252c37',1,1)+br([[154,-7],[151.5,0],[154,7]],2.2,'#252c37',.6,.6)+br([[196,-6],[198.5,0],[196,6]],2.2,'#252c37',.6,.6));
/** The sword when it is done, along x from the middle of the grip: the wrapped grip, the guard, the blade with its tempered edge. */
const sword=()=>{const c=x=>-.00058*x*x-.012*x,n=[37,70,105,140,175,205,228],top=x=>c(x)-6.9+x*.009,bot=x=>c(x)+6.4-x*.009,P1=[250,c(250)-8.5],A=n.map(x=>[x,top(x)]),B=[...n].reverse().map(x=>[x,bot(x)]),R1=n.map(x=>[x,top(x)+(bot(x)-top(x))*(.42+.05*Math.sin(x*.9))]);
 return po([[35,top(37)-2.6],...A.map(([x,y])=>[x,y-2.6]),[P1[0]+5,P1[1]-2.6],...B.map(([x,y])=>[x,y+2.6]),[35,bot(37)+2.6]],INK)+po([...A,P1,...B],'#9fb6c0')+po([...R1,P1,...B],'#fffdf0')+br(n.slice(0,6).map(x=>[x,top(x)+2]),1.2,'#e3edec',.6,.4)+po([[-34,-6.5],[30,-6.5],[30,6.5],[-34,7]],INK)+po([[-32,-4.8],[29,-4.8],[29,4.8],[-32,5.2]],'#24405c')+[-25,-13,-1,11,22].map(x=>po([[x-4.5,0],[x,-4],[x+4.5,0],[x,4]],'#d9d2b6')).join('')+po([[-37,-7.5],[-32,-7.5],[-32,8],[-37,7]],'#c9a55f')+po([[29.5,-13],[36,-13],[36,13],[29.5,13]],INK)+po([[31,-11.5],[34.8,-11.5],[34.8,11.5],[31,11.5]],'#c9a55f')+po([[36,-5],[42,-5.4],[42,4.6],[36,5]],'#e3c069')};
/** One tail of the fox spirit, from the root to the tip: fur, shade and tip in the three colours of `k`. */
const TAILS=[[[560,560],[606,600],[654,606],[690,570],[700,520],[718,488]],[[560,552],[606,566],[652,540],[676,486],[676,426],[700,380]],[[558,546],[596,536],[626,494],[634,432],[626,372],[646,322]]];
const tail=(pts,wd,lag,k=['#c4d0cd','#93aab2','#e9e4cf'])=>{const C=cr(pts.map(([x,y],i)=>{const u=i/(pts.length-1);return [x+lag*u*u*1.5,y+Math.abs(lag)*u*.5]}),false,9),n=C.length,wf=u=>wd*(u<.62?.3+.7*Math.sin(u/.62*Math.PI/2):Math.cos((u-.62)/.38*Math.PI/2)**.72),side=(a,b,q0,q1)=>{const L=[],Q=[];for(let i=Math.round(a*(n-1));i<=Math.round(b*(n-1));i++){const A=C[Math.max(0,i-1)],B=C[Math.min(n-1,i+1)],h=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/h,ny=(B[0]-A[0])/h,w=wf(i/(n-1));L.push([C[i][0]+nx*w*q0,C[i][1]+ny*w*q0]);Q.unshift([C[i][0]+nx*w*q1,C[i][1]+ny*w*q1])}return [...L,...Q]};
 const at=(u,q)=>{const i=Math.round(u*(n-1)),A=C[Math.max(0,i-1)],B=C[Math.min(n-1,i+1)],h=Math.hypot(B[0]-A[0],B[1]-A[1])||1,w=wf(i/(n-1));return [C[i][0]-(B[1]-A[1])/h*w*q,C[i][1]+(B[0]-A[0])/h*w*q]};
 return po(side(0,1,-1.08,1.08),'#22384f')+po(side(0,1,-1,1),k[0])+po(side(0,1,.3,1),k[1])+po([...side(.76,1,-1,1).slice(0,Math.ceil(side(.76,1,-1,1).length/2)),...side(.76,1,-1,1).slice(Math.ceil(side(.76,1,-1,1).length/2)),at(.7,.45),at(.77,.1),at(.71,-.35)],k[2])+br([at(.18,.1),at(.4,.15),at(.62,.05)],1.3,'#7e98a2',.4,.2)};
const TA='translate(45 118) scale(.84)',TB='translate(77 118) scale(.84)';
/**
 * The side of the forge that is open, on the night of the harvest moon, for which the dumplings and the grass stand on the tray. A forge needs a way out
 * for smoke and heat, and a paper window would not last a day beside the sparks. He sits before the ordinary night; she stands before the wall, which
 * has her shadow. The moon is paler than the steel, and nothing grows where the hearth stands.
 */
function outside(){const x1=246;let w='';const rad=d=>d*Math.PI/180;
 const leaf=(x,y,z,a,k)=>{const L=[[-130,.55],[-86,.86],[-42,1],[0,1.16],[42,1],[86,.86],[130,.55]],q=[];L.forEach(([d,l],i)=>{const t=rad(a+d);q.push([x+Math.sin(t)*z*l,y-Math.cos(t)*z*l]);if(i<6){const u=rad(a+(d+L[i+1][0])/2);q.push([x+Math.sin(u)*z*.5,y-Math.cos(u)*z*.5])}});q.push([x-Math.sin(rad(a))*z*.2,y+Math.cos(rad(a))*z*.2]);return po(q,k)+br([[x,y],[x-Math.sin(rad(a+8))*z*.95,y+Math.cos(rad(a+8))*z*.95]],1.2,k,1,.6)};
 w+=`<clipPath id="out"><rect x="0" y="0" width="${x1}" height="660"/></clipPath><linearGradient id="nt" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="560"><stop offset="0" stop-color="#132843"/><stop offset=".45" stop-color="#284d6b"/><stop offset="1" stop-color="#5d8a99"/></linearGradient><radialGradient id="mg"><stop offset=".3" stop-color="#a9bfb8" stop-opacity=".3"/><stop offset="1" stop-color="#a9bfb8" stop-opacity="0"/></radialGradient><g clip-path="url(#out)"><rect width="727" height="660" fill="url(#nt)"/>`;
 sd=77;for(let i=0;i<24;i++)w+=E(f(rr(6,x1-6)),f(rr(90,330)),1,1,'#8fa9b2');
 const mx=172,my=276;
 w+=`<g transform="translate(${mx} ${my}) scale(.86) translate(${-mx} ${-my})">`;
 w+=`<circle cx="${mx}" cy="${my}" r="130" fill="url(#mg)"/>`+E(mx,my,50,50,'#a5b1a8')+sh([[mx-34,my-22],[mx-10,my-38],[mx+20,my-32],[mx+34,my-12],[mx+14,my],[mx-12,my-8]],'#99a69f');
 w+=sh([[mx-104,my+24],[mx-50,my+16],[mx+4,my+22],[mx+60,my+14],[mx+112,my+22],[mx+62,my+30],[mx+4,my+33],[mx-50,my+28]],'#4a7187','opacity=".9"')+'</g>'+sh([[20,212],[70,205],[132,212],[80,219]],'#456c82','opacity=".55"');
 // hills and mist
 w+=sh([[-30,470],[30,410],[90,384],[150,404],[220,430],[300,396],[380,374],[470,404],[560,420],[650,388],[760,410],[760,640],[-30,640]],'#416f87')+sh([[-30,470],[90,452],[230,462],[380,446],[560,460],[760,450],[760,486],[380,492],[-30,498]],'#7fa3a9','opacity=".5"')
  +sh([[-30,520],[60,486],[150,480],[250,500],[340,482],[450,470],[570,494],[690,480],[760,488],[760,650],[-30,650]],'#2b536c')+sh([[-30,530],[140,522],[360,532],[560,522],[760,530],[760,556],[360,562],[-30,560]],'#6b939d','opacity=".34"')+sh([[-30,590],[100,572],[240,580],[380,570],[540,580],[760,570],[760,660],[-30,660]],'#19364e');
 // grass at the edge of the floor
 const G=[[14,650,14,-156,1.6],[38,650,20,-108,1.25]];
 G.forEach(([x,y,dx,dy,z],i)=>{const X=x+dx,Y=y+dy,k=i%2?['#9d9276','#c0b48e']:['#827f72','#a39b82'],p=(a,b)=>[X+a*z,Y+b*z];w+=br([[x,y],[x+dx*.2,y+dy*.5],[X,Y],p(4,-10)],2.4,'#0f2136',1,.6)+sh([p(-1,2),p(1,-9),p(7,-18),p(16,-22),p(26,-18),p(33,-6),p(24,-9),p(17,-7),p(10,-2),p(4,3)],k[0])+[[2,-6,12,-15,29,-9],[1,-2,9,-9,22,-7],[4,-12,15,-20,30,-11],[1,1,6,-4,14,-3]].map(([a,b,c,d,e,g])=>br([p(a,b),p(c,d),p(e,g)],1.7*z,k[1],.4,.2)).join('')+[[13,-5,17,2],[20,-8,26,1],[7,0,9,6]].map(([a,b,c,d])=>br([p(a,b),p((a+c)/2+1,(b+d)/2-1),p(c,d)],1.6*z,k[0],.7,.2)).join('')});
 for(const x of [4,26,50,76])w+=br([[x,650],[x+rr(-6,8),606],[x+rr(-26,26),568]],3.4,'#0f2136',1,.2);
 // the maple
 w+=br([[-10,196],[30,204],[64,222],[92,226]],8,'#1a1c28',1,.3)+br([[20,202],[52,190],[84,190],[108,198]],4.6,'#1a1c28',1,.3)+br([[36,206],[46,240],[60,264]],4.4,'#1a1c28',1,.3);
 const K=['#8e4336','#a5683a','#7a3a34','#b28448'];[[12,184,17,-20],[34,176,15,30],[58,178,17,10],[82,176,14,-30],[106,204,15,140],[92,238,16,170],[72,240,14,210],[48,226,16,30],[24,226,16,190],[38,254,15,220],[62,276,16,160],[14,250,13,170],[78,206,15,100],[4,214,15,240]].forEach(([x,y,z,a],i)=>w+=leaf(x,y,z,a,K[i%4]));
 w+=leaf(96,322,11,70,'#8e4336');return w+'</g>'}
/**
 * One moment of the work, in the order it is painted: what lies behind the steel, the steel, the smith, the tongues of fire of a blow, the fox
 * spirit, the sparks. `pose` is hers, `tap` how far the small hammer is down, `ts` and `sp` how old the sparks of the small and of the large
 * hammer are, `fi` one of three flames, `hit` when the large hammer lies on the steel; the fire jumps then. `share` is how much of the session is over.
 * With `done` the work is over: the finished sword stands upright on the block between them, his hands lie in his lap and she rests her hammer on the floor.
 */
function forge(A={},share=0){A={pose:'R',tap:0,sp:-1,ts:-1,fi:0,hit:0,...Object.fromEntries(Object.entries(A).filter(([,v])=>v!==undefined))};const PZ=PO[A.pose],WM='#efd6a2',GL=[1,1,.8,.8][A.sp]??.62,wm=(p,o=1)=>sh(p,WM,`opacity="${f(GL*o*10)/10}"`);const SH='#1b324c',FL='#0f1828';let s=`<defs><radialGradient id="w" gradientUnits="userSpaceOnUse" cx="330" cy="625" r="640"><stop offset="0" stop-color="${A.done?'#5a8593':'#8db2b3'}"/><stop offset=".24" stop-color="${A.done?'#456f83':'#5c8896'}"/><stop offset=".55" stop-color="${A.done?'#2f556f':'#386079'}"/><stop offset=".86" stop-color="${A.done?'#254862':'#2a4f6c'}"/><stop offset="1" stop-color="${A.done?'#1c3b57':'#1f415e'}"/></radialGradient><radialGradient id="hs"><stop offset="0" stop-color="#efa04e" stop-opacity=".5"/><stop offset=".5" stop-color="#dd8a48" stop-opacity=".2"/><stop offset="1" stop-color="#dd8a48" stop-opacity="0"/></radialGradient><radialGradient id="hg"><stop offset="0" stop-color="#d07a34" stop-opacity=".8"/><stop offset=".45" stop-color="#9a4a22" stop-opacity=".42"/><stop offset="1" stop-color="#7a3a1c" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#w)"/>`;
 // the wall of the forge: a rail, upright boards below
 s+=po([[0,556],[727,549],[727,642],[0,642]],'#1b3a55','opacity=".3"');for(const x of [70,128,186,246,304,362,440,498,556,616,674])s+=br([[x,556-x*.01],[x+1,642]],1.5,'#35586f',1,1);s+=po([[0,548],[727,541],[727,551],[0,558]],'#2c4c66');
 {const [,,hx,hy,an]=PZ;s+=`<g transform="${TB} translate(348 612) scale(1.115) translate(-348 -612)"><g transform="translate(${f(hx+36)} ${f(hy)}) rotate(${an}) scale(${PZ[9]?.long??1} 1)">`+hammer(SH)+'</g></g>'}
 // the shadow on the wall tells the truth: thin nose, cheek fur, full tail
 s+=`<g transform="${TB} translate(${-20-PZ[1]*1.2} ${PZ[1]}) rotate(${PZ[0]*.34} 590 660)">`+`<g transform="rotate(${-PZ[0]*.2-PZ[7]*.25} 650 640)">`
  +'</g>'
  +`<path d="M424 243C421 238 423 233 429 231C449 224 474 211 494 196C505 187 512 176 521 164C523 130 531 92 547 58C562 82 574 110 581 141C587 140 593 141 598 143C606 114 620 88 640 66C648 96 650 132 645 166C657 184 662 204 661 226C668 236 673 249 675 264C669 262 664 262 660 264C668 282 671 300 670 318C664 312 659 310 654 311C664 380 662 470 660 560C660 600 662 630 666 660H500C496 610 500 560 508 510C514 460 516 410 526 372C520 374 514 379 509 386C508 366 512 348 521 333C513 333 506 336 499 342C500 326 506 311 517 299C510 297 503 298 496 301C499 290 505 281 512 274C494 272 474 266 458 260C446 256 434 252 428 249z" fill="${SH}"/><path d="M517 208C523 201 533 198 543 200C537 206 527 210 517 208z" fill="#8fb0b8"/><path d="M541 88C548 104 554 122 557 141C549 143 543 147 539 152C536 130 537 108 541 88z" fill="#28455f"/></g>`;
 // the open side, the edge of the floor and the corner post, in front of the wall
 s+=outside()+po([[0,628],[242,624],[242,644],[0,646]],'#3a3238')+po([[0,628],[242,624],[242,628],[0,632]],'#5f4e4a')+po([[238,0],[256,0],[258,642],[238,642]],'#33283a')+po([[238,0],[242,0],[241.5,642],[238,642]],'#6b5750');
 // floor
 s+=po([[0,640],[727,628],[727,836],[0,836]],FL)+br([[-10,706],[300,700],[740,692]],2.2,'#27384f',1,1)+br([[-10,790],[340,782],[740,770]],2.6,'#27384f',1,1)+br([[212,640],[150,740],[96,836]],2,'#27384f',1,1)+br([[566,632],[610,730],[664,836]],2,'#27384f',1,1);
 // bellows box, then the low clay hearth it blows into, with its mouth between him and the anvil
 s+='<g transform="translate(0 -15)">'+br([[30,617],[52,616]],3.6,'#6b4630',1,1)+br([[30,607],[30,628]],5,'#6b4630',1,1)+po([[50,594],[206,589],[206,654],[50,660]],'#443a3e')+po([[50,594],[62,583],[206,579],[206,589]],'#5e4e4a')+br([[52,626],[204,621]],1.3,'#352d33',1,1)+br([[74,594],[75,658]],1.3,'#352d33',1,1);
 // the hearth keeps clear of the wooden post, and its mouth of his hands
 s+=po([[264,588],[348,585],[352,656],[262,660]],'#2f475d')+po([[264,588],[274,576],[340,573],[348,585]],'#496278')+br([[266,588.5],[306,587],[347,585.5]],1.4,'#64808f',1,1)+'<g transform="translate(307 0) scale(.7 1) translate(-288 0)">'+sh([[250,658],[251,622],[260,606],[288,599],[314,605],[324,620],[327,656]],'#5a4a49')+sh([[257,658],[258,625],[266,612],[288,606],[308,611],[317,623],[320,656]],'#151b28')
  +`<g transform="translate(0 652) skewX(${[0,-6,5][A.fi]}) scale(1 ${[.92,1.06,.84][A.fi]+(A.jump??A.hit)*.14}) translate(0 -652)">`+sh([[262,654],[266,636],[274,626],[280,615],[287,628],[296,618],[302,630],[309,627],[315,654],[288,658]],'#5f3838')+sh([[270,655],[275,640],[283,628],[290,640],[298,632],[305,654],[288,658]],'#8f4830')+sh([[280,655],[285,643],[290,650],[296,644],[298,655],[288,657]],'#bb6a3a')+'</g>'+[[262,654],[275,658],[289,655],[303,659],[316,654]].map(([a,b])=>sh([[a-8,b],[a,b-5.5],[a+8,b],[a,b+5]],'#232634')).join('')+sh([[246,664],[288,660],[332,662],[322,670],[288,673],[256,671]],'#5b4140','opacity=".45"')+'</g></g>';
 s+=`<ellipse cx="307" cy="632" rx="96" ry="62" style="mix-blend-mode:screen" fill="url(#hg)" opacity="${A.done?.55:.6}"/>`;
 if(!A.done)s+=`<ellipse cx="404" cy="626" rx="104" ry="70" fill="url(#hs)"/>`;
 s+=sh([[14,684],[44,678],[72,683],[68,712],[42,717],[18,712]],'#6d664f')+[24,34,44,54,62].map(x=>br([[x,684],[x+(44-x)*.12,714]],1.1,'#514b3b',1,1)).join('')+br([[16,697],[43,701],[70,696]],1.2,'#514b3b',1,1)+[[24,682],[36,677],[50,679],[62,682],[43,684]].map(([a,b],i)=>po([[a-8,b+2],[a-5,b-5],[a+6,b-6],[a+8,b+1],[a,b+4]],i%2?'#262b3a':'#1c212f')).join('');
 // rope and paper strips
 const rp=[[-10,34],[130,70],[290,78],[430,54],[560,22],[740,-14]];s+=br(rp,11,'#bfb491',1,1);const rc=cr(rp,false,12);for(let i=2;i<rc.length-1;i+=2)s+=br([[rc[i][0]-4,rc[i][1]-5],[rc[i][0]+4,rc[i][1]+5]],1.6,'#8a6a3e',.7,.7);for(const [x,y] of [[70,58],[180,76],[322,74],[456,48]]){s+=po([[x-2,y],[x+2,y],[x+2,y+8],[x-2,y+8]],'#bfb491');[[-10,6],[-1,24],[-10,42],[-1,60]].forEach(([a,b],i)=>{s+=po([[x+a,y+b],[x+a+14,y+b-3],[x+a+14,y+b+17],[x+a,y+b+20]],i%2?'#8c9a98':'#c4bea4')+br([[x+a,y+b+20],[x+a+14,y+b+17]],1,'#5c7280',.8,.8)})}
 // block
 s+=`<g transform="${TA}">`+sh([[22,742],[60,736],[180,734],[286,737],[306,745],[300,756],[24,757]],'#7f775f')+[60,110,160,210,258].map(x=>br([[x,737],[x-5,755]],1.2,'#5e5847',1,1)).join('')+po([[280,694],[338,692],[336,742],[284,745]],'#4d3f41')+po([[277,688],[288,680],[334,679],[342,686],[340,696],[279,698]],'#6f5b52')+po([[285,689],[292,684],[331,683],[336,688]],'#27506e')+br([[295,686.5],[312,686]],1.2,'#8fb0b8',.6,.4)+po([[354,634],[446,632],[448,744],[352,747]],'#33465a')+po([[354,634],[372,634],[371,747],[352,747]],'#263850')+po([[346,622],[358,605],[440,604],[454,620],[448,637],[352,639]],'#6b7f8d')+po([[346,622],[454,620],[448,637],[352,639]],'#46596b')+sh([[360,621],[400,620],[450,619],[443,630],[424,637],[388,638],[366,631]],'#e09f55',`opacity="${A.done?0:f(GL*15)/10}"`)+br([[366,641],[400,642],[440,640]],2.6,'#9a6a48',.3,.3)+br([[396,690],[398,716],[395,730]],1.3,'#22334a')+br([[430,700],[428,728]],1.2,'#22334a');
 const back=s+'</g>';s=`<g transform="${TA}">`;
 // the steel: a thick rough bar at the start, a blade by the end; hot only on the anvil, where the hammers land
 {const q=Math.pow(share,.75),mix=(a,b)=>a+(b-a)*q,xa=286,xb=mix(450,492),hw=mix(8,4.9),th=mix(7.5,2.8),tip=mix(2,30),sy=x=>614-mix(0,5.5)*Math.pow((x-400)/104,2),wob=x=>(1-q)*(1-q)*1.5*Math.sin(x*.062+.6);
 const eU=x=>sy(x)-hw+wob(x)*.6,eL=x=>{const base=sy(x)+hw*(1-.14*q*(x-xa)/(xb-xa))+wob(x+40);if(x<xb-tip)return base;const t=(x-(xb-tip))/tip;return base+(eU(xb)-base)*(q>.2?Math.pow(t,1.6):t*.3)},lo=x=>eL(x)+th*(x>xb-tip?1-.85*(x-xb+tip)/tip:1),cl=x=>Math.max(xa,Math.min(xb,x));
 const band=(x0,x1,fa,fb,k,sl=0)=>{const L=[],Q=[];for(let i=0;i<=26;i++){const x=x0+(x1-x0)*i/26,z=sl*(1-2*i/26)*(i>13&&x1>xb-1?0:1);L.push([x+z,fa(cl(x))]);Q.unshift([x-z,fb(cl(x))])}return po([...L,...Q],k)};
 s+=band(xa-2.3,xb+2.6,x=>eU(x)-2.1,x=>lo(x)+2.2,INK)+band(xa,xb,eU,lo,'#3a4654')+band(xa,xb,eU,eL,'#65737e')+br([xa+16,(xa+xb)/2,xb-tip*.7].map(x=>[x,eU(x)+hw*.62]),1.2,'#8b98a0',1,.4);
 // hottest where it lies on the iron; it fades to red and then to dark iron towards his hand
 s+=band(324,xb,eU,lo,'#6c4140',4)+band(338,xb,eU,lo,'#93402c',4)+band(338,xb,eU,eL,'#ab472c',4)+band(352,xb,eU,lo,'#c4562c',4)+band(352,xb,eU,eL,'#dc6d34',4)+band(368,xb,eU,lo,'#e28a3c',4)+band(368,xb,eU,eL,'#f2a64c',4)+band(383,Math.min(xb-3,447),eU,eL,'#fff1c6',4)+band(386,Math.min(xb-4,443),x=>eL(x)+.4,lo,'#f6c070',0);if(q<.4)s+=[[350,.3],[362,.7],[374,.25]].map(([x,u])=>sh([[x-3,eU(x)+hw*2*u],[x,eU(x)+hw*2*u-1.6],[x+4,eU(x)+hw*2*u],[x,eU(x)+hw*2*u+1.5]],'#8a3f2c')).join('')}
 const steel=s+'</g>';s=`<g transform="${TA}">`;
 // ------- the smith, all in white, on his knees
 s+=sh([[70,650],[104,626],[196,628],[256,656],[284,694],[276,730],[232,744],[70,748],[40,730],[44,690]],'#b3c1bf')+br([[120,640],[168,664],[250,700],[270,728]],3)+br([[92,664],[130,706],[210,738]],2.2)+br([[44,728],[130,748],[240,744],[280,726]],2.6)+br([[150,636],[190,650],[246,672]],1.8)
  +sh([[118,520],[146,492],[188,490],[212,516],[220,568],[212,640],[150,652],[92,646],[88,590],[98,548]],'#b3c1bf')+br([[118,522],[98,556],[90,600],[94,644]],2.6)+br([[176,494],[190,530],[176,580],[182,636]],2.4)+br([[158,494],[170,532],[158,580]],2)+po([[94,628],[214,620],[214,640],[94,650]],'#27486a')+br([[96,639],[150,640],[212,630]],1.4);
 s+=po(cr([[148,640],[196,644],[238,664],[268,698],[230,686],[188,668]],true,6),'#93a9ae')+po(cr([[121,530],[128,556],[138,586],[150,617],[124,606],[112,574]],true,6),'#93a9ae')+po(cr([[60,712],[112,722],[170,734],[222,738],[150,742],[84,738]],true,6),'#93a9ae')
  +wm([[118,522],[104,540],[95,566],[90,596],[93,640],[97,622],[99,590],[105,562],[122,536]],.75)+wm([[84,642],[58,664],[46,690],[43,716],[50,734],[54,704],[64,678],[90,654]],.6)+wm([[222,652],[254,658],[280,692],[275,724],[250,736],[262,714],[258,694],[236,672]])
  +br([[118,522],[98,556],[90,600],[94,644]],2.6)+br([[120,640],[168,664],[250,700],[270,728]],3)+br([[104,626],[70,650],[44,690],[40,730]],2.2);
 // far arm with the small hammer
 if(A.done)s+=sh([[186,508],[210,516],[238,548],[256,586],[248,606],[224,602],[198,560]],'#8fa5a9')+br([[190,510],[222,530],[254,584]],2)+T(256,600,.92,sh([[-9,-9],[2,-12],[11,-4],[9,8],[-1,11],[-10,3]],SKIN)+[0,1,2].map(q=>br([[-6+q*4.5,-7-q*.6],[-3+q*4.5,0],[-4+q*4.5,7-q]],1.2)).join(''),58);
 else s+=`<g transform="rotate(${A.tap*9} 186 508)">`+sh([[186,508],[212,516],[250,540],[262,552],[250,574],[222,572],[196,556]],'#8fa5a9')+br([[190,510],[226,522],[260,550]],2)+`<g transform="translate(${A.tap*27} ${A.tap*3}) rotate(${A.tap*51-(A.hit||A.off?14:0)} 258 556)">`+br([[250,560],[272,548]],12,SKIN,1,1)+br([[264,565],[296,530],[328,490]],5,'#6b4630',1,1)+T(274,551,.92,sh([[-9,-9],[2,-12],[11,-4],[9,8],[-1,11],[-10,3]],SKIN)+[0,1,2].map(q=>br([[-6+q*4.5,-7-q*.6],[-3+q*4.5,0],[-4+q*4.5,7-q]],1.2)).join(''),40)+`<g transform="translate(320 499) rotate(40)">`+po([[-19,-7],[-16,-9],[14,-9],[17,-6],[17,6],[14,9],[-16,9],[-19,7]],'#3b434f')+po([[-19,-7],[-16,-9],[14,-9],[17,-6],[-19,-4]],'#56616d')+po([[9,-9],[14,-9],[17,-6],[17,6],[14,9],[9,9]],'#8a959c')+'</g></g></g>';
 // head bent to the work, tall black cap
 s+=sh([[166,482],[186,480],[192,500],[168,504]],'#a78f7f')+po(cr([[152,440],[170,426],[192,430],[203,444],[204,455],[212,467],[206,471],[207,479],[202,484],[202,491],[188,497],[170,492],[156,476]],true,6),'#b99a83')+sh([[150,470],[166,464],[176,466],[181,478],[188,490],[200,493],[190,499],[170,496],[154,482]],'#9f8473')+sh([[146,446],[156,428],[176,424],[188,436],[176,448],[172,466],[164,470],[162,486],[150,478]],'#1c2c44')+`<path d="M146 444C138 414 130 380 136 346C146 336 168 336 180 346C190 372 197 404 199 436C182 429 164 432 146 444z" fill="#1c2c44"/>`+br([[139,362],[158,356],[184,360]],1.5,'#5a6270')+br([[150,362],[156,392],[166,426]],1.3,'#5a6270')+br([[186,451.5],[193,448.5],[201,451]],1.9,'#3a3a40',.4,.2)+T(196,461,1,calm(5.4),4,-1)+br([[196.5,483.8],[199.5,484.4],[203,483.3]],1.3,'#7d4a3c',.6,.4)+br([[176,494],[190,499]],1.2,'#96745c',.4,.2);
 // near arm and wide sleeve; tongs
 s+=sh([[124,530],[152,518],[178,540],[214,574],[238,588],[236,612],[214,636],[190,668],[168,664],[160,620],[136,590]],'#b3c1bf')+br([[128,528],[150,570],[186,596],[236,608]],2)+br([[126,534],[138,590],[162,622],[170,662]],3)+br([[170,664],[192,666],[216,634],[236,612]],2.6)+br([[176,598],[186,626],[180,658]],1.8)+sh([[230,588],[244,584],[256,594],[254,608],[240,614],[230,606]],SKIN)+[0,1,2].map(q=>br([[238+q*5,587-q*.5],[242+q*5,597],[239+q*5,609-q*2]],1.2)).join('')+wm([[196,560],[214,574],[238,588],[237,610],[216,634],[198,656],[210,628],[220,606],[212,588]],.95)+br([[170,664],[192,666],[216,634],[236,612]],2.6)+wm([[203.5,455],[212,467],[206,471],[207,479],[202,485],[202,491],[199,491.5],[200.5,484],[203,474],[206.5,466.5]],1.1)+br([[196.5,483.8],[199.5,484.4],[203,483.3]],1.3,'#7d4a3c',.6,.4);
 // tongs: two reins in his fist, a rivet, two jaws on the cold end
 if(!A.done)s+=br([[224,594],[250,602],[270,610],[298,606]],6.2,INK,.8,.8)+br([[224,605],[250,608],[270,610],[297,620]],6.2,INK,.8,.8)+br([[224,594],[250,602],[270,610],[298,606]],3,'#5d7080',.8,.8)+br([[224,605],[250,608],[270,610],[297,620]],3,'#4a5d6e',.8,.8)+E(270,610,3.2,3.2,'#93a5af');
 s+=sh([[230,588],[244,584],[256,594],[254,608],[240,614],[230,606]],SKIN)+[0,1,2].map(q=>br([[238+q*5,587-q*.5],[242+q*5,597],[239+q*5,609-q*2]],1.2)).join('');
 const X0=361,Y0=611;const man=s+'</g>';let front='';
 // no spark crosses a face: one that would rise in front of her or of him flies lower, and only between the two do they climb
 const low=(e,side,v,life)=>{for(let j=0;j<24;j++){let hit=false;for(let t=.02;t<life;t+=.015){const x=X0+side*Math.cos(e)*v*t*.96,y=Y0-Math.sin(e)*v*t+410*t*t;if(y<540&&(x>432||x<250)){hit=true;break}}if(!hit)break;e*=.88}return e};
 const burst=(k,seed,n,v0,v1,z,big)=>{sd=seed;for(let i=0;i<9;i++)R();let q='';const t=.012+k*.088;for(let i=0;i<n;i++){const e0=big?.05+1.15*Math.pow(R(),1.9):.15+1.2*R(),v=rr(v0,v1)*(big?1.15-.35*e0:.8),dot=big&&i%3===0,life=rr(.34,.92)*(big?1:.6),e=low(e0,i%2?1:-1,v,life),a=i%2?-e:-Math.PI+e,w=rr(2.4,5.2)*z,l0=rr(.05,.096);if(t>life)continue;const g=820,vx=Math.cos(a)*v,vy=Math.sin(a)*v+g*t,x=X0+vx*t*.96,y=Y0+Math.sin(a)*v*t+.5*g*t*t;if(y>752)continue;const u=t/life,sp=Math.hypot(vx,vy),l=Math.min(Math.hypot(x-X0,y-Y0)*.8+4,Math.max(8,sp*l0*(1-u*.45))),ex=vx/sp*l,ey=vy/sp*l;const c=u<.34?PAPER:u<.74?(i%4===0?'#f0c277':'#e0893d'):'#a8612f';q+=dot?sh([[x-w*.55,y],[x,y-w*.5],[x+w*.6,y+.3],[x,y+w*.5]],c):br([[x-ex,y-ey],[x-ex*.4,y-ey*.4-1],[x,y]],w*.8*(1-u*.45),c,.12,1)}return q};
 // tongues of fire at the moment of the blow
 const tongue=(a,r1,r2,w,c)=>{const d=[Math.cos(a),Math.sin(a)],p=[-d[1],d[0]],m=(r1+r2)/2,b=Math.cos(a)>0?-1:1;return sh([[X0+d[0]*r1-p[0]*w*.5,Y0+d[1]*r1*.9-p[1]*w*.5],[X0+d[0]*m-p[0]*w,Y0+d[1]*m*.9-p[1]*w],[X0+d[0]*r2+p[0]*w*.9*b,Y0+d[1]*r2*.9+p[1]*w*.9*b],[X0+d[0]*m+p[0]*w*.8,Y0+d[1]*m*.9+p[1]*w*.8],[X0+d[0]*r1+p[0]*w*.5,Y0+d[1]*r1*.9+p[1]*w*.5]],c)};
 const TG=[[-2.96,118,8],[-2.72,96,9],[-2.43,66,7],[-.72,64,7],[-.44,92,9],[-.19,112,8]];let bk='';
 if(A.sp===0){const st=(n,a,b,c)=>{sd=33;const p=[];for(let i=0;i<=n;i++){const q=-Math.PI*(-.03+1.06*i/n);p.push([X0+Math.cos(q)*b*rr(.62,1.16),Y0+Math.sin(q)*b*.66*rr(.62,1.06)]);if(i<n){const q2=-Math.PI*(-.03+1.06*(i+.5)/n);p.push([X0+Math.cos(q2)*a,Y0+Math.sin(q2)*a])}}return po(p,c)};bk+=st(13,44,116,'#e0893d')+st(11,30,80,'#f3e3b0')}
 if(A.sp===1)for(const [a,q,w] of TG)bk+=tongue(a,26,q,w,'#e0893d')+tongue(a,28,q*.72,w*.5,'#f3e3b0');
 if(A.sp===2)for(const [a,q,w] of TG)bk+=tongue(a,q*.82,q*1.3,w*.62,'#e0893d');
 const fire=bk&&`<g transform="${TB}">${bk}</g>`;if(A.sp>=1)front+=`<g transform="${TB}">`+burst(A.sp,77,120,300,1050,.92,1)+'</g>';if(A.ts>=0)front+=`<g transform="${TA}">`+burst(A.ts,19,11,150,330,.75,0)+'</g>';
 s=`<g transform="${TB} translate(36 0)">`;
 const RB='#a3bcc3',RD='#7d9aa7',LN='#dcd9c6',SK='#ead6b4',OB='#2f5a7e',GO='#c9a55f';
 const ear=(x,y,z,r,k)=>T(x,y,z,br([[0,26],[1,10],[0,-10]],1.7,k,.8,.5)+[-9,-4,1,6].map(q=>sh([[0,q+4],[4.5,q-1],[5.5,q-6],[1.5,q-2]],k)+sh([[0,q+4],[-4.5,q-1],[-5.5,q-6],[-1.5,q-2]],k)).join('')+sh([[0,-8],[2.2,-13],[0,-18],[-2.2,-13]],k),r);
 const [LE,DY,HX,HY,AN,SEP,SBX,hl,sl,{near=0,long=1,bend=near&&LE>-3?[1,-1]:[-1,near?-1:1]}={}]=PZ,PV=[515-DY*.5,520+DY],wr=(x,y,l=LE)=>{const q=rot(x,y,l);return [PV[0]+q[0],PV[1]+q[1]]},up=(l,q)=>`<g transform="translate(${PV[0]-515} ${DY}) rotate(${l} 515 520)">${q}</g>`;
 const SF=wr(-15,-95),SB=wr(SBX-4,-97),D1=rot(1,0,AN),HF=[HX,HY],HB2=[HX+D1[0]*SEP*long,HY+D1[1]*SEP*long],EF=ik(SF,HF,bend[0],near?.9:1),EB=ik(SB,HB2,bend[1],near?.9:LE>-3?1.12:1),keep=()=>{const q=s;s='';return q};let tot=s;s='';
 s+=tail(TAILS[0],19,-hl)+tail(TAILS[1],21,-hl*1.15)+tail(TAILS[2],20,-hl*1.3);tot+=keep();

 // the arm next to us: behind her head while she holds the hammer up, else in front of her, over all the rest
 const sb=sleeve(SB,EB,-sl*.8,near?RB:RD,LN,near?92:104),arm2=br([EB,[(EB[0]+HB2[0])/2,(EB[1]+HB2[1])/2],HB2],13,SK,1,.8)+sb.body+sb.lines;if(!near)s+=arm2;tot+=keep();
 s+=`<g transform="translate(515 728) skewX(${f(-LE*.2)}) translate(-515 -728)">`;
 // the under robe and the feet
 s+=sh([[402,717],[428,706],[450,711],[455,723],[434,731],[398,732],[385,726]],'#a9b2a6')+br([[384,728],[416,734],[454,727]],2.2)+sh([[590,712],[626,706],[648,716],[650,727],[616,732],[588,727]],'#a3ada3')+br([[588,728],[620,734],[650,728]],2.2);
 s+=sh([[482,540],[540,540],[566,610],[580,680],[588,718],[540,724],[500,716],[470,722],[440,712],[452,640]],'#aebfc0')+br([[506,560],[492,640],[470,716]],1.7)+br([[518,560],[522,640],[528,718]],1.7)+br([[528,556],[548,640],[562,716]],1.5);
 // the robe: front panel steps out, back panel trails behind the swing
 s+=sh([[476,508],[512,508],[508,590],[492,650],[470,700],[455,720],[420,714],[384,721],[399,682],[424,632],[450,580]],RB)
  +sh([[508,508],[560,506],[584,566],[610,616],[634,664],[662,704],[672,722],[648,727],[622,719],[590,726],[560,690],[536,630],[516,580]],RB);
 s+=br([[512,534],[507,590],[490,652],[463,721]],2.8)+br([[474,534],[450,582],[422,636],[385,720]],2.8)+br([[510,540],[530,612],[558,686],[590,726]],2.8)+br([[562,528],[586,568],[635,664],[671,720]],2.8)+br([[490,544],[476,600],[446,676]],1.7)+br([[540,540],[566,606],[612,690]],1.9)+br([[552,536],[588,596],[640,680]],1.5);
 s+=sh([[384,721],[420,714],[455,720],[459,712],[422,705],[388,711]],'#9fb0b0')+sh([[590,726],[626,718],[648,727],[672,722],[666,711],[646,717],[625,708],[584,717]],'#94a8ab');
 s+=sh([[518,540],[530,560],[548,620],[572,690],[584,716],[570,700],[548,662],[530,612]],RD)+sh([[566,540],[590,580],[624,632],[666,690],[652,704],[620,664],[592,618],[570,568]],RD)+sh([[474,560],[470,600],[456,650],[444,700],[432,708],[440,664],[454,612]],RD)
  +wm([[472,540],[450,582],[424,634],[402,682],[389,714],[403,711],[414,682],[434,640],[458,592]],1.05)+wm([[512,560],[507,600],[492,654],[468,714],[478,700],[498,654],[513,606]],.75)+br([[474,534],[450,582],[422,636],[385,720]],2.8)+br([[510,540],[530,612],[558,686],[590,726]],2.8)+br([[512,534],[507,590],[490,652],[463,721]],2.8);
 // rice ears climb from the hem
 for(const [x,y,z,r,k] of [[424,690,.92,-14,'#2f5a7e'],[446,676,.98,6,'#2f5a7e'],[438,652,.78,-20,GO],[466,646,.8,12,'#2f5a7e'],[462,612,.62,-8,GO],[488,600,.52,14,'#2f5a7e'],[600,694,.95,-24,'#2f5a7e'],[628,690,.98,-40,GO],[648,702,.72,-50,'#2f5a7e'],[584,662,.86,-12,GO],[612,656,.82,-34,'#2f5a7e'],[566,624,.7,-16,'#2f5a7e'],[592,622,.62,-36,GO],[556,582,.52,-22,'#2f5a7e']])s+=ear(x,y,z,r,k);
 s+='</g>'; tot+=keep();
 // body
 s+=sh([[482,424],[500,414],[530,410],[552,418],[562,450],[560,492],[558,520],[516,528],[478,522],[472,486],[474,450]],RB)+br([[482,430],[473,456],[472,492],[477,520]],2.4)+br([[553,420],[563,452],[560,500]],2.6);
 s+=po(cr([[508,388],[506,406],[492,422],[497,440],[506,454],[514,442],[532,414],[534,388]],true,6),SK)+br([[493,420],[499,446],[520,498]],7,LN,1,1)+br([[530,412],[522,446],[494,498]],8.5,LN,1,1)+br([[534,414],[527,448],[499,500]],1.6)+br([[526,412],[517,444],[490,494]],1.3)+br([[489,423],[495,450],[508,480]],1.5);
 tot+=up(LE,keep());
 // sash with a loose knot at the back
 s+=sh([[556,494],[582,482],[606,492],[604,512],[582,520],[600,548],[606,584],[590,590],[574,556],[560,528]],OB)+br([[562,508],[582,498],[602,500]],1.5,INK)+br([[566,522],[584,552],[596,586]],1.5,INK)+po(cr([[474,492],[516,497],[562,490],[566,512],[564,538],[518,545],[472,539],[471,514]],true,6),OB)+br([[472,515],[518,521],[565,513]],4.5,'#c9a55f',1,1)+[486,502,534,550].map((x,i)=>po([[x,501+i%2],[x+4,506],[x,511],[x-4,506]],LN)+po([[x+6,527],[x+10,531],[x+6,535],[x+2,531]],LN)).join('');
 // cord that holds the sleeves
 tot+=up(LE*.5,keep());
 // short hair, cut straight above the shoulder; it swings a little late
 s+=sh([[508,386],[534,386],[531,398],[518,406],[508,400]],'#d0b391')+`<g transform="translate(513 369) rotate(${f(-4-LE*.2)}) scale(.8)">`+face(hl*.8,hl*.45)+`<g transform="translate(33 -22) scale(1.1)">`+ear(0,0,.62,40,GO)+ear(3,9,.52,66,GO)+'</g></g>';
 tot+=up(LE,keep());
 // hammer: one stiff piece, turned as a whole
 const tool=`<g transform="translate(${f(HX)} ${f(HY)}) rotate(${AN}) scale(${long} 1)">`+hammer()+'</g>';
 const fist=(p,a)=>`<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${a})">`+sh([[-9,-10],[2,-13],[12,-4],[10,8],[-1,12],[-11,3]],SK)+[0,1,2].map(q=>br([[-6+q*4.5,-8-q*.6],[-3+q*4.5,0],[-4+q*4.5,8-q]],1.1)).join('')+'</g>';
 const sf=sleeve(SF,EF,sl,RB,LN,near?90:98),arm1=br([EF,[(EF[0]+HF[0])/2,(EF[1]+HF[1])/2],HF],13,SK,1,.8)+sf.body+sf.lines+ear((SF[0]+EF[0])/2+2,(SF[1]+EF[1])/2+26,.44,-12,'#2f5a7e');
 s+=near?arm1+arm2+tool+fist(HF,AN+24)+fist(HB2,AN+24):tool+fist(HB2,AN+24)+arm1+fist(HF,AN+24);
  // the sword on its stand, with the light of the moon on it
 const rest=()=>`<g transform="${TA}"><radialGradient id="sg"><stop offset="0" stop-color="#9dbfc0" stop-opacity=".62"/><stop offset=".5" stop-color="#7fa6ac" stop-opacity=".24"/><stop offset="1" stop-color="#7fa6ac" stop-opacity="0"/></radialGradient><ellipse cx="394" cy="400" rx="84" ry="176" style="mix-blend-mode:screen" fill="url(#sg)"/>`+`<g opacity=".4" transform="translate(428 562) rotate(-87) scale(1.2)">`+br([[-30,0],[60,-4],[140,-13],[250,-46]],15,'#0f2740',1,.3)+'</g>'
  +po([[366,604],[374,596],[426,596],[434,604],[434,614],[366,614]],INK)+po([[368,605],[375,598],[425,598],[432,605]],'#8a5f3c')+po([[368,605],[432,605],[432,612],[368,612]],'#5f3f2b')+po([[394,598],[395,508],[405,508],[406,598]],INK)+po([[396.5,598],[397,510],[403,510],[403.5,598]],'#7a5136')
  +`<g transform="translate(400 562) rotate(-87) scale(1.2)">${sword()}</g><g transform="translate(1 -12)">`+br([[388,522],[389,529],[400,532],[411,529],[412,522]],6.4,INK,1,1)+br([[388,523],[389,528.5],[400,531],[411,528.5],[412,523]],3.6,'#8a5f3c',1,1)+'</g>'
  +T(396,392,1.7,sh([[0,-17],[2.5,-2.5],[15,0],[2.5,2.5],[0,17],[-2.5,2.5],[-15,0],[-2.5,-2.5]],'#fff6d8'))+'</g>';
 // without the hot steel less light falls on the two of them, and the blade is the brightest thing in the room
 const dim=q=>A.done?`<filter id="dm" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix values=".86 0 0 0 0 0 .855 0 0 0 0 0 .875 0 0 0 0 0 1 0"/></filter><g filter="url(#dm)">${q}</g>`:q;
 return {back:A.done?back+rest():back,steel:A.done?'':steel,man:dim(man)+(A.done?`<ellipse cx="296" cy="628" rx="104" ry="92" style="mix-blend-mode:screen" fill="url(#hg)" opacity=".26"/>`:''),fire,fox:dim(tot+s+'</g>'),sparks:front}}
/** The posts, the blind and the sill. The boards below are the garden's own. */
function frame(){let s='';const WD='#4a3b39',WL2='#5f4c46';
 s+=po([[0,750],[727,748],[727,757],[0,759]],WL2)+br([[-5,749],[360,750],[735,747]],3,INK,1,1);
 s+=po([[0,0],[18,0],[19,760],[0,760]],WD)+po([[709,0],[727,0],[727,760],[708,760]],WD)+br([[18,-5],[18.5,400],[19,760]],2.8,INK,1,1)+br([[709,-5],[708.5,400],[708,760]],2.8,INK,1,1)+br([[6,60],[7,400],[6,740]],1.4,'#5c4a44',1,1)+br([[719,60],[718,400],[719,740]],1.4,'#5c4a44',1,1);
 s+=`<rect width="727" height="42" fill="#77705a"/>`;for(let y=5;y<42;y+=5.2)s+=br([[-5,y],[240,y+.8],[500,y-.6],[735,y+.4]],1.3,'#4d4a40',1,1);s+=po([[0,40],[727,39],[727,46],[0,47]],'#38342f')+br([[-5,47],[360,48],[735,46]],2.4,INK,1,1);
 for(const x of [70,251,430,603])s+=br([[x,-4],[x+.6,24],[x,42]],3.4,'#2f5a7e',1,1)+sh([[x-3,39],[x+3,39],[x+5.5,56],[x,57.5],[x-5.5,56]],'#2f5a7e')+br([[x-4,43],[x+4,43]],1.2,INK,1,1);
 return s}
// ---- one blow, just under 6 seconds: she rests with the hammer on the floor, lifts it, a small tap shows the place, the swing, the sparks, and down it goes again.
// `off` is his small hammer drawn back while the large one passes; it takes its own bit of flame along, so `fi` is 2 whenever `off` is set
const at=(pose,ms,o={})=>({pose,ms,...o});
const FRAMES=[0,1,2,0,1,2].map(fi=>at('R',500,{fi})).concat(at('L1',150),at('L2',130,{fi:1}),at('L3',120,{fi:1}),at('A',160,{fi:2}),
 at('A',70,{tap:.55,fi:1}),at('A',90,{tap:1,ts:0,fi:1}),at('A',90,{tap:.7,ts:1,fi:2}),at('A',90,{tap:.2,ts:2,fi:2}),at('A',150,{ts:3}),
 at('B',190,{fi:1}),at('C',60,{fi:1}),at('D',60,{fi:2,off:1}),at('E',90,{sp:0,hit:1,fi:2}),at('E',90,{sp:1,hit:1,fi:2}),at('F',90,{sp:2,hit:1,fi:1}),at('F',90,{sp:3,hit:1,fi:1}),at('F2',90,{sp:4,fi:2,off:1}),
 at('M1',110,{sp:5,fi:2,off:1}),at('M2',110,{sp:6}),at('M3',110,{sp:7,fi:1}),at('R2',130,{sp:8}),at('R',450,{sp:9,fi:1}));
/** How many pictures of the steel there are, from the bar to the blade. */
const STEEL=26;
// what a frame shows of each moving part. The first cell of every strip is empty: there the still picture is right
const glow=A=>[1,1,.8,.8][A.sp]??.62,PART={
 fire:A=>[A.fi??0,A.hit??0],
 fox:A=>[A.pose,glow(A)],
 smith:A=>[A.tap??0,A.hit||A.off?1:0,glow(A)],
 over:A=>[A.pose,A.tap??0,A.hit||A.off?1:0,glow(A)],
 sparks:A=>[A.ts??-1,A.sp??-1]};
const REST=FRAMES[0],cells={},plan={};
for(const [n,key] of Object.entries(PART)){const seen=[JSON.stringify(key(REST))];cells[n]=[REST];plan[n]=FRAMES.map(A=>{const k=JSON.stringify(key(A));let i=seen.indexOf(k);if(i<0){i=seen.push(k)-1;cells[n].push(A)}return i})}
/** What there is to see when the session is over. */
const DONE={pose:'R',done:1,fi:2};
/** The brushes, for the other scene drawn in this way: festival.cjs. */
const brush={face,calm,SKIN,W,H,f,R,rr,seed:v=>{sd=v;for(let i=0;i<5;i++)R()},INK,cr,P,sh,po,br,T,E,foxear,tail,TAILS};
module.exports={brush,forge,DONE,frame,FRAMES,STEEL,cells,plan};
if(require.main===module)(async()=>{const fs=require('fs'),{chromium}=require('playwright');fs.mkdirSync('work/forge',{recursive:true});
 const Q=[],page=(n,s,clear)=>Q.push([n,s,clear]),all=(A,share)=>{const q=forge(A,share);return q.back+q.steel+q.man+q.fire+q.fox+q.sparks};
 page('frame',frame(),true);{const q=forge(REST);page('still',q.back+q.man+q.fox);const z=forge(DONE);page('done',z.back+z.man+z.fox)}
 // every part moves alone, in front of all that rests; only his arm brings its own flame, because it passes before the fire
 cells.fire.forEach((A,i)=>{const q=forge({fi:A.fi,jump:A.hit??0}),r=forge(REST);if(i)page('fire'+i,q.back+r.man+r.fox)});
 cells.fox.forEach((A,i)=>{const q=forge({pose:A.pose,sp:A.sp,jump:0}),r=forge({sp:A.sp});if(i)page('fox'+i,q.back+forge(REST).man+q.fox)});
 cells.smith.forEach((A,i)=>{const q=forge({tap:A.tap,hit:A.hit,off:A.off,sp:A.sp,fi:A.fi});if(i)page('smith'+i,q.back+q.man+forge(REST).fox)});
 cells.over.forEach((A,i)=>{const q=forge(A);page('over'+i,q.man+q.fox,true)});
 // the tongues of fire open behind her, so what she hides of them is cut away
 cells.sparks.forEach((A,i)=>{const q=forge(A);if(i){page('sparks'+i,q.sparks,true);if(q.fire){page('burst'+i,q.fire,true);page('mask'+i,q.fox,true)}}});
 for(let i=0;i<STEEL;i++)page('steel'+i,forge({},i/(STEEL-1)).steel,true);
 FRAMES.forEach((A,i)=>page('all'+i,all(A,.44)));
 fs.writeFileSync('work/forge/plan.json',JSON.stringify({plan,burst:cells.sparks.flatMap((A,i)=>i&&forge(A).fire?[i]:[]),ms:FRAMES.map(A=>A.ms),steel:STEEL,cells:Object.fromEntries(Object.entries(cells).map(([n,c])=>[n,c.length]))}));
 const b=await chromium.launch();await Promise.all([1,2,3,4].map(async()=>{const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});while(Q.length){const [n,s,clear]=Q.shift();await p.setContent(`<body style="margin:0;background:${clear?'transparent':'#fff'}"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${s}</svg>`);await p.screenshot({path:`work/forge/${n}.png`,omitBackground:!!clear})}}));await b.close()})();
