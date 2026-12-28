const K='../';
const {brush}=require(K+'forge.cjs'),w=require(K+'window.cjs').kit,fe=require(K+'festival.cjs');
const {R,rr,sh,po,br,E,T,W,INK}=brush;
const rad=d=>d*Math.PI/180;
const leaf=(x,y,z,a,k)=>{const L=[[-130,.55],[-86,.86],[-42,1],[0,1.16],[42,1],[86,.86],[130,.55]],q=[];L.forEach(([d,l],i)=>{const t=rad(a+d);q.push([x+Math.sin(t)*z*l,y-Math.cos(t)*z*l]);if(i<6){const u=rad(a+(d+L[i+1][0])/2);q.push([x+Math.sin(u)*z*.5,y-Math.cos(u)*z*.5])}});q.push([x-Math.sin(rad(a))*z*.2,y+Math.cos(rad(a))*z*.2]);return po(q,k)};
const hex=k=>[1,3,5].map(i=>parseInt(k.slice(i,i+2),16)),blend=(a,b,t)=>{const p=hex(a),q=hex(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*w.cl(t)).toString(16).padStart(2,'0')).join('')};
/** a plume of pampas grass: stem, then thin strands that all nod to one side */
const plume=(x,y,h,lean,z,k,k2,st)=>{const tx=x+lean,ty=y-h,d=Math.sign(lean)||1;let s=br([[x,y],[x+lean*.25,y-h*.55],[tx,ty]],2.2*z,st,1,.6);
 [[0,-34,16],[3,-30,24],[1,-22,30],[-2,-13,32],[-5,-3,30],[-9,6,25]].forEach(([b,u,o],i)=>{const by=ty+(5-i)*-2*z+8*z+i*4*z;s+=br([[tx-d*(i*.5)*z,by],[tx+d*o*.35*z,ty+u*z],[tx+d*o*.8*z,ty+(u+4)*z],[tx+d*o*1.12*z,ty+(u+18)*z]],5.6*z,i%2?k2:k,.5,.12)});return s};
module.exports={...brush,...w,...fe,leaf,blend,plume,rad};
