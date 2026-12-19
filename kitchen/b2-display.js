/* B2 review display: find the portions of projected edges behind front-facing board faces. */
(()=>{'use strict';
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],eps=1e-5;
 function plane(poly){const o=poly[0],u=sub(poly[1],o),v=sub(poly[2],o),det=cross(u,v);if(Math.abs(det)<eps)return null;return p=>{const z=sub(p,o);return o[2]+cross(z,v)/det*(poly[1][2]-o[2])+cross(u,z)/det*(poly[2][2]-o[2]);};}
 function covers(poly,p){return poly.every((q,i)=>cross(sub(poly[(i+1)%poly.length],q),sub(p,q))<=eps);}
 function occluder(subject,over){
  if(subject===over||!subject.plane||!over.plane)return null;
  const [L,R,T,B]=subject.bounds,[l,r,t,b]=over.bounds;if(L>=r||R<=l||T>=b||B<=t)return null;
  let poly=subject.g;
  function clip(test){const next=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],a=test(p),b=test(q);if(a>=0)next.push(p);if((a>=0)!==(b>=0)){const t=a/(a-b);next.push(p.map((x,j)=>x+(q[j]-x)*t));}}poly=next;}
  for(let i=0;i<over.g.length&&poly.length>=3;i++){const p=over.g[i],v=sub(over.g[(i+1)%over.g.length],p);clip(q=>-cross(v,sub(q,p)));}
  if(poly.length>=3)clip(p=>over.plane(p)-subject.plane(p)-.05);
  if(poly.length<3)return null;
  const area=poly.reduce((s,p,i)=>s+cross(p,poly[(i+1)%poly.length]),0);return Math.abs(area)>.02?poly:null;
 }
 function interval(a,b,face){
  const poly=face.points,d=sub(b,a);let lo=0,hi=1;
  const clip=(v,k)=>{if(Math.abs(k)<eps)return v>=0;if(k>0)lo=Math.max(lo,-v/k);else hi=Math.min(hi,-v/k);return hi-lo>eps;};
  // Front-facing projected polygons have clockwise order in the stored coordinates.
  for(let i=0;i<poly.length;i++){const p=poly[i],u=sub(poly[(i+1)%poly.length],p);if(!clip(-cross(u,sub(a,p))-eps,-cross(u,d)))return null;}
  const o=poly[0],u=sub(poly[1],o),v=sub(poly[2],o),det=cross(u,v);if(Math.abs(det)<eps)return null;
  const at=p=>{const z=sub(p,o);return o[2]+cross(z,v)/det*(poly[1][2]-o[2])+cross(u,z)/det*(poly[2][2]-o[2]);};
  const za=at(a)-a[2],zb=at(b)-b[2];if(!clip(za-.05,zb-za))return null;
  return [lo,hi];
 }
 function segments(a,b,faces){
  const intervals=faces.map(f=>interval(a,b,f)).filter(Boolean).sort((a,b)=>a[0]-b[0]);const joined=[];
  for(const [l,r] of intervals){const prev=joined.at(-1);if(prev&&l<prev[1]+eps)prev[1]=Math.max(prev[1],r);else joined.push([l,r]);}
  return joined;
 }
 function edges(g,points){const ids=new Map();for(const f of g.faces)for(let j=0;j<f.length;j++){const a=f[j],b=f[(j+1)%f.length],key=a<b?a+':'+b:b+':'+a;if(!ids.has(key))ids.set(key,{a,b,points:[points[a],points[b]]});}return [...ids.values()];}
 window.B2Display=Object.freeze({segments,edges,plane,covers,occluder});
})();
