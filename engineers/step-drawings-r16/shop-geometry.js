/* Drawing geometry from the same editable Furniture scene. Distances are in millimetres. */
((host)=>{'use strict';
const E=1e-6,N=['OUTLINE','ROOM','SITE','HIDDEN','CUT','HATCH','DIM','LABEL','GUIDE'];
const q=n=>Math.round(n*1000)/1000, pair=(x,y)=>[q(x),q(y)], point=p=>pair(p.x,p.y), eq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<E;
const contains=(poly,p)=>{let inside=false;for(const [a,b] of poly.map((q,i)=>[q,poly[(i+1)%poly.length]])){const z=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);if(Math.abs(z)<E&&p.x>=Math.min(a.x,b.x)-E&&p.x<=Math.max(a.x,b.x)+E&&p.y>=Math.min(a.y,b.y)-E&&p.y<=Math.max(a.y,b.y)+E)return true;if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;};
const edge=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]), project=(p,start,dir)=>(p.x-start.x)*dir.x+(p.y-start.y)*dir.y;
const line=(a,b,layer='OUTLINE')=>({type:'line',a,b,layer}), poly=(p,layer='OUTLINE')=>({type:'poly',p,layer}), label=(at,text,layer='LABEL')=>({type:'label',at,text:String(text),layer});
const rect=(x0,y0,x1,y1,layer)=>poly([pair(x0,y0),pair(x1,y0),pair(x1,y1),pair(x0,y1)],layer);
const dim=(a,b,offset)=>({type:'dim',a,b,offset,text:String(q(Math.hypot(b[0]-a[0],b[1]-a[1]))),layer:'DIM'});
const ext=p=>[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))];
const oblique=(x,y,z)=>pair((x-y)*Math.sqrt(3)/2,(x+y)/2+z);
const hiddenRoles=new Set(['back','drawer-bottom','drawer-back']);
function iso(placed,parts,room=null){const ov=[],all=[];if(room){const floor=room.map(p=>oblique(p.x,p.y,0));ov.push(poly(floor,'ROOM'));all.push(...floor);}
 for(const p of [...parts].sort((a,b)=>a.elevation.top-b.elevation.top||(a.plan[0].x+a.plan[0].y)-(b.plan[0].x+b.plan[0].y))){const l=p.plan.map(x=>oblique(x.x,x.y,p.elevation.bottom)),u=p.plan.map(x=>oblique(x.x,x.y,p.elevation.top));for(const [j,a] of l.entries()){const k=(j+1)%l.length;ov.push(poly([a,l[k],u[k],u[j]],hiddenRoles.has(p.role)?'HIDDEN':'OUTLINE'));}ov.push(poly(u,'CUT'));all.push(...l,...u);}
 for(const x of placed.filter(v=>v.envelope)){const l=x.plan.map(v=>oblique(v.x,v.y,x.z)),u=x.plan.map(v=>oblique(v.x,v.y,x.top));ov.push(poly(l,'GUIDE'),poly(u,'GUIDE'));for(const [j,p] of l.entries())ov.push(line(p,u[j],'GUIDE'));all.push(...l,...u);}
 if(!all.length)for(const x of placed)all.push(...x.plan.map(v=>oblique(v.x,v.y,0)));return part('iso','أيزومتريك',ov,all.length?ext(all):[0,0,100,100]);}
