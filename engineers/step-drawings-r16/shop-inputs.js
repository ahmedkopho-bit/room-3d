/* Optional discipline inputs. STEP uses the converted mesh, not picked point measurements. */
((host)=>{'use strict';
const E=1e-5,Q=n=>Math.round(n*1000)/1000,
 xy=(x,y)=>({x,y}),pair=(x,y)=>[Q(x),Q(y)],sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const line=(a,b,layer='OUTLINE')=>({type:'line',a,b,layer}),label=(at,text,layer='LABEL')=>({type:'label',at,text,layer});
const dim=(a,b,offset)=>({type:'dim',a,b,offset,text:String(Q(Math.hypot(b[0]-a[0],b[1]-a[1]))),layer:'DIM'});
const rectangle=(x,y,X,Y)=>[xy(x,y),xy(X,y),xy(X,Y),xy(x,Y)];
function plannedKitchen({draft,inventory},cut){
 if(!draft?.room||!draft.items?.length)throw Error('اعتمد بلان ووحدة مطبخ الأول.');
 const world=host.MihwarKitchenGeometry;if(!world)throw Error('هندسة المطبخ مش متاحة.');const room=draft.room,points=room.p,walls=world.walls(room).map((w,i)=>({...w,id:'W'+(i+1),u:xy(w.ux,w.uy),n:xy(w.nx,w.ny),length:w.len}));
 const project=(u,p)=>{const w=walls[u.wall];return xy(w.a.x+w.ux*(u.o+p[0])+w.nx*(u.inset+p[1]),w.a.y+w.uy*(u.o+p[0])+w.ny*(u.inset+p[1]));};
 const warnings=[],placed=[],parts=[],units=[];
 for(const [i,u] of draft.items.entries()){const id='K'+(i+1),mounted=walls[u.wall];if(!mounted)throw Error('حيطة وحدة مش موجودة في البلان.');const boxes=world.footprint(u),outline=boxes.length===1?rectangle(0,0,u.w,u.d).map(p=>project(u,[p.x,p.y])):world.footprint(u).flatMap(([x,y,w,d])=>rectangle(x,y,x+w,y+d).map(p=>project(u,[p.x,p.y])));
  const appliance=host.MihwarKitchenAppliances;if(appliance?.is(u)){placed.push({id,name:appliance.labels[u.t],plan:outline,wall:mounted.id,z:u.b,top:u.b+u.h,envelope:true});continue;}
  const name=u.label||u.stock?.name||id+' · '+u.t,plinth=u.stack?.plinth||Math.min(100,u.b);units.push({id,name,type:boxes.length>1?'corner':'straight',width:u.w,depth:u.d,height:u.h,returnDepth:Math.max(u.w,u.d),ceilingFiller:0,mount:{wall:mounted.id,along:u.o,inset:u.inset,z:u.b,angle:0},note:`ارتفاع التثبيت ${Q(u.b)} مم`});
  // Keep L returns as one non-self-intersecting plan polygon, not an envelope.
  let plan=outline;if(boxes.length>1){const [x,y,w,d]=boxes[1],L=u.w,l=u.d;plan=(x===0?[[0,0],[L,0],[L,l],[w,l],[w,y+d],[0,y+d]]:[[0,0],[L,0],[L,y+d],[x,y+d],[x,l],[0,l]]).map(p=>project(u,p));}
  placed.push({id,name,plan,wall:mounted.id,z:u.b-plinth,top:u.stack?.total??u.b+u.h});
  const inv=inventory.filter(p=>p.unit===i);for(const bit of inv){if(bit.profile||bit.mesh||bit.stockEnvelope){warnings.push({unit:id,blocking:true,detail:'قطعة بمسار أو جسم خاص تحتاج قطاع CAD مستقل.'});continue;}if(['proxy','hardware','fixture'].includes(bit.kind)||!Number.isFinite(bit.dy)||bit.dy<=0)continue;
   const plan=rectangle(bit.x0,-bit.z0-bit.dz,bit.x0+bit.dx,-bit.z0),cutDims=Array.isArray(bit.cut)?bit.cut:host.MihwarKitchenGeometry.dim(bit);parts.push({id:id+'-'+parts.length,unit:id,name:bit.caption||host.MihwarKitchenGeometry.caption(bit),role:bit.kind==='front'?'front':bit.kind,length:cutDims?.[0],width:cutDims?.[1],thickness:cutDims?.[2],plan,elevation:{bottom:bit.y0,top:bit.y0+bit.dy}});
  }
  if(!parts.some(p=>p.unit===id))warnings.push({unit:id,blocking:true,detail:'لا توجد تفاصيل ألواح صالحة للقطاع المباشر لهذه الوحدة.'});
 }
 const model=host.MihwarShopGeometry.buildScene({design:{room:{room},units},placed,parts,warnings},cut,{walls,site:host.MihwarSite?.marks({room,features:room.features||[]})||[]});
 const appliances=placed.filter(x=>x.envelope);if(appliances.length){for(const pg of model.pages)if(pg.id==='overview'||pg.id==='plan'||pg.id.startsWith('wall-'))pg.notes=[...(pg.notes||[]),'المتقطع: غلاف جهاز للمقاسات فقط؛ لا يدخل في القطاعات التصنيعية.'];}
 if(warnings.length)for(const pg of model.pages)if(pg.id.startsWith('section')||pg.unit){pg.notes=[...(pg.notes||[]),'القطع ذات المسارات الخاصة غير مرسومة في القطاع الحالي.'];}
 return model;
}
function stepInput(doc,state){if(!doc?.meshes?.length||doc.meshes.length>90||!['y','z'].includes(state?.up)||!['mm','cm','m'].includes(state?.unit))throw Error('النموذج غير مناسب للوحة STEP، استخدم نموذجًا أصغر مع إعدادات صالحة.');
 let triangles=0,edgeCount=0;const mult={mm:1,cm:10,m:1000}[state.unit],transform=(x,y,z)=>state.up==='z'?[x*mult,y*mult,z*mult]:[x*mult,-z*mult,y*mult];const exact=[];
 const key=p=>p.map(x=>Math.round(x*100)).join('/');
 for(const mesh of doc.meshes){const a=mesh.attributes?.position?.array,b=mesh.index?.array;if(!a?.length||!b?.length||a.length%3||b.length%3)throw Error('شبكة STEP ناقصة.');
  triangles+=b.length/3;if(triangles>24_000)throw Error('النموذج أكبر من حد اللوحات المباشرة. احفظ مسودة STEP أو صدّر ملفًا أخف.');
  const vertices=[];for(let i=0;i<a.length;i+=3){const o=transform(a[i],a[i+1],a[i+2]);if(o.some(x=>!Number.isFinite(x)||Math.abs(x)>250_000))throw Error('مقاسات الشبكة خارج نطاق اللوحة.');vertices.push(o);}
  const edges=new Map(),faces=[];for(let i=0;i<b.length;i+=3){const V=[vertices[b[i]],vertices[b[i+1]],vertices[b[i+2]]];if(V.some(x=>!x))throw Error('مؤشر شبكة غير صالح.');const S=cross(sub(V[1],V[0]),sub(V[2],V[0])),n=Math.hypot(...S);if(n<E)continue;const N=S.map(k=>k/n);faces.push(V);
   for(let j=0;j<3;j++){const A=V[j],B=V[(j+1)%3],k=[key(A),key(B)].sort().join('-');const record=edges.get(k);if(!record)edges.set(k,{A,B,N,count:1,feature:false});else{record.feature||=Math.abs(dot(record.N,N))<.994;record.count++;}}
  }
  const lines=[...edges.values()].filter(e=>e.count===1||e.feature).map(e=>[e.A,e.B]);edgeCount+=lines.length;if(edgeCount>6000)throw Error('حواف كثيرة للوحة متصفح واحدة. افتح نسخة STEP مقسمة أو أخف.');exact.push({vertices,faces,lines});
 }
 if(!exact.some(m=>m.lines.length))throw Error('مفيش حواف كفاية لعمل لوحة.');const xs=exact.flatMap(m=>m.vertices.map(p=>p[0])),ys=exact.flatMap(m=>m.vertices.map(p=>p[1]));return {mesh:exact,range:[xs.reduce((a,b)=>Math.min(a,b)),ys.reduce((a,b)=>Math.min(a,b)),xs.reduce((a,b)=>Math.max(a,b)),ys.reduce((a,b)=>Math.max(a,b))]};
}
function ext(points){return points.reduce(([a,b,c,d],p)=>[Math.min(a,p[0]),Math.min(b,p[1]),Math.max(c,p[0]),Math.max(d,p[1])],[Infinity,Infinity,-Infinity,-Infinity]);}
function stepBuild(model,cut){const [x,y,X,Y]=model.range,spec=cut||(X-x>=50?{a:xy(x,(y+Y)/2),b:xy(X,(y+Y)/2),id:'A-A'}:{a:xy((x+X)/2,y),b:xy((x+X)/2,Y),id:'A-A'});const plan=(v)=>pair(v[0],v[1]),front=(v)=>pair(v[0],v[2]),side=(v)=>pair(v[1],v[2]),iso=(v)=>pair((v[0]-v[1])*Math.sqrt(3)/2,(v[0]+v[1])/2+v[2]);
 if(!spec||!['a','b'].every(k=>[spec[k]?.x,spec[k]?.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=250000))||spec.id!=='A-A')throw Error('خط القطاع في STEP غير صالح.');
 const len=Math.hypot(spec.b.x-spec.a.x,spec.b.y-spec.a.y);if(len<50)throw Error('خط القطاع لازم طوله 50 مم أو أكثر.');const u=[(spec.b.x-spec.a.x)/len,(spec.b.y-spec.a.y)/len,0],n=[-u[1],u[0],0],start=[spec.a.x,spec.a.y,0];
 const draw=(id,title,projection)=>{const items=[];for(const m of model.mesh)for(const [a,b] of m.lines){const A=projection(a),B=projection(b);if(Math.hypot(A[0]-B[0],A[1]-B[1])>E)items.push(line(A,B));}if(!items.length)throw Error('اتجاه الإسقاط لا يظهر حواف صالحة.');const bounds=ext(items.flatMap(v=>[v.a,v.b]));const [x,y,X,Y]=bounds;if(X-x>1)items.push(dim(pair(x,y),pair(X,y),-130));if(Y-y>1&&id!=='overview')items.push(dim(pair(X,y),pair(X,Y),-145));return {id,title,items,bounds};};
 const header=draw('overview','أيزومتريك شبكة STEP',iso),pv=draw('plan','مسقط هندسة STEP',plan);pv.items.push(line(pair(spec.a.x,spec.a.y),pair(spec.b.x,spec.b.y),'GUIDE'),label(pair(spec.a.x,spec.a.y),'A','GUIDE'),label(pair(spec.b.x,spec.b.y),'A','GUIDE'));
 const zAll=model.mesh.flatMap(m=>m.vertices.map(p=>p[2])),zmin=zAll.reduce((a,b)=>Math.min(a,b)),zmax=zAll.reduce((a,b)=>Math.max(a,b)),cuts=[],seen=new Set(),local=p=>pair(dot(sub(p,start),u),p[2]);
 for(const m of model.mesh)for(const tri of m.faces){const distances=tri.map(p=>dot(sub(p,start),n));if(distances.every(v=>Math.abs(v)<E))continue;const crossed=[];for(let i=0;i<3;i++){const j=(i+1)%3,di=distances[i],dj=distances[j];if(Math.abs(di)<E)crossed.push(local(tri[i]));if(di*dj<-E*E){const t=di/(di-dj);crossed.push(local(tri[i].map((x,k)=>x+(tri[j][k]-x)*t)));}}if(crossed.length!==2)continue;
  const [A,B]=crossed.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),l=Math.max(0,A[0]),r=Math.min(len,B[0]);if(r<l||l===r&&A[0]!==B[0])continue;const k=(l,r,g)=>[l,Q(A[0]===B[0]?g:A[1]+(B[1]-A[1])*(l-A[0])/(B[0]-A[0]))],a=k(l,r,A[1]),b=k(r,l,B[1]),key=[a.join(','),b.join(',')].sort().join(':');if(seen.has(key)||Math.hypot(a[0]-b[0],a[1]-b[1])<E)continue;seen.add(key);cuts.push(line(a,b,'CUT'));}
 const cv={id:'section-A-A',title:'قطاع تقريبي من شبكة STEP',cuts,items:[line([0,zmin],[len,zmin],'ROOM'),...cuts,dim([0,zmin],[len,zmin],-125)],bounds:[0,zmin,len,zmax]};
 const pages=[header,pv,draw('front','واجهة هندسة STEP',front),draw('side','جانب هندسة STEP',side),cv].map(v=>({id:v.id,views:[v],notes:['إسقاط من هندسة STEP المحوّلة. للمراجعة، مش للتصنيع.']}));return {pages,section:spec,warnings:[{blocking:true,detail:'القطاع مبني على شبكة الموديل، مش دقة البنية الهندسية الأصلية.'}]};
}
host.MihwarShopInputs=Object.freeze({plannedKitchen,stepInput,stepBuild});
})(globalThis);
