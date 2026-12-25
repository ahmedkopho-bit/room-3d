(()=>{'use strict';
const length=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
function walls(g){
 const p=g.p,sign=Math.sign(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y;},0));
 return p.map((a,i)=>{const b=p[(i+1)%p.length],len=length(a,b),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;return {a,b,len,ux,uy,nx:-uy*sign,ny:ux*sign};});
}
const signed=(u,x,w=0)=>u.cornerSide==='right'?u.w-x-w:x;
function footprint(u){
 if(u.t==='cornerL'&&u.w>u.d)return [[0,0,u.w,u.d],[signed(u,0,u.d),u.d,u.d,u.w-u.d]];
 if(u.t==='sectional')return [[0,0,u.w,u.d*.56],[0,u.d*.56,u.w*.39,u.d*.44]];
 return [[0,0,u.w,u.d]];
}
function mount(u,ws){
 const w=ws[u.wall];if(!w||!u.cornerSide)return null;
 const right=u.cornerSide==='right',other=(u.wall+(right?1:ws.length-1))%ws.length,v=ws[other];
 const inward=(right?1:-1)*(v.ux*w.nx+v.uy*w.ny);
 const gap=Math.max(0,right?w.len-u.o-u.w:u.o);
 return {gap,other,right,anchor:right?w.len-u.w:0,valid:inward>.99&&u.w<=v.len};
}
function defaultBack(u){return u.legacyLayout===false?(['single','double','drawer','drawer3','cooktop','wall','top','cornerL','fridge'].includes(u.t)&&u.label!=='DM29'):((['single','double','drawer','drawer3','cooktop','wall'].includes(u.t)&&u.label!=='DM29')||u.t==='cornerL');}
const back=u=>typeof u.back==='boolean'?u.back:defaultBack(u);
const casePanel=(u,T)=>back(u)&&u.d-T>24&&u.w>2*T&&u.h>2*T?{start:13,depth:8,inside:21}:null;
function panel(name,kind,x,y,z,w,d,h,thick){const all=[w,d,h];return {name,kind,x,y,z,w,d,h,cut:all.filter((_,i)=>i!==thick).sort((a,b)=>b-a),t:all[thick]};}
// Envelope includes the front thickness. Draft geometry only, no hinge/groove/ventilation spec.
function corner(u,t){
 const {w,d,h}=u,reach=w-d,body=d-t,rail=Math.min(70,reach-t-4,body-t),parts=[];
 if(!(reach>2*t+8&&body>2*t+8&&h>2*t+8&&rail>0))return null;
 const a=(name,kind,x,y,z,W,D,H,axis)=>parts.push(panel(name,kind,signed(u,x,W),y,z,W,D,H,axis));
 a('قاعدة رئيسية','body',0,0,0,w,body,t,2);
 a('تكملة القاعدة','body',0,body,0,body,w-body,t,2);
 a('جنب نهاية الحيطة الأولى','body',w-t,0,t,t,body,h-t,0);
 a('جنب نهاية الرجل','body',0,w-t,t,body,t,h-t,1);
 a('قائم داخلي عند الركن','body',body-t,body-t,t,t,t,h-2*t,0);
 a('مراية خلفية الأولى','rail',0,0,h-t,w-t,rail,t,2);
 a('مراية خلفية الرجل','rail',0,rail,h-t,rail,w-rail-t,t,2);
 a('مراية أمامية الأولى','rail',body,body-rail,h-t,w-body-t,rail,t,2);
 a('مراية أمامية الرجل','rail',body-rail,body,h-t,rail,w-body-t,t,2);
 const rear=back(u)?21:0;
 a('رف رئيسي','shelf',rear,rear,Math.round(h*.49),w-t-rear,body-rear-3,t,2);
 a('تكملة الرف','shelf',rear,body-3,Math.round(h*.49),body-rear-3,w-body+3-t,t,2);
 if(back(u)){
  a('ظهر ٨ مم الأولى','back',13,13,t,w-13-t,8,h-2*t,1);
  a('ظهر ٨ مم الرجل','back',13,21,t,8,w-21-t,h-2*t,0);
 }
 const gap=2;
 a('ضلفة الواجهة الأولى','front',d+gap,body,gap,reach-2*gap,t,h-2*gap,1);
 a('ضلفة وجه الرجل','front',body,body+gap,gap,t,w-body-2*gap,h-2*gap,0);
 const plinth=Math.min(100,u.b);
 if(plinth>0){
  a('نعلة الواجهة الأولى','plinth',body,d-2*t-25,-plinth,w-body,t,plinth,1);
  a('نعلة وجه الرجل','plinth',d-2*t-25,body,-plinth,t,w-body,plinth,0);
 }
 return parts;
}
function fridge(u,t){
 const {w,d,h}=u,legs=Math.min(80,h*.08),z=Math.round(h*.77),inner=w-2*t,depth=d-t,parts=[];
 if(!(inner>50&&depth>50&&h-z>2*t+20))return null;
 const a=(...v)=>parts.push(panel(...v));
 a('جنب الثلاجة الأيسر','body',0,0,0,t,depth,h,0);a('جنب الثلاجة الأيمن','body',w-t,0,0,t,depth,h,0);
 a('قاعدة الخزانة العلوية','body',t,0,z,inner,depth,t,2);a('سقف الخزانة العلوية','body',t,0,h-t,inner,depth,t,2);
 a('رف الخزانة العلوية','shelf',t,back(u)?21:0,(z+h)/2,inner,depth-(back(u)?31:10),t,2);
 if(back(u))a('ظهر ٨ مم فوق الثلاجة فقط','back',t,13,z+t,inner,8,h-z-2*t,1);
 for(let i=0;i<2;i++)a('ضلفة خزانة الثلاجة '+(i+1),'front',2+i*(w/2),depth,z+2,w/2-3,t,h-z-4,1);
 const low=z*.33;
 a('واجهة جهاز · مجمّد','fixture',t+3,depth-10,legs,inner-6,10,low-legs-3,1);
 a('واجهة جهاز · ثلاجة','fixture',t+3,depth-10,low,inner-6,10,z-low-4,1);
 a('مقبض جهاز سفلي','hardware',t+17,depth,low-125,13,22,95,1);
 a('مقبض جهاز علوي','hardware',t+17,depth,low+42,13,22,155,1);
 return parts;
}
// Existing base-stack data only. Legacy 20 mm means visual default, not a workshop specification.
const topTypes=new Set(['single','double','drawer','drawer3','sink','cooktop']);
function worktopPreview(u,board,ceiling){
 if(!topTypes.has(u.t)||u.label||!(Number.isFinite(ceiling)&&board>=6&&board<=36&&u.w>2*board&&u.d-board>=2*board&&u.h>2*board))return null;
 const entered=u.stack!=null,thick=entered?u.stack.top:20,Y=u.b+u.h;
 if(!Number.isFinite(thick)||thick<0)return null;
 const result={entered,thick,bodyTop:Y,surfaceTop:Y+thick,state:'surface',fitting:'none'};
 if(thick<.01)return {...result,state:'off'};
 if(result.surfaceTop>ceiling+1e-7)return {...result,state:'above-room'};
 // Limits below are ONLY the bounds of the existing symbolic shapes.
 if(u.t==='sink'){
  if(u.w<250||u.d<210)return {...result,fitting:'not-modeled-at-size'};
  if(result.surfaceTop+2>ceiling+1e-7)return {...result,fitting:'outside-preview-room'};
  return {...result,fitting:'approximate-sink',hole:[u.w*.16,u.d*.19,u.w*.68,u.d*.62]};
 }
 if(u.t==='cooktop')return {...result,fitting:result.surfaceTop+8>ceiling+1e-7?'outside-preview-room':'approximate-cooktop'};
 return result;
}
const draft=u=>u.t==='cornerL'||u.t==='fridge';
const counted=p=>p.unit>=0&&!p.stockEnvelope&&!p.name.includes('_Manual_')&&!['fixture','proxy','hardware'].includes(p.kind);
const dim=p=>p.cut||(p.profile||p.routeRef||p.shifted?null:p.kind==='back'?[p.H,p.W,p.D]:p.editSize?.length===3?[...p.editSize.slice(0,2)].sort((a,b)=>b-a).concat(p.editSize[2]):null);
const caption=p=>p.caption||({BackPanel_8mm:'ظهر',Side_L:'جنب',Side_R:'جنب',Base:'قاعدة',Top:'سقف',Shelf:'رف',Plinth:'نعلة',Rail_Rear:'مراية أمامية/خلفية',Rail_Front:'مراية أمامية/خلفية'}[p.partKey]??(/^DrawerFront_/.test(p.partKey)?'واجهة درج':/^DoorFront_/.test(p.partKey)?'واجهة ضلفة':p.partKey||p.name));
window.MihwarKitchenGeometry=Object.freeze({walls,footprint,mount,corner,fridge,back,casePanel,draft,worktopPreview,counted,dim,caption});
})();
