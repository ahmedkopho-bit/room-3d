/* Read-only comparison of the saved envelope and the current measured-site records. */
((host)=>{'use strict';
 const physical=new Set(['door','window','column','obstacle','skirting','gypsum','ac']);
 const services=new Set(['socket','plumbing']);
 const E=1e-7;
 const required=Object.freeze({
  applianceDishwasher:'راجع دليل الموديل لفتح الباب، ومساحة الخدمة، والكهرباء وتغذية المياه والصرف.',
  applianceHood:'راجع دليل الموديل لمسافة التركيب من سطح الطبخ، والتثبيت، والكهرباء، ونوع التهوية أو مسار الطرد.',
  applianceMicrowave:'راجع دليل الموديل لنوع التركيب، وفراغات التهوية، وفتح الباب، والكهرباء.'
 });
 function compare(unit,{wall,ceiling,marks,boxes,site}){
  if(!Object.hasOwn(required,unit?.t)||!Number.isFinite(wall?.len)||!Number.isFinite(ceiling)||!Array.isArray(marks)||!Array.isArray(boxes)||!boxes.length||typeof site?.hits!=='function')return null;
  const start=unit.o,end=unit.o+unit.w,bottom=unit.b,top=unit.b+unit.h;
  const hit=new Set(boxes.flatMap(box=>site.hits(marks,box)));
  const obstructions=marks.filter(m=>hit.has(m)&&physical.has(m.t));
  const sameWall=marks.filter(m=>m.wall===unit.wall),serviceRecords=sameWall.filter(m=>services.has(m.t));
  const within=m=>Math.min(end,m.offset+m.width)-Math.max(start,m.offset)>E;
  const relevantService=marks.filter(m=>services.has(m.t)&&(hit.has(m)||m.wall===unit.wall&&within(m))).map(m=>({mark:m,touches:hit.has(m)}));
  return {start,end,bottom,top,rear:unit.inset,wallRemainder:wall.len-end,ceilingRemainder:ceiling-top,hasSite:marks.length>0,
   obstructions,relevantService,otherSameWall:serviceRecords.filter(m=>!hit.has(m)&&!within(m)).length,
   noSocketRecorded:sameWall.some(m=>m.t==='none'),required:required[unit.t]};
 }
 host.MihwarKitchenApplianceReview=Object.freeze({compare});
})(globalThis);