function part(id,title,items,bounds){return {id,title,items,bounds};}
function dimensionChain(items,bottom,marks,off=-155){const clean=[...new Set(marks.map(q))].sort((a,b)=>a-b);if(clean.length<=2)return;for(let i=1;i<clean.length;i++)if(clean[i]-clean[i-1]>=85)items.push(dim(pair(clean[i-1],bottom),pair(clean[i],bottom),off));}
function front(placement,parts,w,h,title,id,side=false){const start=w.a,dir=w.u,items=[rect(0,0,w.length,h,'ROOM')],xs=[0,w.length];for(const x of placement){const t=x.plan.map(p=>project(p,start,dir));const [lo,hi]=[Math.min(...t),Math.max(...t)];if(!side)xs.push(lo,hi);items.push(rect(lo,x.z,hi,x.top,x.envelope?'GUIDE':'OUTLINE'));if(hi-lo>200)items.push(label(pair((lo+hi)/2,x.top+60),x.envelope?x.name:x.id));}
 const frontRoles=new Set(['door','front','drawer-front','mirror','fluted']);
 for(const p of parts){const xs=p.plan.map(v=>project(v,start,dir)),lo=Math.min(...xs),hi=Math.max(...xs);if(hi-lo<E)continue;items.push(rect(lo,p.elevation.bottom,hi,p.elevation.top,frontRoles.has(p.role)?'OUTLINE':'HIDDEN'));}
 dimensionChain(items,0,xs);items.push(dim(pair(0,0),pair(w.length,0),-320),dim(pair(w.length,0),pair(w.length,h),-175));
 return part(id,title,items,[0,0,w.length,h]);}
function cutPlane(poly3,a,t,n){const hit=[];for(const [p,r] of edge(poly3)){const d=project(p,a,n),e=project(r,a,n);if(Math.abs(d)<E&&Math.abs(e)<E){hit.push(project(p,a,t),project(r,a,t));continue;}if(d*e>0||Math.abs(d-e)<E)continue;const x=d/(d-e);if(x>=-E&&x<1-E)hit.push(project({x:p.x+(r.x-p.x)*x,y:p.y+(r.y-p.y)*x},a,t));}const xs=[...new Set(hit.map(q))].sort((x,y)=>x-y);const out=[];for(let i=0;i+1<xs.length;i++){const m=(xs[i]+xs[i+1])/2;if(contains(poly3,{x:a.x+t.x*m,y:a.y+t.y*m})&&xs[i+1]-xs[i]>E)out.push([xs[i],xs[i+1]]);}return out;}
function hatch(x0,y0,x1,y1){const out=[],step=Math.max(38,Math.ceil((x1-x0+y1-y0)/120));for(let k=x0-y1;k<=x1-y0;k+=step){const l=Math.max(x0,y0+k),r=Math.min(x1,y1+k);if(r-l>E)out.push(line(pair(l,l-k),pair(r,r-k),'HATCH'));}return out;}
function section(scene,a,b,id='A-A'){const length=Math.hypot(b.x-a.x,b.y-a.y);if(length<50)throw Error('خط القطاع لازم طوله 50 مم أو أكثر.');const t={x:(b.x-a.x)/length,y:(b.y-a.y)/length},n={x:-t.y,y:t.x},items=[line(pair(0,0),pair(length,0),'ROOM')],cuts=[];const H=scene.design.room.room.h;for(const p of scene.parts){const spans=cutPlane(p.plan,a,t,n);for(const v of spans){const x0=Math.max(0,v[0]),x1=Math.min(length,v[1]),y0=p.elevation.bottom,y1=p.elevation.top;if(x1-x0<=E)continue;
  cuts.push({part:p.id,role:p.role,start:q(x0),end:q(x1),bottom:y0,top:y1});items.push(rect(x0,y0,x1,y1,'CUT'),...hatch(x0,y0,x1,y1));}}
 items.push(dim(pair(0,0),pair(length,0),-145),dim(pair(length,0),pair(length,H),-175));
 return {...part('section-'+id,'قطاع '+id,items,[0,0,length,H]),cuts};}
