(()=>{'use strict';
const overlap=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>1e-7;
function along(w,x,y){return (x-w.a.x)*w.ux+(y-w.a.y)*w.uy;}
function edges(u,units,ws,blocks,skip){const w=ws[u.wall],zone=[u.inset,u.inset+Math.max(u.d,u.t==='cornerL'?u.w:0)],z=[u.stack?0:u.b,u.stack?.total??u.b+u.h],out=[];
 for(const [j,v] of units.entries()){if(skip===j||!ws[v.wall])continue;
  for(const q of blocks(v,ws[v.wall])){const px=[q.x0,q.x1],py=[q.y0,q.y1],xs=[],ys=[];for(const x of px)for(const y of py){xs.push(along(w,x,y));ys.push((x-w.a.x)*w.nx+(y-w.a.y)*w.ny);}
   if(!overlap(...zone,Math.min(...ys),Math.max(...ys))||!overlap(...z,q.z0,q.z1))continue;const l=Math.max(0,Math.min(...xs)),r=Math.min(w.len,Math.max(...xs));if(r>l)out.push([l,r]);}}
 return out;
}
const uniq=x=>[...new Set(x)].filter(Number.isFinite);
function placement(u,{ws,g,units,blocks,skip=-1,error,near=null}){const w=ws[u.wall];if(!w)return null;const max=w.len-u.w;if(max<0)return null;
 const m=window.MihwarKitchenGeometry.mount(u,ws);if(m){const v={...u,o:m.anchor};return !error(v,g,skip)?v:null;}
 const es=edges(u,units,ws,blocks,skip),after=Math.max(0,...es.map(x=>x[1]));
 const breaks=g.p.map(p=>along(w,p.x,p.y));const candidates=uniq([0,max,...breaks,...breaks.map(x=>x-u.w),...es.flatMap(([l,r])=>near===null?[r]:[r,l-u.w])]).filter(x=>x>=0&&x<=max).sort((a,b)=>near===null?a-b:Math.abs(a-near)-Math.abs(b-near)||a-b);
 if(near===null&&after<=max){const v={...u,o:after};if(!error(v,g,skip))return v;}
 if(near!==null)candidates.unshift(Math.max(0,Math.min(max,near)));
 for(const o of candidates){const v={...u,o};if(!error(v,g,skip))return v;}return null;
}
function measure(u,units,ws,blocks,skip){const w=ws[u.wall];if(!w)return null;const e=edges(u,units,ws,blocks,skip);const prev=Math.max(0,...e.filter(x=>x[1]<=u.o+1e-7).map(x=>x[1])),next=Math.min(w.len,...e.filter(x=>x[0]>=u.o+u.w-1e-7).map(x=>x[0]));const a=u.o-prev,b=next-u.o-u.w;return {before:a,after:b,snap:Math.abs(a)<1e-7?u.o:Math.abs(b)<1e-7?u.o+u.w:null};}
function cornerAt(u,ws,wall,alongPos){const choices=['left','right'].map(cornerSide=>{const v={...u,wall,cornerSide,inset:0};const m=window.MihwarKitchenGeometry.mount(v,ws);return m?.valid?{...v,o:m.anchor}:null;}).filter(Boolean);return choices.sort((a,b)=>Math.abs((a.cornerSide==='right'?ws[wall].len:0)-alongPos)-Math.abs((b.cornerSide==='right'?ws[wall].len:0)-alongPos));}
function turnCorner(u,ws){const m=window.MihwarKitchenGeometry.mount(u,ws);if(!m?.valid)return null;const side=m.right?'left':'right',v={...u,wall:m.other,cornerSide:side,inset:m.gap};const n=window.MihwarKitchenGeometry.mount(v,ws);return n?.valid?{...v,o:n.anchor-u.inset*(n.right?1:-1)}:null;}
function flipCorner(u,ws){if(u.t!=='cornerL'||!ws[u.wall])return null;const old=window.MihwarKitchenGeometry.mount(u,ws),v={...u,cornerSide:u.cornerSide==='right'?'left':'right'};if(!u.cornerSide){const fit=cornerAt(u,ws,u.wall,u.o+u.w/2).find(x=>window.MihwarKitchenGeometry.mount({...x,o:u.o},ws)?.valid);return fit?{...fit,inset:u.inset,o:u.o}:null;}return old?.valid&&window.MihwarKitchenGeometry.mount(v,ws)?.valid?v:null;}
window.MihwarKitchenAssist=Object.freeze({along,edges,measure,placement,cornerAt,flipCorner,turnCorner});
})();
