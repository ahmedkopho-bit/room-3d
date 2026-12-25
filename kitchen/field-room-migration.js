/* Conservative preview for rebinding existing geometry to a revised Kitchen room. */
((host)=>{'use strict';
const E=.00001,round=x=>Math.round(x*1000)/1000;
const dot=(a,b)=>a.x*b.x+a.y*b.y,between=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
function axes(room){const p=room.p,sign=Math.sign(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y;},0));return p.map((a,i)=>{const b=p[(i+1)%p.length],length=Math.hypot(b.x-a.x,b.y-a.y),u={x:(b.x-a.x)/length,y:(b.y-a.y)/length};return {i,a,b,length,u,n:{x:-sign*u.y,y:sign*u.x},point:x=>({x:a.x+u.x*x,y:a.y+u.y*x})};});}
function preview({before,after,units,validate}){
 if(!before||!after||!Array.isArray(before.p)||!Array.isArray(after.p)||before.p.length<4||after.p.length<4||!Array.isArray(units)||typeof validate!=='function'||!['rect','jog'].includes(after.mode))throw Error('التوزيع المقترح يحتاج بلانًا متعامدًا صالحًا.');
 const A=axes(before),B=axes(after),rect=before.mode==='rect'&&after.mode==='rect'&&A.length===4&&B.length===4,unchanged=JSON.stringify(before.p)===JSON.stringify(after.p);
 function place(x){const a=A[x.wall];if(!a)return null;
  if(rect||unchanged){const b=B[a.i];return b?{wall:b.i,offset:x.side==='right'?round(b.length-(a.length-x.offset)):x.offset}:null;}
  const z=a.point(x.offset),matches=B.filter(b=>Math.abs(dot(b.n,between(a.a,b.a)))<E&&dot(a.u,b.u)>.999999).flatMap(b=>{const offset=round(dot(b.u,between(z,b.a)));return offset>=-E&&offset+x.width<=b.length+E?[{wall:b.i,offset:Math.max(0,offset)}]:[];});return matches.length===1?matches[0]:null;
 }
 const unitsOut=units.map((u,i)=>{const p=place({wall:u.wall,offset:u.o,width:u.w,side:u.cornerSide});return {i,original:structuredClone(u),proposed:p?{...structuredClone(u),wall:p.wall,o:p.offset}:null};});
 const siteErrors=[],features=Array.isArray(after.features)?structuredClone(after.features):[];
 for(const [i,f] of (Array.isArray(after.features)?[]:before.features||[]).entries()){
  if(f.t==='none'&&!unchanged){const a=A[f.wall],b=rect&&B[f.wall];if(!a||!b||Math.abs(a.length-b.length)>E||Math.abs(dot(b.n,between(a.a,b.a)))>E){siteErrors.push(`سجل الموقع ${i+1}: تأكيد عدم وجود الكهرباء مربوط بحدود الحيطة الأصلية.`);continue;}}
  const found=place({wall:f.wall,offset:f.offset||0,width:f.width||0});if(!found){siteErrors.push(`سجل الموقع ${i+1}: مفيش موضع واضح في الغرفة الجديدة.`);continue;}
  const v={...f,wall:found.wall,...(f.t==='none'?{}:{offset:found.offset})};features.push(v);
 }
 const candidate={...after,features};if(!siteErrors.length){try{validate(candidate);}catch(e){siteErrors.push(e.message);}}
 return {units:unitsOut,candidate,siteErrors,rect,unchanged};
}
host.MihwarKitchenRoomMigration=Object.freeze({preview});
})(globalThis);
