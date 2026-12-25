(()=>{'use strict';
const count=t=>t==='drawer'?2:t==='drawer3'?3:0, lengths=[300,400,450,500], gap=2;
function valid(u){const n=count(u.t),q=u.drawer;if(q===undefined)return true;if(!q||!n||!['','side','under'].includes(q.runner)||!(q.length===null||lengths.includes(q.length)))return false;if(q.mode==='auto')return true;if(!['custom','source'].includes(q.mode)||!Array.isArray(q.heights)||q.heights.length!==n||q.heights.some(h=>!Number.isFinite(h)||h<=0))return false;
 if(q.mode==='source'){if(!['DM06','DM07','DM30'].includes(u.label)&&u.stock?.t!==u.t||!Array.isArray(q.offsets)||q.offsets.length!==n||q.heights.some(h=>h!==347)||q.offsets[0]!==2||q.offsets[1]!==381)return false;return q.offsets.every((v,i)=>v+q.heights[i]<=u.h+1e-7);}
 return q.heights.reduce((a,h)=>a+h,0)+(n+1)*gap<=u.h+1e-7;
}
function fronts(u,T,refHeight){const n=count(u.t),q=u.drawer;if(!n||!valid(u)||u.w<=4)return [];const mode=q?.mode||'auto';const ref=mode==='auto'&&refHeight>0&&refHeight*n+(n+1)*gap<=u.h;const equal=ref?refHeight:(u.h-T-(n+1)*gap)/n,h=mode==='auto'?Array(n).fill(equal):q.heights;let next=gap;return h.map((H,i)=>{const offset=mode==='source'?q.offsets[i]:next;next=offset+H+gap;return {w:u.w-4,h:H,z:offset,source:mode==='source'||ref,mode};}).filter(f=>f.h>0);}
// Nominal horizontal workshop review only. Ahmed's Dec 11 voice notes set 7/13 mm per side and runner-length depth; no height, joint, hardware fit or fabrication spec follows.
const workshopClearance=Object.freeze({under:7,side:13});
function review(u,T){
 const n=count(u.t),geometry=window.MihwarKitchenGeometry;if(!n||!geometry)return null;
 const q=u.drawer,validModel=Number.isFinite(T)&&T>=6&&T<=36&&u.w>2*T&&u.d-T>=2*T&&u.h>2*T;
 if(!validModel)return {n,state:'unavailable'};
 // Profiles, openings and repositioned carcass/front parts can invalidate the horizontal rectangle.
 const edited=[u.outline,u.opening,u.partShift].some(m=>m&&Object.keys(m).some(k=>/^(?:Side_[LR]|Base|BackPanel_8mm|Rail_(?:Front|Rear)|DrawerFront_\d+)$/.test(k)));
 if(edited)return {n,state:'custom-cavity'};
 const panel=geometry.casePanel(u,T),rear=panel?.inside??0,depth=u.d-T-rear,inner=u.w-2*T;
 const clearance=q?.runner&&Object.hasOwn(workshopClearance,q.runner)?workshopClearance[q.runner]:null;
 const outer=clearance===null?null:inner-2*clearance, length=lengths.includes(q?.length)?q.length:null;
 return {n,state:outer!==null&&outer<=0||length!==null&&length>depth+1e-7?'mismatch':clearance===null||length===null?'incomplete':'horizontal-only',rear,depth,inner,clearance,outer,length};
}
window.drawerGeometry={count,lengths,valid,fronts,review};
})();