function basis(w,u){const a=u.mount.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),o={x:w.a.x+w.u.x*u.mount.along+w.n.x*u.mount.inset,y:w.a.y+w.u.y*u.mount.along+w.n.y*u.mount.inset};return {o,x:{x:w.u.x*c+w.n.x*s,y:w.u.y*c+w.n.y*s},y:{x:-w.u.x*s+w.n.x*c,y:-w.u.y*s+w.n.y*c}};}
function planOf(room,placed,site,cut){const marks=[poly(room.map(point),'ROOM')];for(const s of site){if(s.p)marks.push(s.opening?line(point(s.p[0]),point(s.p[1]),'SITE'):poly(s.p.map(point),'SITE'));}
 for(const u of placed){marks.push(poly(u.plan.map(point),u.envelope?'GUIDE':'OUTLINE'));const p=u.plan.map(point),[x,y,X,Y]=ext(p);marks.push(label(pair((x+X)/2,(y+Y)/2),u.envelope?u.name:u.id));}
 for(const [a,b] of edge(room)){const p=point(a),r=point(b);marks.push(dim(p,r,contains(room,{x:(a.x+b.x)/2-(b.y-a.y)*.0001,y:(a.y+b.y)/2+(b.x-a.x)*.0001})?-160:160));}
 if(cut){const a=point(cut.a),b=point(cut.b);marks.push(line(a,b,'GUIDE'),label(a,cut.id.split('-')[0]),label(b,cut.id.split('-').at(-1)));}return part('plan','مسقط الغرفة',marks,ext(room.map(point)));}
