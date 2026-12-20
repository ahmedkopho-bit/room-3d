(()=>{'use strict';
const FORMAT='mihwar-kitchen-layout',max=500,plain=x=>x&&typeof x==='object'&&!Array.isArray(x),bounded=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,whole=(x,a,b)=>Number.isInteger(x)&&bounded(x,a,b);
const fail=t=>{throw Error(t);};
function cfg({q,Room,M,groups,ranges,definition}){
 const categories=new Map(Object.entries(groups).flatMap(([g,ids])=>ids.map(id=>[id,g]))),sheets=new Set(Array.from(q('pilotSheetSize').options,o=>o.value));
 const coord=x=>bounded(x,-12000,12000);
 const record=(room,units,view)=>({format:FORMAT,version:room.survey||!Number.isInteger(room.height)||room.points.some(p=>p.some(x=>x<0))?2:1,unitsOfMeasure:'mm',room,units:units.map(({id,stock,w,d,h,x,z,y,yaw})=>({id,stock,w,d,h,x,z,y,yaw})),view});
 function read(doc){
  if(!plain(doc)||doc.format!==FORMAT||![1,2].includes(doc.version)||doc.unitsOfMeasure!=='mm')fail('اختار ملف بلان محفوظ من محور بالإصدار المدعوم.');
  const r=doc.room;if(!plain(r)||!Array.isArray(r.points)||!Array.isArray(r.columns)||r.points.length>24||r.columns.length>12||r.points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(coord))||r.columns.some(c=>!plain(c)||![c.x,c.z,c.fx,c.fz,c.y].every(coord)))fail('إحداثيات البلان أو الأعمدة مش صالحة.');
  const room=Room.validate(r.points.map(([x,z])=>[x,z]),r.height,r.columns.map(({x,z,fx,fz,y})=>({x,z,fx,fz,y})));
  if(r.survey){if(doc.version!==2)fail('الملف لا يدعم سجل رفع المقاس ده.');const s=window.MihwarSite.read(r.survey);if(!window.MihwarSite.matches(s,room.points.map(([x,y])=>({x,y})),room.height))fail('رفع المقاس لا يطابق محيط البلان أو الارتفاع.');room.survey=s;}
  else if(doc.version===1&&(!Number.isInteger(r.height)||r.points.some(p=>p.some(x=>x<0))))fail('صيغة ملف البلان القديم لا تدعم المقاسات دي.');
  if(!Array.isArray(doc.units)||doc.units.length>max)fail(`القائمة لازم تكون فيها ${max} وحدة أو أقل.`);
  const nums=new Set(),units=[];
  for(const [i,o] of doc.units.entries()){
   if(!plain(o)||!categories.has(o.stock))fail(`الوحدة ${i+1}: القالب مش موجود في كتالوج المراجعة الحالي.`);
   const match=typeof o.id==='string'&&o.id.match(/^([BU]\d{1,2})-(\d{2,6})$/),num=match?Number(match[2]):0;
   if(!match||match[1]!==o.stock.slice(3)||num<1||num>900000||nums.has(num))fail(`الوحدة ${i+1}: الرقم مكرر أو مش صالح.`);
   nums.add(num);const d=definition(o.stock),category=categories.get(o.stock),lim=ranges[o.stock]||[d.dim[0],d.dim[0]];
   if(!whole(o.w,...lim)||o.d!==d.dim[1]||o.h!==d.dim[2])fail(`الوحدة ${i+1}: أبعادها مش مطابقة للقالب الحالي.`);
   if(!coord(o.x)||!coord(o.z)||!whole(o.y,0,category==='base'?0:room.height-d.dim[2])||![0,90,180,270].includes(o.yaw))fail(`الوحدة ${i+1}: المكان أو اللفة أو ارتفاع التعليق مش صالح.`);
   const item={id:o.id,stock:o.stock,category,x:o.x,z:o.z,w:o.w,d:d.dim[1],h:d.dim[2],y:o.y,yaw:o.yaw};const msg=Room.rejects(room,item,units,M);if(msg)fail(`${o.id}: ${msg}`);units.push(item);
  }
  const a=doc.view;if(!plain(a)||!['plan','3d'].includes(a.stage)||!sheets.has(a.sheet)||typeof a.walls!=='boolean'||typeof a.allWalls!=='boolean'||typeof a.selected!=='string')fail('إعدادات العرض أو مقاس اللوح مش صالحة.');
  return {room,units,view:{stage:a.stage,sheet:a.sheet,walls:a.walls,allWalls:a.allWalls,selected:units.some(x=>x.id===a.selected)?a.selected:''}};
 }
 function save(model){const blob=new Blob([JSON.stringify(record(model.room,model.units,model.view),null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='MIHWAR-KITCHEN-LAYOUT.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
 return Object.freeze({read,record,save});
}
window.MihwarLayoutProject=Object.freeze({configure:cfg});
})();
