(()=>{'use strict';
const geom=window.MihwarKitchenGeometry,appliance=window.MihwarKitchenAppliances;
const $=id=>document.getElementById(id),c=$('k3Canvas'),ctx=c.getContext('2d');
const pal={hardware:'#474849',cornerLRef:'#708eac',cornerRRef:'#af826d',worktop:'#d8c8aa',fixture:'#59696b',back:'#88a8ba',body:'#baa083',shelf:'#c9b093',front:'#668c7c',rail:'#b4977b',plinth:'#55463b',proxy:'#a38bab'};
const mix=(s,k)=>'#'+s.slice(1).match(/../g).map(h=>Math.round(parseInt(h,16)*k).toString(16).padStart(2,'0')).join('');
// Extend or shorten only the door-side straight run, keeping the blind side and all Y/X sections.
const cornerZ=(side,z,delta)=>z+(side==='L'?(z>-350?delta:0):(z<-905?-delta:0));
const faceAxes=name=>/^(Side_[LR]|Bridge_Side_[LR])$/.test(name)?[1,2,0]:/^(DrawerFront_\d+|DoorFront_\d+|Plinth)$/.test(name)?[0,2,1]:/^(Base|Top|Shelf|Bridge_Base|Bridge_Top|(Bridge_Shelf|Support)_\d+|Rail_(Rear|Front))$/.test(name)?[0,1,2]:null;
const {makeProfile,piercedProfile,write:stepSolids}=window.kitchenStep;window.kitchenStep.cornerZ=cornerZ;
function scene(units,ws,T,refHeight){const parts=[];for(const [i,u] of units.entries()){
 const side=u.t==='dmLeft'?'L':u.t==='dmRight'?'R':null;
 if(side){const a=side==='L'?[7,2702,100]:[0,66,100],dx=(u.inset-a[0])*(side==='L'?1:-1),dy=u.b-a[2],dz=(u.o-a[1])*(side==='L'?1:-1),delta=u.w-1050;window.dammamCorners[side].meshes.forEach((mesh,j)=>{const [x,y,z0,X,Y,Z0]=mesh.b,z=cornerZ(side,z0,delta),Z=cornerZ(side,Z0,delta);parts.push({name:'DM_Blind_'+side+'_'+String(j+1).padStart(2,'0'),kind:'corner'+side+'Ref',unit:i,label:u.label,side,mesh,delta,move:[dx,dy,dz],W:Z-z,D:X-x,H:Y-y,x0:x+dx,y0:y+dy,z0:z+dz,dx:X-x,dy:Y-y,dz:Z-z});});continue;}
 const base=['single','double','drawer','drawer3','sink','cooktop'].includes(u.t),upper=u.t==='wall',top=u.t==='top',closed=base||upper||top,w=ws[u.wall],idf='K'+String(i+1).padStart(2,'0')+'_'+(u.label||u.ref||u.t),d=u.d-T;
 const world=(x,y,z)=>([X,Y,Z])=>[w.a.x+w.ux*(u.o+x+X)+w.nx*(u.inset+y+Y),u.b+z+Z,-(w.a.y+w.uy*(u.o+x+X)+w.ny*(u.inset+y+Y))];
 function box(name,kind,x,y,z,W,D,H){if(Math.min(W,D,H)<0.01)return;const p=[[x,y],[x+W,y],[x+W,y+D],[x,y+D]].map(([a,b])=>[w.a.x+w.ux*(u.o+a)+w.nx*(u.inset+b),w.a.y+w.uy*(u.o+a)+w.ny*(u.inset+b)]);const x0=Math.min(...p.map(a=>a[0])),z0=-Math.max(...p.map(a=>a[1]));parts.push({name:idf+'_'+name,stockEnvelope:u.t==='customStock',unit:i,label:u.label,kind,W,D,H,x0,y0:u.b+z,z0,dx:Math.max(...p.map(a=>a[0]))-x0,dy:H,dz:-Math.min(...p.map(a=>a[1]))-z0,local:[x,y,z],boxSize:[W,D,H],partKey:name});const order=faceAxes(name),part=parts.at(-1),dim=[W,D,H];if(order&&u.t!=='customStock'){part.editSize=order.map(k=>dim[k]);const norm=u.outline&&Object.hasOwn(u.outline,name)?u.outline[name]:null,poly=norm?.map(([a,b])=>[a*part.editSize[0],b*part.editSize[1]]);const [U,V,t]=part.editSize,S=window.kitchenShapes,outer=poly?.length&&S.outline(poly,U,V)||S.rect(U,V),q=u.opening?.[name],hole=q&&S.opening(q,norm||S.rect(1,1));if(order[0]===0&&order[1]===1&&order[2]===2&&(hole||poly?.length))part.assemblyProfile={...(norm?.length?{poly:norm}:{}),...(hole?{hole}:{})};if(hole)part.profile=piercedProfile(outer,hole.map((n,i)=>n*(i%2?V:U)),t,order,world(x,y,z));else if(poly?.length)part.profile=makeProfile(outer,t,order,world(x,y,z));const v=u.partShift?.[name];if(v){const [a,b,c]=v,move=[w.ux*a+w.nx*b,c,-(w.uy*a+w.ny*b)];part.x0+=move[0];part.y0+=move[1];part.z0+=move[2];if(part.profile)part.profile.verts=part.profile.verts.map(p=>p.map((q,j)=>q+move[j]));part.local=part.local.map((v,j)=>v+[a,b,c][j]);part.shifted=true;}}}
 if(appliance.is(u)){box('ApplianceEnvelope','fixture',0,0,0,u.w,u.d,u.h);Object.assign(parts.at(-1),{applianceEnvelope:true,caption:appliance.labels[u.t]});continue;}
 if(geom.draft(u)&&!u.label){
  const draft=u.t==='cornerL'?geom.corner(u,T):geom.fridge(u,T);
  if(draft){for(const [j,p] of draft.entries()){
   box('Draft_'+String(j+1).padStart(2,'0'),p.kind,p.x,p.y,p.z,p.w,p.d,p.h);
   Object.assign(parts.at(-1),{draft:true,caption:p.name,cut:[...p.cut,p.t]});
  }if(u.t==='cornerL'&&u.b>0&&u.b<=120){const pts=new Set();for(const [x,y,W,D] of geom.footprint(u)){if(Math.min(W,D)<170)continue;for(const [a,b] of [[x+55,y+55],[x+W-100,y+55],[x+55,y+D-100],[x+W-100,y+D-100]]){const k=a+':'+b;if(!pts.has(k)){pts.add(k);box('Preview_support_'+pts.size,'fixture',a,b,-u.b,45,45,u.b);}}}}
  if(u.t==='cornerL'&&u.b+u.h+20<=room?.h){for(const [j,[x,y,W,D]] of geom.footprint(u).entries())box('Worktop_'+(j+1),'fixture',x,y,u.h,W,D,20);}}else for(const [x,y,W,D] of geom.footprint(u))box('Proxy_'+x+'_'+y,'proxy',x,y,0,W,D,u.h);
  continue;
 }
 if(u.t==='customStock'){const staged=u.stock?.parts?.flatMap((p,j)=>p.coords.flatMap((a,t)=>[{p,j,a,t}]))||[];
  if(!staged.length){box('Envelope','proxy',0,0,0,u.w,u.d,u.h);continue;}
  for(const {p,j,a,t} of staged){const [W,D,H]=window.kitchenStock.dims(p);box('Manual_'+String(j+1).padStart(2,'0')+'_'+String(t+1).padStart(2,'0'),p.include?'body':'proxy',...a,W,D,H);const last=parts.at(-1);last.stockEnvelope=!p.include;last.ghost=!p.include;if(p.poly?.length){const order={front:[0,2,1],frontTurn:[2,0,1],side:[1,2,0],sideTurn:[2,1,0],floor:[0,1,2],floorTurn:[1,0,2]}[p.orient];last.profile=makeProfile(p.poly,p.t,order,world(...a));}}
  continue;
 }
 // Project-specific housings: retain a visible niche, not a generic solid or an appliance.
 if(u.label==='DM09'&&u.t==='oven'&&u.w>2*T&&u.d>T+125&&u.h>1540+2*T){
  box('Base','body',0,0,0,u.w,d,T);box('Side_L','body',0,0,T,T,d,u.h-T);box('Side_R','body',u.w-T,0,T,T,d,u.h-T);
  box('Top','body',T,0,u.h-T,u.w-2*T,d,T);
  // Source shelf lower surfaces, measured above body bottom; shallow shelf backs remain illustrative.
  for(const [j,z] of [433,1110,1507].entries())box('Support_'+(j+1),'shelf',T,80,z,u.w-2*T,d-80,T);
  continue;
 }
 if(u.label==='DM10'&&u.t==='fridge'&&u.w>2*T&&u.d>=580&&u.h>1830+2*T){
  // 580 mm deep overhead body located from the source rear plane; no refrigerator solid.
  const y=0,D=580,z=1830,H=u.h-z;
  box('Bridge_Side_L','body',0,y,z,T,D,H);box('Bridge_Side_R','body',u.w-T,y,z,T,D,H);
  box('Bridge_Base','body',T,y,z,u.w-2*T,D,T);box('Bridge_Top','body',T,y,u.h-T,u.w-2*T,D,T);
  for(const [j,h] of [2107.3,2384.7].entries())if(h+T<u.h-T)box('Bridge_Shelf_'+(j+1),'shelf',T,y+20,h,u.w-2*T,D-20,T);
  continue;
 }
 if(!closed||u.w<=2*T||d<2*T||u.h<=2*T){if(u.t==='cornerL'&&u.w>u.d){box('Proxy_A','proxy',0,0,0,u.w,u.d,u.h);box('Proxy_B','proxy',0,u.d,0,u.d,u.w-u.d,u.h);}else box('Proxy','proxy',0,0,0,u.w,u.d,u.h);continue;}
 const full=base||top,begin=full?T:0;
 box('Side_L','body',0,0,begin,T,d,u.h-begin);box('Side_R','body',u.w-T,0,begin,T,d,u.h-begin);
 box('Base','body',full?0:T,0,0,full?u.w:u.w-2*T,d,T);
 if(base){const rail=Math.min(70,(d-1)/2);box('Rail_Rear','rail',T,0,u.h-T,u.w-2*T,rail,T);box('Rail_Front','rail',T,d-rail,u.h-T,u.w-2*T,rail,T);}else box('Top','body',T,0,u.h-T,u.w-2*T,d,T);
 const plinth=u.stack?.plinth??(base&&!u.label&&!u.ref&&typeof u.back==='boolean'&&u.b>=100?100:0);
 if(plinth>0)box('Plinth','plinth',0,Math.max(0,d-T-25),-plinth,u.w,T,plinth);
 // Nominal workshop panel only. Seat the preview inside the clear cavity, without cutting unapproved grooves.
 const panel=geom.casePanel(u,T),rear=panel?.inside??0;
 if(panel)box('BackPanel_8mm','back',T,panel.start,T,u.w-2*T,panel.depth,u.h-2*T);
 if(['single','double','wall'].includes(u.t))box('Shelf','shelf',T,rear,(u.h-T)/2,u.w-2*T,d-8-rear,T);
 // Generic worktops and fittings are visual only. The same saved-stack decision drives the review message.
 const surface=geom.worktopPreview(u,T,room?.h);
 if(surface?.state==='surface'){
  const Y=u.h,thick=surface.thick,piece=(n,x,z,W,D)=>box(n,'fixture',x,z,Y,W,D,thick);
  if(surface.fitting==='approximate-sink'){
   const [x,z,W,D]=surface.hole;
   piece('Worktop_1',0,0,x,u.d);piece('Worktop_2',x+W,0,u.w-x-W,u.d);piece('Worktop_3',x,0,W,z);piece('Worktop_4',x,z+D,W,u.d-z-D);
   box('SinkBasin','fixture',x,z,Y-38,W,D,9);box('SinkLip','fixture',x-5,z-5,Y+thick-1,W+10,8,3);
  }else{
   piece('Worktop',0,0,u.w,u.d);
   if(surface.fitting==='approximate-cooktop'){
    box('Cooktop','fixture',u.w*.12,u.d*.13,Y+thick,u.w*.76,u.d*.74,5);
    for(const [j,x,z] of [[1,.25,.29],[2,.58,.29],[3,.25,.55],[4,.58,.55]])box('Burner_'+j,'fixture',u.w*x,u.d*z,Y+thick+5,u.w*.16,u.d*.16,3);
   }
  }
 }

 function hardware(x,z,W,H,j){if(!u.handle||W<100||H<55)return;const d0=d+T,mid=x+W/2;const q=(suffix,x0,y0,z0,w0,d1,h)=>box('Handle_'+(j+1)+'_'+suffix,'hardware',x0,y0,z0,w0,d1,h);if(u.handle==='knob')q('Knob',mid-12,d0,z+H/2-12,24,23,24);else if(u.handle==='edge'){const L=Math.min(W-8,120);q('Edge',mid-L/2,d0,z+H-10,L,17,10);}else if(u.handle==='bar'){const L=Math.min(W-10,128),h=z+H/2-5;q('Bar',mid-L/2,d0+15,h,L,10,10);q('PostL',mid-L/2+8,d0,h,8,15,10);q('PostR',mid+L/2-16,d0,h,8,15,10);}}
 function front(name,x,z,W,H,j,total){const gola=['golaL','golaU'].includes(u.handle),routed=u.handle==='routed',gap=gola&&H>=100&&!u.outline?.[name]&&!u.opening?.[name]&&!u.partShift?.[name]?22:0;box(name,'front',x,d,z,W,T,H-gap);const face=parts.at(-1);if(!face||face.name!==idf+'_'+name||face.profile||face.shifted)return;if(gap)face.editSize=[W,H,T];
  if(routed&&T>=14&&H>=65){const bite=Math.min(9,T/2),rise=14,poly=[[0,0],[T,0],[T,H-rise-4],[T-bite,H-rise],[T-bite,H],[0,H]];face.profile=makeProfile(poly,W,[1,2,0],world(x,d,z));face.routeRef=true;return;}
  if(gola&&gap){face.routeRef=true;const D=15,B=3,railH=gap-2;const poly=u.handle==='golaL'?[[0,0],[D,0],[D,B],[B,B],[B,railH],[0,railH]]:[[0,0],[D,0],[D,B],[B,B],[B,railH-B],[D,railH-B],[D,railH],[0,railH]];box('Handle_'+(j+1)+'_'+u.handle,'hardware',x,d-3,z+H-gap+1,W,D,railH);parts.at(-1).profile=makeProfile(poly,W,[1,2,0],world(x,d-3,z+H-gap+1));return;}
  hardware(x,z,W,H,j);
 }
 const drawers=u.t==='drawer'||u.t==='drawer3',n=u.t==='drawer3'?3:u.t==='single'?1:2,g=2;
 if(drawers)window.drawerGeometry.fronts(u,T,refHeight?.(u)).forEach((f,j)=>front('DrawerFront_'+(j+1),g,f.z,f.w,f.h,j,n));else for(let j=0;j<n;j++){const W=(u.w-(n+1)*g)/n;front('DoorFront_'+(j+1),g+j*(W+g),g,W,u.h-2*g,j,n);}

 }return parts;}
// Reference surface from three original top solids (source meshes 144,145,169).
// The center slab is split into four non-overlapping strips in preview STEP so the opening remains empty.
function dammamTop(){return [['Left',0,0,605,3510],['Right',2735,0,3340,2160],['Center_Left',605,0,1300,605],['Center_Right',2050,0,2735,605],['Center_Back',1300,0,2050,80],['Center_Front',1300,480,2050,605]].map(([id,x,z,X,Z])=>({name:'DM_REF_Corian_'+id,kind:'worktop',unit:-2,W:X-x,D:Z-z,H:12,x0:x,y0:888,z0:-Z,dx:X-x,dy:12,dz:Z-z}));}
const F=[[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]];
const fixtureColor=p=>p.applianceEnvelope?'#718d9e':p.name.includes('Worktop')?'#e3d0ad':p.name.includes('Burner')?'#a5b0aa':p.name.includes('Sink')?'#9eb7b7':p.caption?.includes('جهاز')?'#80969c':'#293538';
const vertices=p=>Array.from({length:8},(_,i)=>[p.x0+(i&1?p.dx:0),p.y0+(i&2?p.dy:0),p.z0+(i&4?p.dz:0)]);
let pickedPart=null,axes=[],moveInfo=null,moveApply=null;const editMode=()=>$("k3EditMode").value;let facesOnScreen=[],pilotPick=null,pilotIndex=-1,current=[],mounted=[],siteVolumes=[],room=null,yaw=.42+Math.PI,pitch=.48,zoom=1,panX=0,panY=0,drag=null,walk=false,wx=0,wz=0,look=0,tilt=0;
let projectVector=null,quietSelection=false;
function draw(){axes=[];projectVector=null;window.MihwarKitchenFocus?.anchor(null);if($('k3Panel').open===false)return;const W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;const d=Math.min(2,devicePixelRatio||1);c.width=W*d;c.height=H*d;ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle='#f5eee5';ctx.fillRect(0,0,W,H);if(!room){facesOnScreen=[];c.dataset.handles='[]';return;}
 const cx=room.x+room.W/2,cz=-(room.y+room.L/2),cy=room.h*.38,sy=Math.sin(yaw),co=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const raw=([x,y,z])=>{x-=cx;y-=cy;z-=cz;const X=x*co-z*sy,Z=x*sy+z*co;return [X,y*cp-Z*sp,y*sp+Z*cp];};
 const bounds=[...room.p.flatMap(p=>[[p.x,0,-p.y],[p.x,room.h,-p.y]]),...current.flatMap(vertices)].map(raw), X=bounds.map(v=>v[0]),Y=bounds.map(v=>v[1]);
 const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),margin=Math.max(22,Math.min(W,H)*.095);
 const s=zoom*Math.min(Math.max(1,W-2*margin)/Math.max(1,x1-x0),Math.max(1,H-2*margin)/Math.max(1,y1-y0));
 function project(v){const [x,y,z]=raw(v);return [W/2+panX+(x-(x0+x1)/2)*s,H/2+panY-(y-(y0+y1)/2)*s,z];}
 projectVector=(origin,dir)=>{const a=project(origin),b=project(origin.map((v,i)=>v+dir[i]*100));return [(b[0]-a[0])/100,(b[1]-a[1])/100];};
 const cam=([x,y,z])=>{x-=wx;z-=wz;y-=Math.min(1550,room.h*.68);const ss=Math.sin(look),cc=Math.cos(look),cr=Math.cos(tilt),sr=Math.sin(tilt),dep=x*ss+z*cc;return [x*cc-z*ss,y*cr-dep*sr,dep*cr+y*sr];};
 const near=70,clip=q=>q.flatMap((a,i)=>{const b=q[(i+1)%q.length],ins=a[2]>=near,nxt=b[2]>=near,edge=ins!==nxt?[(near-a[2])/(b[2]-a[2])]:[];return [...(ins?[a]:[]),...edge.map(t=>a.map((v,k)=>v+(b[k]-v)*t))];});
 const points=q=>walk?clip(q.map(cam)).map(([x,y,z])=>[W/2-x*H*.66/z,H/2-y*H*.66/z,-z]):q.map(project);
 const poly=(a,fill,line)=>{if(a.length<3)return;ctx.beginPath();a.forEach((pt,i)=>i?ctx.lineTo(pt[0],pt[1]):ctx.moveTo(pt[0],pt[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=line;ctx.stroke();};
 poly(points(room.p.map(p=>[p.x,-1,-p.y])),'#ded1bf','#a38a70');
 // Draw far walls first so mounted cabinets stay clear. Near walls are shown as transparent room boundaries.
 const wallFaces=room.p.map((p,i)=>{const q=room.p[(i+1)%room.p.length],world=[[p.x,0,-p.y],[q.x,0,-q.y],[q.x,room.h,-q.y],[p.x,room.h,-p.y]],mid=[(p.x+q.x)/2,0,-(p.y+q.y)/2];return {world,far:raw(mid)[2]<raw([cx,0,cz])[2]};});
 for(const f of wallFaces)if(f.far||walk)poly(points(f.world),'#e9ded0','#a78d74');
 if(!walk){ctx.save();ctx.setLineDash([4,4]);ctx.lineWidth=1;for(const f of wallFaces)if(!f.far)poly(points(f.world),'#f0e9dd36','#9b887587');ctx.restore();}
 for(const shadow of mounted)if(wallFaces[shadow.wall]?.far||walk)poly(points(shadow.points),'#a18e7754','#a18e7720');
 for(const b of siteVolumes){const v=[[b.x0,b.y0,b.z0],[b.x0+b.dx,b.y0,b.z0],[b.x0+b.dx,b.y0,b.z0+b.dz],[b.x0,b.y0,b.z0+b.dz],[b.x0,b.y0+b.dy,b.z0],[b.x0+b.dx,b.y0+b.dy,b.z0],[b.x0+b.dx,b.y0+b.dy,b.z0+b.dz],[b.x0,b.y0+b.dy,b.z0+b.dz]];for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])poly(points(f.map(i=>v[i])),b.fill+'50',b.fill);}
 const faces=[];for(const p of current){if(p.profile){for(const f of p.profile.mesh){const q=points(f.map(j=>p.profile.verts[j]));const area=q.reduce((sum,a,k)=>{const b=q[(k+1)%q.length];return sum+a[0]*b[1]-a[1]*b[0]},0);if(q.length>=3&&area<-.01)faces.push({q,unit:p.unit,label:p.label,name:p.name,ghost:p.ghost,mesh:f.length===3,z:q.reduce((n,t)=>n+t[2],0)/q.length,col:p.kind==='fixture'?fixtureColor(p):pal[p.kind]});}continue;}if(p.mesh){const {v,i}=p.mesh,m=p.move;for(let k=0;k<i.length;k+=3){const [a,b,d]=i.slice(k,k+3).map(j=>m.map((x,t)=>x+(t===2?cornerZ(p.side,v[j*3+t],p.delta):v[j*3+t]))),q=points([a,b,d]),area=q.reduce((n,t,h)=>{const z=q[(h+1)%q.length];return n+t[0]*z[1]-t[1]*z[0]},0);if(q.length<3||area>=-.01)continue;const e=b.map((x,j)=>x-a[j]),f=d.map((x,j)=>x-a[j]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],len=Math.hypot(...n);const shade=.86+.13*(n[0]*.42+n[1]*.81+n[2]*.41)/len;faces.push({q,unit:p.unit,label:p.label,name:p.name,ghost:p.ghost,z:q.reduce((n,t)=>n+t[2],0)/q.length,col:mix(p.kind==='fixture'?fixtureColor(p):pal[p.kind],shade),mesh:true});}continue;}const v=vertices(p);F.forEach((a,i)=>{const q=points(a.map(j=>v[j]));const area=q.reduce((n,t,k)=>{const b=q[(k+1)%q.length];return n+t[0]*b[1]-t[1]*b[0]},0);if(q.length>=3&&area<-.01)faces.push({q,unit:p.unit,label:p.label,name:p.name,ghost:p.ghost,z:q.reduce((n,t)=>n+t[2],0)/4,col:mix(p.kind==='fixture'?fixtureColor(p):pal[p.kind],[.82,.88,.73,1,.91,.96][i])});});}
 facesOnScreen=faces.sort((a,b)=>a.z-b.z);facesOnScreen.forEach(f=>{const on=f.unit===pilotIndex,pick=on&&f.name===pickedPart;ctx.globalAlpha=f.ghost?.29:1;poly(f.q,pick?(quietSelection?'#8bd1b3':'#c77a35'):on&&!pickedPart?'#69aa94':f.col,pick?(quietSelection?'#136852':'#9d4b15'):f.mesh?(on&&!pickedPart?'#69aa94':f.col):on&&!pickedPart?'#075443':'#53413577');ctx.globalAlpha=1;});
 const focus=quietSelection&&!walk&&pilotIndex>=0&&window.MihwarKitchenFocus?.showGuide()?window.MihwarKitchenModel?.focusData(pilotIndex):null;
 if(focus){const u=window.MihwarKitchenModel.activeUnit(),w=geom.walls(room)[u?.wall];if(w&&u){const at=x=>project([w.a.x+w.ux*x+w.nx*(u.inset+u.d+36),u.b+Math.min(105,u.h*.18),-(w.a.y+w.uy*x+w.ny*(u.inset+u.d+36))]);const a=at(u.o),b=at(u.o+u.w);if(a&&b){ctx.save();ctx.strokeStyle='#177b63';ctx.fillStyle='#177b63';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();for(const q of [a,b]){ctx.beginPath();ctx.arc(q[0],q[1],3.2,0,Math.PI*2);ctx.fill();}ctx.restore();window.MihwarKitchenFocus?.anchor((a[0]+b[0])/2,(a[1]+b[1])/2,W,H);}}}
 c.dataset.handles='[]';
 if(!walk&&(!quietSelection&&pilotIndex>=0||drag?.axis?.key==='body-o')&&moveInfo){const giz=moveInfo(drag?.axis?.key==='body-o'?drag.axis.unit:pilotIndex,editMode()==='part'?pickedPart:null,editMode());if(!giz)return;const delta=drag?.axis&&drag.test?drag.delta:0,dir=drag?.axis?.dir||[0,0,0],offset=(p)=>p.map((v,i)=>v+dir[i]*delta),line=(a,b)=>{ctx.beginPath();ctx.moveTo(...a.slice(0,2));ctx.lineTo(...b.slice(0,2));ctx.stroke();};
 if(delta){const preview=drag.test.bounds?.map(q=>Array.from({length:8},(_,j)=>[j&1?q.x1:q.x0,j&2?q.z1:q.z0,-(j&4?q.y1:q.y0)]))||[giz.bounds.map(offset)];ctx.save();ctx.strokeStyle=drag.test.error?'#a12921':'#186551';ctx.lineWidth=2;ctx.setLineDash([5,4]);for(const q of preview){const b=q.map(project);for(let i=0;i<b.length;i++)for(const j of [1,2,4])if(!(i&j))line(b[i],b[i|j]);}ctx.restore();}
 const orig=offset(giz.origin),a=project(orig);const clamp=(v,d)=>Math.max(23,Math.min(d-23,v));
 for(const axis of giz.axes){const raw=project(orig.map((x,i)=>x+axis.dir[i]*100)),vx=(raw[0]-a[0])/100,vy=(raw[1]-a[1])/100,len=Math.hypot(vx,vy);if(len<.012)continue;
  const b=[clamp(a[0]+vx*56/len,W),clamp(a[1]+vy*56/len,H)];
  const shifted=(b[0]!==a[0]+vx*56/len||b[1]!==a[1]+vy*56/len);if(shifted&&axes.some(x=>Math.hypot(x.p[0]-b[0],x.p[1]-b[1])<35)){const signs=[1,-1];for(const sign of signs){const q=[clamp(b[0]+sign*38,W),clamp(b[1]+sign*38,H)];if(!axes.some(x=>Math.hypot(x.p[0]-q[0],x.p[1]-q[1])<32)){b.splice(0,2,...q);break;}}}
  axes.push({...axis,unit:pilotIndex,p:b,vx,vy});ctx.save();ctx.strokeStyle=ctx.fillStyle=axis.color;ctx.lineWidth=3;line([clamp(a[0],W),clamp(a[1],H)],b);ctx.beginPath();ctx.arc(...b,17,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(axis.label,...b);ctx.restore();
 }
 if(drag?.axis?.key==='body-o'&&pilotIndex<0)axes=[];
 c.dataset.handles=JSON.stringify(axes.map(({key,p:[x,y],vx,vy})=>({key,x,y,vx,vy})));}
}
function safeWalk(x,z){if(!room)return false;let inside=false,margin=Infinity;for(const w of geom.walls(room)){const y=-z,{a,b}=w;if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;const along=Math.max(0,Math.min(w.len,(x-a.x)*w.ux+(y-a.y)*w.uy));margin=Math.min(margin,Math.hypot(x-a.x-along*w.ux,y-a.y-along*w.uy));}const eye=Math.min(1550,room.h*.68);return inside&&margin>=120&&![...current,...siteVolumes].some(p=>eye>=p.y0-90&&eye<=p.y0+p.dy+90&&x>p.x0-110&&x<p.x0+p.dx+110&&z>p.z0-110&&z<p.z0+p.dz+110);}
function walkStart(){if(!room)return null;const a=[room.x+room.W/2,-(room.y+room.L/2)],grid=[a];for(let i=0;i<16;i++)for(let j=0;j<16;j++)grid.push([room.x+room.W*(i+.5)/16,-(room.y+room.L*(j+.5)/16)]);return grid.sort((p,q)=>Math.hypot(p[0]-a[0],p[1]-a[1])-Math.hypot(q[0]-a[0],q[1]-a[1])).find(q=>safeWalk(...q))||null;}
function mode(on){walk=on;$('k3Walk').setAttribute('aria-pressed',String(walk));$('k3Walk').textContent=walk?'ارجع لمنظور الدوران':'اتحرك جوّه المطبخ';$('k3Move').hidden=!walk;$('k3Zoom').hidden=walk;}
function preset(name='iso',wall=0){if(!room)return false;stop();const w=geom.walls(room)[wall]||geom.walls(room)[0];zoom=1;panX=panY=0;if(name==='interior'){const q=walkStart();if(!q){$('k3EditStatus').textContent='مفيش مكان آمن للكاميرا داخل الغرفة. استخدم عرض الأيزومتريك.';return false;}[wx,wz]=q;const ux=(w.a.x+w.b.x)/2,uz=-(w.a.y+w.b.y)/2;look=Math.atan2(ux-wx,uz-wz);tilt=-.32;mode(true);}else{mode(false);if(name==='top'){yaw=Math.PI;pitch=Math.PI/2;}else if(name==='front'){yaw=Math.atan2(w.nx,-w.ny);pitch=0;}else{yaw=.42+Math.PI;pitch=.48;name='iso';}}
 c.dataset.cameraPreset=name;$('k3EditStatus').textContent='';draw();document.dispatchEvent(new Event('kitchen-camera'));return true;}
const reset=()=>preset('iso');
function move(dx,dy,pan){if(walk){look-=dx*.008;tilt=Math.max(-.65,Math.min(.65,tilt+dy*.008));draw();return;}if(pan){panX+=dx;panY+=dy;}else{yaw+=dx*.008;pitch=Math.max(.06,Math.min(1.46,pitch+dy*.008));}draw();document.dispatchEvent(new Event('kitchen-camera'));}
function contains(q,x,y){let yes=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
const fingers=new Map();let pinch=null;
const cursor=()=>{c.dataset.gesture=pinch?'pinch':drag?.axis?'move':drag?.moved?(drag.pan?'pan':'orbit'):'';};
function stop(){const was=drag?.axis;drag=null;pinch=null;fingers.clear();cursor();if(was)draw();}
function center(e){const r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
function faceAt([x,y]){for(let i=facesOnScreen.length-1;i>=0;i--){const f=facesOnScreen[i];if(f.unit>=0&&contains(f.q,x,y))return f;}return null;}
function doPick(e){const hit=faceAt(center(e));if(hit)pilotPick?.(hit.unit,editMode()==='part'?hit.name:null);}
function pair(){const [a,b]=[...fingers.values()];return a&&b?[Math.hypot(a[0]-b[0],a[1]-b[1]),(a[0]+b[0])/2,(a[1]+b[1])/2]:null;}
c.onpointerdown=e=>{if(!room||e.pointerType!=='touch'&&![0,1,2].includes(e.button))return;
 if(e.pointerType==='touch'){fingers.set(e.pointerId,center(e));if(fingers.size>1){pinch=pair();drag=null;c.setPointerCapture(e.pointerId);cursor();return;}}
 if(drag)return;e.preventDefault();c.focus({preventScroll:true});const m=center(e),axis=!walk&&e.button===0&&!e.shiftKey&&axes.map(a=>[a,Math.hypot(a.p[0]-m[0],a.p[1]-m[1])]).filter(([,dist])=>dist<=22).sort((a,b)=>a[1]-b[1])[0]?.[0];let target=axis;if(!target&&!walk&&e.button===0&&!e.shiftKey&&editMode()==='unit'&&projectVector){const face=faceAt(m),giz=face&&moveInfo?.(face.unit,null,'unit'),a=giz?.axes?.find(k=>k.key==='o');if(a){const [vx,vy]=projectVector(giz.origin,a.dir);if(Math.hypot(vx,vy)>.03)target={...a,key:'body-o',vx,vy,unit:face.unit};}}drag={axis:target,id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,moved:false,pick:e.button===0&&!e.shiftKey,pan:e.shiftKey||e.button===1||e.button===2};c.setPointerCapture(e.pointerId);cursor();};
c.onpointermove=e=>{if(fingers.has(e.pointerId))fingers.set(e.pointerId,center(e));if(pinch){const next=pair();if(next&&!walk&&pinch[0]>0){scale(next[0]/pinch[0],pinch[1],pinch[2],next[1],next[2]);pinch=next;}return;}if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4)return;
 drag.moved=true;if(drag.axis){const a=drag.axis;drag.delta=Math.round(((e.clientX-drag.startX)*a.vx+(e.clientY-drag.startY)*a.vy)/Math.max(a.key==='body-o'?.0009:.0225,a.vx*a.vx+a.vy*a.vy)*(a.key==='body-o'?1:.55));drag.test=moveApply?.(a.unit,a.key,drag.delta,false,a.part);$('k3EditStatus').dataset.error=String(!!drag.test?.error);$('k3EditStatus').textContent=drag.test?.error||drag.test?.message||'';draw();return;}move(e.clientX-drag.x,e.clientY-drag.y,drag.pan);drag.x=e.clientX;drag.y=e.clientY;cursor();};
c.onpointerup=e=>{if(fingers.has(e.pointerId))fingers.delete(e.pointerId);if(pinch){if(!fingers.size)stop();return;}if(!drag||e.pointerId!==drag.id)return;const {axis,test,delta}=drag,pick=(!axis||axis.key==='body-o')&&!walk&&!drag.moved&&drag.pick;stop();if(axis&&test&&!test.error&&delta)moveApply?.(axis.unit,axis.key,delta,true,axis.part);else if(axis&&test?.error)$('k3EditStatus').textContent=test.error;else if(pick)doPick(e);};
c.onpointercancel=e=>{if(fingers.has(e.pointerId)||drag?.id===e.pointerId)stop();};c.onlostpointercapture=e=>{if(drag?.id===e.pointerId||fingers.has(e.pointerId))stop();};c.oncontextmenu=e=>e.preventDefault();c.onauxclick=e=>e.preventDefault();window.addEventListener('blur',stop);
$('k3EditMode').onchange=()=>{stop();$('prShapeJump').hidden=true;$('k3EditStatus').dataset.error='false';$('k3EditStatus').textContent='';if(editMode()==='unit')pickedPart=null;draw();};
function scale(f,x=c.clientWidth/2,y=c.clientHeight/2,X=x,Y=y){const next=Math.max(.35,Math.min(4,zoom*f)),ratio=next/zoom,cx=c.clientWidth/2,cy=c.clientHeight/2;panX=X-cx-(x-cx-panX)*ratio;panY=Y-cy-(y-cy-panY)*ratio;zoom=next;draw();}
c.addEventListener('wheel',e=>{if(!room||walk||!e.deltaY)return;e.preventDefault();const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?c.clientHeight:1),s=Math.max(-160,Math.min(160,d));scale(Math.exp(-s*.002),...center(e));},{passive:false});
function walkStep(side,advance){if(!room)return;const x=wx+Math.sin(look)*advance-Math.cos(look)*side,z=wz+Math.cos(look)*advance+Math.sin(look)*side;if(safeWalk(x,z)){wx=x;wz=z;draw();}}
$('k3Walk').onclick=()=>{preset(walk?'iso':'interior',+($('kpWall')?.value||0));c.focus({preventScroll:true});};
for(const btn of document.querySelectorAll('[data-k3-move]'))btn.onclick=()=>walkStep(...btn.dataset.k3Move.split(',').map(Number));
c.onkeydown=e=>{if(walk){const a={ArrowUp:[0,180],ArrowDown:[0,-180],ArrowLeft:[-180,0],ArrowRight:[180,0]}[e.key];if(a){e.preventDefault();walkStep(...a);}return;}const a={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[e.key];if(a){e.preventDefault();move(...a,e.shiftKey);return;}if(['+','=','-','_','0'].includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(e.key==='0')reset();else scale(['+','='].includes(e.key)?1.18:1/1.18);}};
$('k3In').onclick=()=>scale(1.2);$('k3Out').onclick=()=>scale(1/1.2);$('k3Reset').onclick=reset;$('k3Panel').addEventListener('toggle',draw);new ResizeObserver(draw).observe(c);
function download(text){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:'application/step'}));a.href=u;a.download='kitchen-layout-preview-mm-Y-up.step';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
const previewSolid=p=>!p.stockEnvelope&&p.kind!=='fixture';
$('k3Step').onclick=()=>{const solids=current.filter(previewSolid);if(solids.length)download(step(solids));};
window.kitchenPreview3D={viewAngle:()=>walk?look:-yaw,preset,fit(){return preset(c.dataset.cameraPreset||'iso',+($('kpWall')?.value||0));},setPicker(fn){pilotPick=fn;},setMove(info,apply){moveInfo=info;moveApply=apply;},highlight(i,quiet=false){pilotIndex=i;quietSelection=quiet;if(quiet)pickedPart=null;draw();},partHighlight(name){pickedPart=name;draw();},inventory(){return current.slice();},partsFor(i){return current.filter(p=>p.unit===i&&!['hardware','fixture'].includes(p.kind)).map(({name,kind,W,D,H,editSize,profile,routeRef,shifted,draft,caption,cut})=>({name,kind,W,D,H,editSize,custom:!!profile,routeRef,shifted,draft,caption,cut}));},update(u,ws,g,T,refHeight,worktop){const old=room;room=g||null;current=g?scene(u,ws,T,refHeight):[];siteVolumes=g?.site?.length&&window.MihwarSite?MihwarSite.marks({room:{p:g.p,h:g.h},features:g.site}).filter(f=>f.p&&['column','obstacle','plumbing','gypsum'].includes(f.t)).map(f=>{const x=f.p.map(q=>q.x),z=f.p.map(q=>-q.y),x0=Math.min(...x),z0=Math.min(...z),y0=f.bottom;return{x0,z0,y0,dx:Math.max(...x)-x0,dz:Math.max(...z)-z0,dy:f.top-y0,fill:f.color};}):[];if(g&&(!old||old.W!==g.W||old.L!==g.L||walk&&!safeWalk(wx,wz)))reset();
 mounted=g?u.flatMap(item=>{const w=ws[item.wall];if(!w||item.inset>0||!['top','wall'].includes(item.t))return [];const ox=Math.max(0,item.o-18),ex=Math.min(w.len,item.o+item.w+18),b=Math.max(0,item.b-20),h=item.b+item.h;const at=(x,y)=>[w.a.x+w.ux*x,y,-(w.a.y+w.uy*x)];return [{wall:item.wall,points:[at(ox,b),at(ex,b),at(ex,h),at(ox,h)]}];}):[];if(worktop)current.push(...dammamTop());$('k3Step').disabled=!current.some(previewSolid);const model=current.filter(geom.counted).length;const references=current.filter(p=>p.unit<0||['proxy','hardware','fixture'].includes(p.kind)).length;$('k3Status').textContent=u.length?`${u.length} وحدة · ${model} قطعة هندسية${references?' · '+references+' شكل للعرض خارج الحصر الهندسي':''}`+(u.some(x=>x.t==='customStock')?' · القطع اليدوية منفصلة في التقرير':''):'أضف وحدات على البلان لعرض المجسم.';draw();}};
// AP214 reference solids. Same bounds and names as preview. Coordinates: millimetres, Y up.
const step=parts=>stepSolids(parts.filter(p=>!p.mesh&&!p.profile),'Kitchen preview reference',parts.filter(p=>p.mesh),parts.filter(p=>p.profile));
})();