function build(d,cut){const M=host.MihwarParametricFurniture,result=M.derive(d);return buildScene(result,cut,{walls:M.wallAxes(result.design.room),site:host.MihwarSite.marks(result.design.room)});}
function buildScene(result,cut,{walls,site=[]}){const room=result.design.room.room,x=ext(room.p.map(point));
 const spec=cut||{a:{x:x[0],y:(x[1]+x[3])/2},b:{x:x[2],y:(x[1]+x[3])/2},id:'A-A'};
 if(!spec||!['a','b'].every(k=>Number.isFinite(spec[k]?.x)&&Number.isFinite(spec[k]?.y)&&Math.abs(spec[k].x)<=20000&&Math.abs(spec[k].y)<=20000)||!/^[A-Z]-[A-Z]$/.test(spec.id))throw Error('إحداثيات القطاع غير صالحة.');
 const sectionView=section(result,spec.a,spec.b,spec.id),cover=iso(result.placed,result.parts,room.p);cover.title='منظور عام';const plan=planOf(room.p,result.placed,site,spec),pages=[{id:'overview',views:[cover]},{id:'plan',views:[plan]}],compartmentNotesByUnit=Object.create(null);
 for(const w of walls){const units=result.placed.filter(u=>u.wall===w.id),keys=new Set(units.map(x=>x.id));pages.push({id:'wall-'+w.id,views:[front(units,result.parts.filter(p=>keys.has(p.unit)),w,room.h,'واجهة '+w.id,'wall-'+w.id)]});}
 pages.push({id:sectionView.id,views:[sectionView]});
 for(const u of result.design.units){const item=result.placed.find(p=>p.id===u.id),w=walls.find(p=>p.id===u.mount.wall);if(!item||!w)continue;const F=basis(w,u),parts=result.parts.filter(p=>p.unit===u.id),D=u.type==='corner'?u.returnDepth:u.depth,H=u.height+u.mount.z+u.ceilingFiller,phys=parts.map(p=>({...p,plan:p.plan.map(v=>({x:project(v,F.o,F.x),y:project(v,F.o,F.y)}))})),localPlan=item.plan.map(v=>pair(project(v,F.o,F.x),project(v,F.o,F.y)));
  const U=part(u.id+'-plan','مسقط الوحدة',[poly(localPlan),dim(pair(0,0),pair(u.width,0),-160),dim(pair(u.width,0),pair(u.width,D),-140)],[0,0,u.width,D]);const F1=front([item],parts,{a:F.o,u:F.x,length:u.width},H,'واجهة الوحدة',u.id+'-front'),F2=front([item],parts,{a:F.o,u:F.y,length:D},H,'جانب الوحدة',u.id+'-side',true);
  F1.annotationBounds=[0,item.z,u.width,item.top];
  const A={x:F.o.x+F.x.x*u.width/2,y:F.o.y+F.x.y*u.width/2},B={x:A.x+F.y.x*D,y:A.y+F.y.y*D};const S=section({...result,parts},A,B,'U-U');S.id=u.id+'-section';S.title='قطاع الوحدة U-U';S.bounds[3]=H;S.items.pop();S.items.push(dim(pair(D,0),pair(D,H),-175));
  if(u.mount.z>0||u.ceilingFiller>0){for(const view of [F1,F2,S])view.items.push(dim(pair(0,u.mount.z),pair(0,u.mount.z+u.height),240));}
  if(u.type==='chamfer'&&(u.chamferDepth!==undefined||u.rearChamfer)){const mirror=u.side==='right',x=v=>mirror?u.width-v:v,Y=u.chamferDepth??u.chamfer,leaders=[[x(u.chamfer/2),D-Y/2,x(-110),D+95,`F ${u.chamfer} × ${Y}`]];if(u.rearChamfer){const r=u.rearChamfer;leaders.push([x(u.width-r.width/2),r.depth/2,x(u.width+110),-95,`R ${r.width} × ${r.depth}`]);}for(const [ax,ay,bx,by,text] of leaders)U.items.push({type:'callout',a:pair(ax,ay),b:pair(bx,by),text,layer:'GUIDE'});U.caption='مراجعة المحيط فقط · F أمامي / R خلفي';}
  const shelfProfiles=new Set();for(const p of phys){if(p.trim!=='chamfer-shelf-review')continue;const pts=p.plan.map(v=>pair(v.x,v.y)),key=JSON.stringify(pts);if(shelfProfiles.has(key))continue;shelfProfiles.add(key);U.items.push(poly(pts,'GUIDE'));}
  if(shelfProfiles.size)U.caption=U.caption?'F أمامي / R خلفي · متقطع: رف للمراجعة فقط':'متقطع: محيط رف للمراجعة فقط';
  if(u.rounding==='front'){const R=u.radius;U.caption=`2 × R${R} mm · ركني المقدمة فقط`;const k=R*(1-Math.SQRT1_2);for(const [x,tipX] of [[k,-110],[u.width-k,u.width+110]])U.items.push({type:'callout',a:pair(x,D-k),b:pair(tipX,D+95),text:'R'+R,layer:'GUIDE'});}
  const I=iso([],phys);I.id=u.id+'-iso';const detail=phys.find(p=>['mirror','fluted','drawer-front','filler','shelf','front','body','base'].includes(p.role))||phys[0];const refs=parts.filter(p=>['mirror','fluted','drawer-front','filler'].includes(p.role)).slice(0,2).map(x=>x.name);
  compartmentNotesByUnit[u.id]=(u.columns||[]).flatMap(column=>column.cells.filter(c=>c.note).map(c=>({column:column.name,cell:c.name,text:c.note})));
  if(detail){const a=detail.plan.map(p=>p.x),lo=Math.min(...a),hi=Math.max(...a),bottom=detail.elevation.bottom,top=detail.elevation.top,panel=part(u.id+'-detail','تفصيلة D1',[rect(lo,bottom,hi,top,'CUT'),dim(pair(lo,bottom),pair(hi,bottom),-115),dim(pair(hi,bottom),pair(hi,top),-120)],[lo,bottom,hi,top]);panel.detail=detail.name;
   F1.items.push({type:'callout',a:pair((lo+hi)/2,(bottom+top)/2),b:pair(Math.min(u.width*.75+110,u.width-20),Math.min(H-100,Math.max(bottom+150,top+350))),text:'D1',layer:'GUIDE'});
   if(detail.length>0&&detail.width>0&&detail.thickness>0)panel.caption=`${detail.length} × ${detail.width} × ${detail.thickness} mm`;
   pages.push({id:'unit-'+u.id,unit:u.id,title:u.name,notes:[u.note,`D1: ${detail.name}`,...refs].filter(Boolean),views:[U,F1,F2,S,I,panel]});
  }else pages.push({id:'unit-'+u.id,unit:u.id,title:u.name,notes:[u.note,...refs].filter(Boolean),views:[U,F1,F2,S,I]});}
 return {pages,compartmentNotesByUnit,warnings:result.warnings,source:result.design.source||null,section:spec};}
