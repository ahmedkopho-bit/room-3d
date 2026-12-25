/* Survey CAD exports. XY is plan, +Z is up. Baseline is the measured inside face. */
((host)=>{'use strict';
const M=host.MihwarSurveyModel,Site=host.MihwarSite,E=1e-6;
const escape=s=>String(s).replace(/'/g,"''").replace(/[^ -~]/g,'_');
const n=v=>String(Object.is(v,-0)?0:M.round(v));
const range=(a,b,v)=>v>=a-E&&v<=b+E;
function wallShapes(d){if(d.parked?.length)throw Error('راجع مواقع العناصر المحتفظ بها قبل التصدير.');const ws=M.walls(d),T=d.thickness;
 const outer=ws.map((w,i)=>{const prev=ws[(i+ws.length-1)%ws.length],a=prev.at(prev.len,-T),b=w.at(0,-T),det=M.cross(prev.u,w.u);
  if(Math.abs(det)<.005)throw Error(`${w.id}: الزاوية حادة جدًا لسمك الحيطة الحالي.`);
  const q=M.dot(M.minus(b,a),{x:w.u.y,y:-w.u.x})/det, p=M.pt(a.x+q*prev.u.x,a.y+q*prev.u.y);
  if(M.dist(w.a,p)>T*12)throw Error(`${w.id}: السمك عند الركن الحاد كبير جدًا؛ صحّح الزاوية أو استعمل مخططًا مؤكدًا.`);return p;});
 const on=(a,b,p)=>Math.abs(M.cross(M.minus(b,a),M.minus(p,a)))<E&&range(Math.min(a.x,b.x),Math.max(a.x,b.x),p.x)&&range(Math.min(a.y,b.y),Math.max(a.y,b.y),p.y);
 function intersects(a,b,c,d){const o=(p,q,r)=>M.cross(M.minus(q,p),M.minus(r,p));return (o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
 if(M.signed(d.p)*M.signed(outer)<E||outer.some((a,i)=>outer.some((c,j)=>j>i+1&&!(i===0&&j===outer.length-1)&&intersects(a,outer[(i+1)%outer.length],c,outer[(j+1)%outer.length]))))throw Error('سمك الحوائط يتداخل عند الشطرة. قلّل السمك أو راجع البلان.');
 for (let i=0;i<outer.length;i++)for(let j=0;j<d.p.length;j++)if(intersects(outer[i],outer[(i+1)%outer.length],d.p[j],d.p[(j+1)%d.p.length]))throw Error('سمك الحوائط يتداخل مع الوجه الداخلي عند ركن ضيق.');
 return ws.map((w,i)=>{const a=outer[i], b=outer[(i+1)%outer.length],left=M.dot(M.minus(a,w.a),w.u),right=M.dot(M.minus(b,w.a),w.u), holes=d.items.filter(f=>f.wallId===w.id&&M.opening(f.t));
  if(right-left<E)throw Error(`${w.id}: سمك الحائط متداخل عند الركنين.`);
  for(const f of holes)if(f.offset<=Math.max(left,0)+E||f.offset+f.width>=Math.min(right,w.len)-E)throw Error(`${f.id} · ${w.id}: الفتحة تصطدم بوصلة الركن عند سمك الحائط ده.`);
  if(holes.some(f=>f.bottom<=E&&f.bottom+f.height>=d.h-E))throw Error(`${w.id}: فتحة ممتدة من الأرض للسقف تفصل الحيطة؛ ارفع عتب الفتحة أو راجع الارتفاع.`);
  return {...w,outerA:a,outerB:b,holes,left,right}; });
}
function wallSolid(w,d){const X=[...new Set([0,w.len,...w.holes.flatMap(f=>[f.offset,f.offset+f.width])])].sort((a,b)=>a-b),Z=[...new Set([0,d.h,...w.holes.flatMap(f=>[f.bottom,f.bottom+f.height])])].sort((a,b)=>a-b);
 const N=X.length-1,K=Z.length-1, removed=(i,k)=>i>=0&&i<N&&k>=0&&k<K?w.holes.find(f=>range(f.offset,f.offset+f.width,(X[i]+X[i+1])/2)&&range(f.bottom,f.bottom+f.height,(Z[k]+Z[k+1])/2)):undefined;
 const valid=(i,k)=>i>=0&&i<N&&k>=0&&k<K&&!removed(i,k);
 const v=(i,j,k)=>{const p=j===0?w.at(X[i]):i===0?w.outerA:i===N?w.outerB:w.at(X[i],-d.thickness);return [p.x,p.y,Z[k]];};
 const fs=[],name=f=>f?`${f.id}_${f.t.toUpperCase()}_${w.id}`:'';
 const flip=M.signed(d.p)>0; // Local [along, outside, up] is left-handed in CCW surveys.
 const face=(q,adj)=>fs.push({verts:flip?q.reverse():q,name:name(adj)});
 for(let i=0;i<N;i++)for(let k=0;k<K;k++)if(valid(i,k)){
  const a=v(i,0,k),b=v(i+1,0,k),c=v(i+1,1,k),e=v(i,1,k),A=v(i,0,k+1),B=v(i+1,0,k+1),C=v(i+1,1,k+1),F=v(i,1,k+1);
  face([a,b,B,A]);face([e,F,C,c]);
  if(!valid(i-1,k))face([a,A,F,e],removed(i-1,k));
  if(!valid(i+1,k))face([b,c,C,B],removed(i+1,k));
  if(!valid(i,k-1))face([a,e,c,b],removed(i,k-1));
  if(!valid(i,k+1))face([A,B,C,F],removed(i,k+1));
 }return {name:'WALL_'+w.id,faces:fs};
}
function slab(d,z,id){const p=M.signed(d.p)>0?d.p:d.p.slice().reverse(),lo=p.map(q=>[q.x,q.y,z]),hi=p.map(q=>[q.x,q.y,z+d.slab]);return {name:id,faces:[{verts:lo.slice().reverse()},{verts:hi},...lo.map((a,i)=>{const j=(i+1)%lo.length;return {verts:[a,lo[j],hi[j],hi[i]]};})]};}
function siteSolid(d,f,w){const inset=f.inset||0,A=[w.at(f.offset,inset),w.at(f.offset+f.width,inset),w.at(f.offset+f.width,inset+f.depth),w.at(f.offset,inset+f.depth)];const p=M.signed(A)>0?A:A.reverse(),lo=p.map(q=>[q.x,q.y,f.bottom]),hi=p.map(q=>[q.x,q.y,f.bottom+f.height]);return {name:'SITE_'+f.t.toUpperCase()+'_'+f.id,faces:[{verts:lo.slice().reverse()},{verts:hi},...lo.map((a,i)=>{const j=(i+1)%lo.length;return {verts:[a,lo[j],hi[j],hi[i]]};})]};}
function step(d,label,ws=wallShapes(d)){
 const bodies=ws.map(w=>wallSolid(w,d));for(const f of d.items)if(M.offsetKind(f.t))bodies.push(siteSolid(d,f,ws.find(w=>w.id===f.wallId)));if(d.floor)bodies.push(slab(d,-d.slab,'FLOOR'));if(d.ceiling)bodies.push(slab(d,d.h,'CEILING'));
 let counter=0;const lines=[],put=s=>{lines.push(`#${++counter}=${s};`);return '#'+counter;},between=(a,b)=>b.map((x,k)=>x-a[k]),mul=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=v=>Math.hypot(...v),unit=v=>v.map(x=>x/len(v)),fmt=v=>{const s=v.toFixed(9).replace(/0+$/,'');return s==='-0.'?'0.':s;};
 const cp=p=>put(`CARTESIAN_POINT('',(${p.map(fmt).join(',')}))`),dir=v=>put(`DIRECTION('',(${v.map(fmt).join(',')}))`),axis=(p,u,v)=>put(`AXIS2_PLACEMENT_3D('',${cp(p)},${dir(u)},${dir(v)})`);
 function body(b){const verts=new Map(),edges=new Map();let idx=0;
  function vert(v){const k=v.map(fmt).join('/');if(!verts.has(k)){const raw=cp(v);verts.set(k,{idx:idx++,id:put(`VERTEX_POINT('',${raw})`),raw,v});}return verts.get(k);}
  function edge(a,b){const from=a.idx<b.idx?a:b,to=from===a?b:a,k=`${from.idx}/${to.idx}`;
   if(!edges.has(k)){const v=between(from.v,to.v),line=put(`LINE('',${from.raw},${put(`VECTOR('',${dir(unit(v))},${fmt(len(v))})`)})`);edges.set(k,put(`EDGE_CURVE('',${from.id},${to.id},${line},.T.)`));}
   return put(`ORIENTED_EDGE('',*,*,${edges.get(k)},${from===a?'.T.':'.F.'})`);
  }
  const faceRefs=b.faces.map(({verts:points,name=''})=>{const vs=points.map(vert),o=vs.map((a,i)=>edge(a,vs[(i+1)%vs.length])),loop=put(`EDGE_LOOP('',(${o.join(',')}))`),bound=put(`FACE_OUTER_BOUND('',${loop},.T.)`);
   const a=points[0],u=unit(between(a,points[1])),N=[0,0,0];points.forEach((p,i)=>mul(between(a,p),between(a,points[(i+1)%points.length])).forEach((v,k)=>N[k]+=v));
   const plane=put(`PLANE('',${axis(a,unit(N),u)})`);return put(`ADVANCED_FACE('${name}',(${bound}),${plane},.T.)`);});
  return put(`MANIFOLD_SOLID_BREP('${b.name}',${put(`CLOSED_SHELL('',(${faceRefs.join(',')}))`)})`);
 }
 const ids=bodies.map(body),l=put('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'),a=put('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'),s=put('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
 const e=put(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),${l},'distance_accuracy_value','')`),ctx=put(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${e}))GLOBAL_UNIT_ASSIGNED_CONTEXT((${l},${a},${s}))REPRESENTATION_CONTEXT('',''))`);
 const app=put("APPLICATION_CONTEXT('automotive design')");put(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${app})`);
 const pc=put(`PRODUCT_CONTEXT('',${app},'mechanical')`),p=put(`PRODUCT('${escape(label)}','MIHWAR ROOM SURVEY','XY plan / Z up; millimetres',(${pc}))`),f=put(`PRODUCT_DEFINITION_FORMATION('','',${p})`),pd=put(`PRODUCT_DEFINITION_CONTEXT('part definition',${app},'design')`),def=put(`PRODUCT_DEFINITION('design','',${f},${pd})`),sh=put(`PRODUCT_DEFINITION_SHAPE('','',${def})`);
 const ax=axis([0,0,0],[0,0,1],[1,0,0]),bare=put(`SHAPE_REPRESENTATION('',(${ax}),${ctx})`),bra=put(`ADVANCED_BREP_SHAPE_REPRESENTATION('',(${[ax,...ids].join(',')}),${ctx})`);put(`SHAPE_DEFINITION_REPRESENTATION(${sh},${bare})`);put(`SHAPE_REPRESENTATION_RELATIONSHIP('','',${bare},${bra})`);
 return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('Mihwar measured room: named solid walls and opening faces'),'2;1');\nFILE_NAME('${escape(label)}.step','${new Date().toISOString().slice(0,19)}',('Mihwar'),(''),'Mihwar','Mihwar','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n${lines.join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
}
function dxf(d,ws=wallShapes(d)){
 const layers={0:7,FLOOR_OUTLINE:8,WALL_THICKNESS:7,OPENINGS:30,DIMENSIONS:2,WALL_NAMES:4,ELEVATIONS:7,SITE_FEATURES:6};
 const out=[],add=(...v)=>out.push(...v),begin=s=>add(0,'SECTION',2,s),end=()=>add(0,'ENDSEC');let h=256;const handle=()=> (++h).toString(16).toUpperCase();
 const entity=(type,l)=>add(0,type,5,handle(),100,'AcDbEntity',8,l);
 const line=(l,a,b)=>{entity('LINE',l);add(100,'AcDbLine',10,n(a.x),20,n(a.y),30,0,11,n(b.x),21,n(b.y),31,0);};
 const poly=(l,p)=>{entity('LWPOLYLINE',l);add(100,'AcDbPolyline',90,p.length,70,1);for(const q of p)add(10,n(q.x),20,n(q.y));};
 const text=(l,p,s,size=115)=>{entity('TEXT',l);add(100,'AcDbText',10,n(p.x),20,n(p.y),30,0,40,size,1,s,7,'STANDARD',100,'AcDbText');};
 const box=(l,p,w,h)=>poly(l,[p,M.pt(p.x+w,p.y),M.pt(p.x+w,p.y+h),M.pt(p.x,p.y+h)]);
 begin('HEADER');add(9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,9,'$LUNITS',70,2,9,'$LUPREC',70,3);end();
 begin('TABLES');add(0,'TABLE',2,'LTYPE',5,handle(),100,'AcDbSymbolTable',70,1,0,'LTYPE',5,handle(),100,'AcDbSymbolTableRecord',100,'AcDbLinetypeTableRecord',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,0,0,'ENDTAB');
 add(0,'TABLE',2,'LAYER',5,handle(),100,'AcDbSymbolTable',70,Object.keys(layers).length);for(const [l,c] of Object.entries(layers))add(0,'LAYER',5,handle(),100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,l,70,0,62,c,6,'CONTINUOUS');add(0,'ENDTAB');end();begin('ENTITIES');
 poly('FLOOR_OUTLINE',d.p);const maxY=Math.max(...d.p.map(p=>p.y)),minY=Math.min(...d.p.map(p=>p.y)),minX=Math.min(...d.p.map(p=>p.x));
 text('WALL_NAMES',M.pt(minX,maxY+920),'MIHWAR | SURVEY PLAN (XY), ELEVATIONS BELOW | MM',190);
 text('DIMENSIONS',M.pt(minX,maxY+660),`Internal area ${n(Math.abs(M.signed(d.p))/1e6)} m2 | thickness ${n(d.thickness)} mm`,125);
 text('OPENINGS',M.pt(minX,maxY+440),'PLAN: doors and windows projected. See elevations for sill and head.',115);
 for(const w of ws){const outer=x=>x<=E?w.outerA:x>=w.len-E?w.outerB:w.at(x,-d.thickness),holePlan=w.holes.map(f=>[f.offset,f.offset+f.width]).sort((a,b)=>a[0]-b[0]),runs=[];
  for(const r of holePlan){const last=runs.at(-1);if(last&&r[0]<=last[1]+E)last[1]=Math.max(last[1],r[1]);else runs.push(r.slice());}
  let cur=0;for(const [left,right] of [...runs,[w.len,w.len]]){if(left-cur>E)poly('WALL_THICKNESS',[w.at(cur),w.at(left),outer(left),outer(cur)]);cur=right;}
  text('WALL_NAMES',w.at(w.len/2,210),w.id);const p=w.at(0,-d.thickness-220),q=w.at(w.len,-d.thickness-220);line('DIMENSIONS',p,q);line('DIMENSIONS',w.a,p);line('DIMENSIONS',w.b,q);text('DIMENSIONS',w.at(w.len/2,-d.thickness-365),`${w.id} ${n(w.len)} mm`,100);
  for(const f of d.items.filter(f=>f.wallId===w.id&&f.t!=='none')){const x=f.offset,y=x+f.width,o=M.opening(f.t),depth=o?-d.thickness:f.depth,inset=f.inset||0;poly(o?'OPENINGS':'SITE_FEATURES',[w.at(x,inset),w.at(y,inset),w.at(y,inset+depth),w.at(x,inset+depth)]);}
 }
 let top=minY-1050;
 for(const w of ws){const y=top-d.h, x=minX, p=M.pt(x,y);text('WALL_NAMES',M.pt(x,top+165),`${w.id} ELEVATION | ${n(w.len)} x ${n(d.h)} mm`,150);box('ELEVATIONS',p,w.len,d.h);
  let k=0;for(const f of d.items.filter(f=>f.wallId===w.id)){
   const o=M.opening(f.t),l=o?'OPENINGS':'SITE_FEATURES';if(f.t==='none'){text(l,M.pt(x+w.len+200,top-170*k++),`${f.id} NO POWER`);continue;}
   const A=f.t==='gypsum'?d.h-f.bottom:f.height;box(l,M.pt(x+f.offset,y+f.bottom),f.width,A);text(l,M.pt(x+w.len+200,top-170*k++),`${f.id} ${f.t.toUpperCase()} | off ${n(f.offset)} | ${n(f.width)} x ${n(A)} | sill ${n(f.bottom)}`);
  }top-=Math.max(d.h,k*170)+830;
 }
 end();add(0,'EOF');return out.join('\r\n')+'\r\n';
}
host.MihwarSurveyExports=Object.freeze({wallShapes,step,dxf});
})(globalThis);
