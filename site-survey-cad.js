/* Read-only surveyed geometry. CAD entities are references, not cut or construction geometry. */
((host) => {
 'use strict';
 const kinds = Object.freeze({
  door:{id:'DOOR',ar:'فتحة باب',aci:30,color:'#a65c14'}, window:{id:'WINDOW',ar:'فتحة شباك',aci:150,color:'#206c95'},
  socket:{id:'POWER',ar:'فيشة',aci:200,color:'#7e378a'}, ac:{id:'AC',ar:'تكييف',aci:130,color:'#13727c'},
  gypsum:{id:'BULKHEAD',ar:'جبس ساقط',aci:200,color:'#6544af'}, skirting:{id:'SKIRTING',ar:'نعلة / وزرة',aci:90,color:'#356737'},
  none:{id:'NO_POWER',ar:'بدون كهرباء (مسجّل)',aci:7,color:'#394c46'}
 });
 const xy = (x,y) => ({x,y});
 const clean = (v) => Object.is(v,-0) ? 0 : v;
 const number = (v) => String(clean(v));
 const dim = (v) => Number(v.toFixed(2));
 const layer = (t) => 'SVY_'+kinds[t].id;
 function model(room, features) {
  const p = room.p, h = room.h;
  const signed = Math.sign(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a.x*b.y-b.x*a.y;},0));
  const walls = p.map((a,i)=>{
   const b=p[(i+1)%p.length],len=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
   return {a,b,len,at:(u,d=0)=>xy(a.x+ux*u-uy*d*signed,a.y+uy*u+ux*d*signed),marks:[]};
  });
  features.forEach((r,i)=>{
   const opening=r.t==='door'||r.t==='window';
   walls[r.wall].marks.push({...r,id:'S'+(i+1),opening,top:r.t==='none'?undefined:r.t==='gypsum'?h:r.bottom+r.height});
  });
  return {p,h,walls,x:Math.min(...p.map(a=>a.x)),y:Math.min(...p.map(a=>a.y)),
   maxX:Math.max(...p.map(a=>a.x)),maxY:Math.max(...p.map(a=>a.y))};
 }
 function entities(m) {
  const out=[], line=(l,a,b)=>out.push({type:'LINE',l,a,b}),text=(l,a,value,size)=>out.push({type:'TEXT',l,a,value,size});
  const lines=(l,p)=>p.forEach((a,i)=>line(l,a,p[(i+1)%p.length]));
  const rect=(l,x,y,w,h)=>lines(l,[xy(x,y),xy(x+w,y),xy(x+w,y+h),xy(x,y+h)]);
  const label=(x,y,t,s=125)=>text('SVY_LABELS',xy(x,y),t,s);
  label(m.x,m.maxY+850,'MIHWAR | SITE SURVEY REFERENCE',190);
  label(m.x,m.maxY+540,'PLAN - EXACT SURVEY XY / MILLIMETRES',150);
  label(m.x,m.maxY+300,'Opening marks only: no thickness, swing or clearances inferred.');
  label(m.x,m.maxY+95,'Unrecorded services are unknown. Not for fabrication.');
  for (const [i,w] of m.walls.entries()) {
   line('SVY_PLAN_WALLS',w.a,w.b);
   const lead=w.at(w.len/2),tag=w.at(w.len/2,-190);
   line('SVY_LABELS',lead,tag);
   label(tag.x,tag.y,`W${i+1}`);
   for(const r of w.marks) {
    if(r.t==='none')continue;
    const l=layer(r.t);
    // Openings use exact baseline segments; 1 mm in existing STEP is a marker, not surveyed depth.
    if(r.opening)line(l,w.at(r.offset),w.at(r.offset+r.width));
    else lines(l,[w.at(r.offset),w.at(r.offset+r.width),w.at(r.offset+r.width,r.depth),w.at(r.offset,r.depth)]);
   }
  }
  let top=m.y-1300;
  for (const [i,w] of m.walls.entries()) {
   const y=top-m.h, x=m.x, sx=x+w.len+450;
   label(x,top+230,`W${i+1} ELEVATION | ${dim(w.len)} x ${number(m.h)} mm`,150);
   rect('SVY_ELEVATION_WALLS',x,y,w.len,m.h);
   label(x,y-260,`P${i+1} / offset 0`,105);
   label(x+w.len,y-260,`P${(i+1)%m.walls.length+1}`,105);
   label(sx,top+230,'RECORDED FEATURES | ALL MEASUREMENTS IN mm',140);
   label(sx,top,'Offset measured from the start corner. Z measured from the floor.',110);
   if(!w.marks.length)label(sx,top-205,'No features recorded (not a clearance check).',110);
   for(const [k,r] of w.marks.entries()) {
    const l=layer(r.t), t=top-205-k*190;
    if(r.t==='none'){text(l,xy(sx,t),`${r.id} NO POWER - RECORDED FOR THIS WALL`,110);continue;}
    rect(l,x+r.offset,y+r.bottom,r.width,r.top-r.bottom);
    // IDs inside feature outlines may overlap for close/stacked field conditions. Keep IDs and exact positions in schedule.
    text(l,xy(sx,t),`${r.id} ${kinds[r.t].id} | Offset=${number(r.offset)} W=${number(r.width)} Z=${number(r.bottom)}-${number(r.top)}${r.opening?'':` D=${number(r.depth)}`}`,110);
   }
   top -= Math.max(m.h+650,490+w.marks.length*190)+580;
  }
  return out;
 }
 function dxf(m) {
  const palette={0:7,SVY_PLAN_WALLS:7,SVY_ELEVATION_WALLS:7,SVY_LABELS:7};
  Object.entries(kinds).forEach(([t,k])=>{palette[layer(t)]=k.aci;});
  const out=[],add=(...v)=>out.push(...v),begin=n=>add(0,'SECTION',2,n),end=()=>add(0,'ENDSEC');
  let next=256;
  const handle=()=> (next++).toString(16).toUpperCase();
  begin('HEADER');add(9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,9,'$LUNITS',70,2,9,'$LUPREC',70,3);end();
  begin('TABLES');
  add(0,'TABLE',2,'LTYPE',5,handle(),100,'AcDbSymbolTable',70,1,0,'LTYPE',5,handle(),100,'AcDbSymbolTableRecord',100,'AcDbLinetypeTableRecord',2,'Continuous',70,0,3,'Solid line',72,65,73,0,40,0,0,'ENDTAB');
  add(0,'TABLE',2,'LAYER',5,handle(),100,'AcDbSymbolTable',70,Object.keys(palette).length);
  for(const [l,c] of Object.entries(palette))add(0,'LAYER',5,handle(),100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,l,70,0,62,c,6,'Continuous');
  add(0,'ENDTAB');end();
  begin('ENTITIES');
  for(const e of entities(m)){
   add(0,e.type,5,handle(),100,'AcDbEntity',8,e.l);
   if(e.type==='LINE')add(100,'AcDbLine',10,number(e.a.x),20,number(e.a.y),30,0,11,number(e.b.x),21,number(e.b.y),31,0);
   else add(100,'AcDbText',10,number(e.a.x),20,number(e.a.y),30,0,40,e.size,1,e.value,7,'Standard',100,'AcDbText');
  }
  end();add(0,'EOF');return out.join('\r\n')+'\r\n';
 }
 host.MihwarSurveyCad=Object.freeze({kinds,model,dxf});
})(globalThis);