function scaleFor(v,width,height,forced){const [x,y,X,Y]=v.bounds,minimum=Math.max((X-x)/Math.max(1,width-25),(Y-y)/Math.max(1,height-25));return forced&&forced>=minimum?forced:[5,10,15,20,25,30,40,50,75,100,150,200,300,400].find(d=>d>=minimum)||Math.ceil(minimum/100)*100;}
function dimLayout(i){const [a,b]=[i.a,i.b],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<E)return null;const nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,o=i.offset,mid=n=>[n[0]+nx*o,n[1]+ny*o],a1=mid(a),b1=mid(b);return {a,b,a1,b1,nx,ny};}
const detailGroups=Object.freeze({led:{tag:'L1',label:'LED'},hardware:{tag:'H1',label:'إكسسوار'}});
function detailAnnotation(v,kind,x,y,text){
 const bounds=v?.annotationBounds,group=Object.hasOwn(detailGroups,kind)?detailGroups[kind]:null;
 if(!group||!bounds||!Number.isFinite(x)||!Number.isFinite(y))throw Error('اختَر النوع وأدخل موضع الملاحظة بالمليمتر على واجهة الوحدة.');
 if(x<bounds[0]||x>bounds[2]||y<bounds[1]||y>bounds[3])throw Error('الموضع خارج حدود واجهة الوحدة المكتوبة فوق الحقول.');
 const clean=String(text||'').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/gu,' ').trim();
 if(!clean||[...clean].length>80)throw Error('اكتب ملاحظة بين 1 و80 حرفًا لهذا التفصيل.');
 return {kind,...group,at:pair(x,y),text:clean};
}
function dxf(v,{stepMeshReview=false}={}){let out=[];const t=(...s)=>out.push(...s);const num=q,txt=s=>String(s).replace(/[\u0000-\u001f\\]/g,' ').replace(/[^\x20-\x7E]|%/g,c=>'\\U+'+c.charCodeAt(0).toString(16).padStart(4,'0').toUpperCase());
 const annotations=v.annotations||[],layers=annotations.length||stepMeshReview?[...N,'REVIEW_NOTE']:N;t(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,2,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,0,0,'LTYPE',2,'DASHED',70,0,3,'Hidden or cut marker',72,65,73,2,40,80,49,50,74,0,49,-30,74,0,0,'ENDTAB',0,'TABLE',2,'LAYER',70,layers.length);for(const k of layers)t(0,'LAYER',2,k,70,0,62,k==='CUT'?1:k==='HIDDEN'?8:7,6,['HIDDEN','GUIDE'].includes(k)?'DASHED':'CONTINUOUS');t(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');const L=(a,b,l)=>{if(!eq(a,b))t(0,'LINE',8,l,10,num(a[0]),20,num(a[1]),30,0,11,num(b[0]),21,num(b[1]),31,0);};const T=(at,name,l)=>t(0,'TEXT',8,l,10,num(at[0]),20,num(at[1]),30,0,40,35,1,txt(name));for(const i of v.items){if(i.type==='line')L(i.a,i.b,i.layer);else if(i.type==='poly')edge(i.p).forEach(([a,b])=>L(a,b,i.layer));else if(i.type==='label')T(i.at,i.text,i.layer);else if(i.type==='callout'){L(i.a,i.b,'GUIDE');T(i.b,i.text,'GUIDE');}else if(i.type==='dim'){const d=dimLayout(i);if(d){L(d.a,d.a1,'DIM');L(d.b,d.b1,'DIM');L(d.a1,d.b1,'DIM');T(pair((d.a1[0]+d.b1[0])/2,(d.a1[1]+d.b1[1])/2),i.text,'DIM');}}}if(stepMeshReview)T([v.bounds[0],v.bounds[3]+130],'STEP MESH REVIEW - NOT FOR FABRICATION','REVIEW_NOTE');for(const [i,n] of annotations.entries()){const z=[v.bounds[2]+380,v.bounds[3]-120*i],end=[z[0]-35,z[1]];L(n.at,end,'REVIEW_NOTE');T(z,n.tag+' | '+n.label+' | '+n.text,'REVIEW_NOTE');}t(0,'ENDSEC',0,'EOF');return out.join('\n')+'\n';}
host.MihwarShopGeometry=Object.freeze({build,buildScene,dxf,section,scaleFor,dimLayout,detailAnnotation});
})(globalThis);
