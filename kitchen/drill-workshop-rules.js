(()=>{'use strict';
 const D=window.KitchenDrill,A=window.KitchenDrillAuto,X=window.KitchenStepDrillExt;
 const revision='ahmed-dwg-r3',pairedRevision='ahmed-dwg-r2',legacyRevision='ahmed-dwg-r1';
 const baseEvidence=window.KitchenWorkshopEvidenceData;let E=baseEvidence;
 const R=n=>Math.round(n*10000)/10000;
 const defaults=Object.freeze({K3CB2:Object.freeze({revision,camEnd:34,camOffset:19,dowelOffset:19,datum:'back',camFace:'bottom'}),K3CB3:Object.freeze({revision,end:100,cupEdge:22,fixEdge:32,fixHalfPitch:23,plateSetback:38,plateHalfPitch:16})});
 const range=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
 const supports=id=>!!defaults[id]||X?.supported(id), defaultFor=id=>defaults[id]||(X?.supported(id)?X.defaults:null);
 function settings(id,x){if(X?.supported(id))return X.check(x);if(!defaults[id]||!x||![revision,pairedRevision,legacyRevision].includes(x.revision))throw Error('مراجعة قاعدة التخريم غير معروفة.');
  if(id==='K3CB2'){
   if(!range(x.camEnd,15,100)||!range(x.camOffset,8,180)||!range(x.dowelOffset,5,180)||!['back','front'].includes(x.datum)||!['top','bottom'].includes(x.camFace))throw Error('راجع أبعاد الكامة والبنز، والمرجع والوجه.');return {revision:x.revision,camEnd:R(x.camEnd),camOffset:R(x.camOffset),dowelOffset:R(x.dowelOffset),datum:x.datum,camFace:x.camFace};
  }
  if(!range(x.end,35,500)||!range(x.cupEdge,18,50)||!range(x.fixEdge,3,65)||!range(x.fixHalfPitch,10,50))throw Error('راجع مسافة المفصلتين من الطرف ومرجع التثبيت.');if(x.revision!==legacyRevision&&(!range(x.plateSetback,8,100)||!range(x.plateHalfPitch,6,45)))throw Error('راجع حافة قاعدة المفصلة وتباعد فتحاتها.');
  return {revision:x.revision,end:R(x.end),cupEdge:R(x.cupEdge),fixEdge:R(x.fixEdge),fixHalfPitch:R(x.fixHalfPitch),...(x.revision!==legacyRevision?{plateSetback:R(x.plateSetback),plateHalfPitch:R(x.plateHalfPitch)}:{})};
 }
 function clean(raw){if(raw===undefined)return null;if(!raw||raw.schema!==1||typeof raw.units!=='object'||!raw.units||Object.keys(raw.units).some(k=>!supports(k)))throw Error('ملف قاعدة تخريم الورشة غير صالح.');return {schema:1,units:Object.fromEntries(Object.entries(raw.units).map(([k,v])=>[k,settings(k,v)]))};}
 function plus(ops,side,u,v,diam,depth,label,source='',pair=''){ops.push({id:'H'+(ops.length+1),side,u:R(u),v:R(v),diam,depth,label,source,pair});}
 function check(p,op){const d=D.dims(p,op.side),r=op.diam/2;return op.u-r>=.25&&op.u+r<=d.w-.25&&op.v-r>=.25&&op.v+r<=d.l-.25&&(op.depth===null||op.depth<=d.t-.25);}
 function contained(part,ops){if(ops.some(o=>!check(part,o)))throw Error('حدود القطعة أو عمقها لا يناسب الأبعاد دي.');for(let i=0;i<ops.length;i++)for(let j=i+1;j<ops.length;j++){const a=ops[i],b=ops[j];if(a.side===b.side&&Math.hypot(a.u-b.u,a.v-b.v)<(a.diam+b.diam)/2+.01)throw Error('فيه عمليتين متداخلتين على نفس الوجه.');}}
 function railOnly(def,m,config){
  const ref=E.rail70, get=id=>def.parts.find(p=>p.id===id), sides=['R11P1','R11P2'].map(get), rules=window.KitchenB2Rules.projectProfile(m), groove=m.reviewProfiles?.b2Workshop||rules.defaults;
  return ['R17P1','R17P2'].map((id,index)=>{
   const p=get(id),name=index?'المراية الخلفية':'المراية الأمامية',notes=[],ops=[],camOnly=!!index&&config.revision===revision;
   if(!p||sides.some(s=>!s)||p.size[2]!==18||sides.some(s=>s.size[0]!==18)||p.yaw!==0||p.poly||p.holes?.length||p.round?.length)return {id,name,p,ops,blocked:true,notes:['القاعدة لقطعة مستطيلة 18 مم مع الجنبين.']};
   const joined=sides.map(s=>A.contact(p,s));if(!joined[0]||!joined[1]||joined.some((x,i)=>x.faces[0]!==['left','right'][i]||x.faces[1]!==['right','left'][i]||Math.abs(x.to[1]-x.from[1]-p.size[1])>.001||Math.abs(x.to[2]-x.from[2]-18)>.001))return {id,name,p,ops,blocked:true,notes:['الاتصال على طرفي المراية غير مطابق للنموذج.']};
   const [len,w,t]=p.size,near=config.datum==='back'?config.dowelOffset:w-config.dowelOffset,far=config.datum==='back'?w-config.camOffset:config.camOffset;
   if((!camOnly&&near===far)||len<2*config.camEnd+15.5)return {id,name,p,ops,blocked:true,notes:['المسافات المختارة ما تسيبش مادة كفاية للثقوب.']};
   for(const u of [config.camEnd,len-config.camEnd])plus(ops,config.camFace,u,far,ref.camDia,ref.camDepth,'CAM POCKET');
   for(const side of ['left','right']){if(!camOnly)plus(ops,side,near,t/2,ref.dowelDia,ref.dowelDepth,'DOWEL EDGE');plus(ops,side,far,t/2,ref.entryDia,null,'CAM ENTRY JOINS POCKET');}
   try{contained(p,ops);}catch(e){return {id,name,p,ops:[],blocked:true,notes:[e.message]};}
   let blocked=false;
   if(p.drill?.length){notes.push('القطعة عليها تخريم محفوظ سابقًا. لا نخلط النمطين أو نصدرهما فوق بعض.');blocked=true;}
   if(index&&groove){const a=groove.grooveSetback,b=a+groove.grooveWidth;const cross=[...ops].some(o=>{const z=o.side==='top'||o.side==='bottom'?o.v:o.u;return z+o.diam/2>a&&z-o.diam/2<b;});if(cross){notes.push('الفريزة الخلفية تتقاطع مع غلاف تخريم المراية في المسقط. مفيش DXF للقطعة لحد مراجعة المجرى والوجه.');blocked=true;}}
   if(w!==70)notes.push('عرض المراية مختلف عن 70 مم. اتعاد تموضع المراكز من الحواف، وده تكييف للمراجعة.');
   if(camOnly){notes.unshift('حسب تعليمات الورشة: أليتة فقط، من غير كويلة. فريزة الظهر تفضل زي إعدادات المشروع.');if(groove&&(groove.grooveSetback!==14||groove.grooveWidth!==8))notes.push('مقاس الفريزة في المشروع مختلف عن مرجع 8 مم من مسافة 14؛ راجع التعديل المقصود.');}
   if(!index)notes.push('خلع المقبض موضح بالمقطع وليس مجسمًا في هذه المعاينة. راجع الخلع والخامة والقطعة المقابلة قبل التنفيذ.');
   notes.push('مدخل Ø10 ينتهي عند جيب الكامة في الرسم؛ عمق حفره النهائي مش مؤكد. القاعدة تولّد المراية فقط، مش الجنب المقابل أو المجر.');
   return {id,name,p,ops,notes,blocked,camOnly};
  });
 }
 function world(p,op){return D.point(p,op).map((x,i)=>R(x+p.at[i]));}
 function receive(mate,face,point,ops,diam,depth,label,source,pair){
  const d=D.dims(mate,face),uv=[point[d.u]-mate.at[d.u],point[d.v]-mate.at[d.v]];
  if(Math.abs(point[d.n]-(mate.at[d.n]+d.h*d.t))>.001)throw Error('محور الطرف ليس على سطح القطعة المقابلة.');
  plus(ops,face,...uv,diam,depth,label,source,pair);const q=ops.at(-1);
  if(world(mate,q).some((x,i)=>Math.abs(x-point[i])>.001))throw Error('مراكز الطرف والوجه غير متطابقة.');
 }
 const bad=p=>!p||p.yaw!==0||p.poly||p.holes?.length||p.round?.length||p.drill?.length;
 const fail=(g,msg)=>g.notes.push(msg);
 function atomic(items,fn){const stages=items.map(q=>({...q,ops:q.ops.slice()}));fn(stages);for(const q of stages)contained(q.p,q.ops);items.forEach((q,i)=>q.ops=stages[i].ops);}
 function baseJoin(sidesOut,baseOut){const sides=sidesOut.map(q=>q.p),base=baseOut.p,storage=[...sidesOut,baseOut],B=E.b2Base;
  try{
   if(storage.some(q=>bad(q.p))||base.size[2]!==18||sides.some(p=>p.size[0]!==18))throw Error('وصلة القاعدة مأخوذة من مرجع 17 مم ومكيّفة لألواح مستطيلة 18 مم بلا تخريم سابق.');
   atomic(storage,objs=>{
    const b=objs[2];for(let i=0;i<2;i++){
     const side=sides[i],q=objs[i],match=A.contact(side,base),inner=['right','left'][i];
     if(!match||match.faces.join('/')!=='bottom/top'||Math.abs(match.to[0]-match.from[0]-side.size[0])>.001)throw Error('القاعدة والجنب مش متطابقين على حافة كاملة.');
     for(const z of B.joinZ){
      const zWorld=base.at[1]+z,localZ=zWorld-side.at[1],x=side.size[0]/2,cam=B.camZ.includes(z),pair='BASE-'+side.id;
      if(zWorld<match.from[1]+B.edgeDia/2+.25||zWorld>match.to[1]-B.edgeDia/2-.25)throw Error('صف القاعدة الموروث خارج منطقة التلامس.');
      plus(q.ops,'bottom',x,localZ,B.edgeDia,cam?null:B.dowelDepth,cam?'BASE CAM EDGE PASSAGE':'BASE DOWEL EDGE',B.source,pair);const edge=q.ops.at(-1);
      receive(base,'top',world(side,edge),b.ops,B.edgeDia,B.receiverDepth,'BASE RECEIVER',B.source,pair);
      if(cam)plus(q.ops,inner,localZ,B.camOffset,B.camDia,B.camDepth,'BASE CAM POCKET',B.source,pair);
     }
    }
   });
   fail(baseOut,'أربع مراكز استقبال لكل جنب، 76 / 108 / 492 / 524 من طرف عمق القاعدة. Ø8 × 10 مم. المرجع B2 الأصلي 17 مم؛ محور السمك هنا 9 للوح 18 مم.');
   for(const q of sidesOut)fail(q,'وصلة القاعدة: أربع فتحات من أسفل وتخريمتا كامة من الداخل. تم توسيط محاور السمك للوح 18 مم؛ عمق مدخل الكامة المتقاطع غير معتمد للتصنيع.');
  }catch(e){for(const q of storage)fail(q,'وصلة القاعدة متوقفة: '+e.message);}
  for(const q of storage)if(!q.ops.length)q.blocked=true;
 }
 function coverage(def,id,name,reason,state='pending'){return {id,name,p:def.parts.find(q=>q.id===id),ops:[],notes:[reason],blocked:true,state};}
 function drawers(def){
  const get=id=>def.parts.find(p=>p.id===id),X=E.b2Drawer,out=[];
  for(let k=0;k<3;k++){
   const n=3-k,ids=[`R14P${k*2+1}`,`R14P${k*2+2}`,`R15P${k*2+1}`,`R15P${k*2+2}`],labels=['جنب شمال','جنب يمين','وش علبة','ظهر علبة'];
   const qs=ids.map((id,i)=>({id,name:`درج ${n} · ${labels[i]}`,p:get(id),ops:[],notes:[],blocked:false}));out.push(...qs);
   try{
    if(qs.some(q=>bad(q.p))||qs.some((q,i)=>![17,18].includes(q.p.size[i<2?0:1])))throw Error('الصندوق مش بالتركيب المستطيل 17/18 مم أو عليه تخريم سابق.');
    atomic(qs,a=>{for(let i=0;i<2;i++)for(let j=2;j<4;j++){
     const l=a[i],r=a[j],c=A.contact(r.p,l.p),edge=['left','right'][i],receiver=['right','left'][i],P=r.p;
     if(!c||c.faces[0]!==edge||c.faces[1]!==receiver)throw Error('طرف الوش أو الظهر مش مقابل جنب الصندوق.');
     const z=P.at[1]+P.size[1]/2,ys=[P.at[2]+X.low,P.at[2]+P.size[2]-X.highFromTop];
     if(z-X.diam/2<c.from[1]+.25||z+X.diam/2>c.to[1]-.25||ys[1]-ys[0]<X.diam+.5||ys.some(y=>y-X.diam/2<c.from[2]+.25||y+X.diam/2>c.to[2]-.25))throw Error('مراكز الوصلة خارج منطقة التلامس.');
     for(const y of ys){const pair=`DRAWER-${n}-${r.id}-${l.id}`;plus(r.ops,edge,z-P.at[1],y-P.at[2],X.diam,X.endDepth,'DRAWER END EDGE',X.source,pair);receive(l.p,receiver,world(P,r.ops.at(-1)),l.ops,X.diam,X.sideDepth,'DRAWER SIDE RECEIVER',X.source,pair);}
    }});
    for(const q of qs)fail(q,'تخريم زوايا الصندوق من المرجع القديم: Ø6، عمق 20 للطرف و10 للاستقبال، محاور متطابقة. الارتفاعات 38 من أسفل و20 من أعلى الوش/الظهر. راجع مواضع المجر والملحقات منفصلة.');
   }catch(e){for(const q of qs){q.blocked=true;fail(q,e.message);}}
  }
  return out;
 }
 function coordinated(m,def,cfg){
  const old=cfg.revision===legacyRevision,rails=railOnly(def,m,cfg);if(old)return rails;
  for(const r of rails)r.notes=r.notes.map(t=>t.replace(' القاعدة تولّد المراية فقط، مش الجنب المقابل أو المجر.',' النمط لا يشمل مسامير المجر.'));
  const get=id=>def.parts.find(p=>p.id===id),base=get('R10P1'),sides=['R11P1','R11P2'].map(get),B=E.b2Base,DW=E.railReceiver;
  const sidesOut=sides.map((p,i)=>({id:p?.id||'R11P'+(i+1),name:i?'الجنب اليمين':'الجنب الشمال',p,ops:[],notes:[],blocked:false}));
  const baseOut={id:'R10P1',name:'القاعدة',p:base,ops:[],notes:[],blocked:false};
  for(const r of rails){
   const label='مقابل '+r.name;
   if(r.blocked||!r.ops.length){sidesOut.forEach(o=>fail(o,label+': لم تُضف ثقوب الوصلة المتوقفة.'));continue;}
   if(sides.some(bad)){r.blocked=true;fail(r,'لم تتولّد أي وصلة منفردة: لوح مقابل ناقص، مُشكّل، أو عليه تخريم سابق.');sidesOut.forEach(o=>fail(o,label+': تعذّر توليد اللوحين معًا.'));continue;}
   try{atomic(sidesOut,qs=>{
    for(let i=0;i<2;i++){
     const s=sides[i],q=qs[i],joint=A.contact(r.p,s),side=joint?.faces[0],inside=joint?.faces[1];
     if(!joint||side!==['left','right'][i]||inside!==['right','left'][i])throw Error('وجه الجنب المقابل غير مؤكد.');
     const bores=r.ops.filter(x=>x.side===side);if(bores.length!==(r.camOnly?1:2)||r.camOnly&&bores.some(h=>h.label!=='CAM ENTRY JOINS POCKET'))throw Error('وصفة الحرف غير مكتملة.');
     for(const h of bores)receive(s,inside,world(r.p,h),q.ops,h.diam,DW.depth,'RAIL RECEIVER',DW.source,r.id);
    }
   });r.ops=r.ops.map(x=>({...x,source:r.camOnly?E.rearCamOnly.source:E.rail70.source,pair:r.id}));
   fail(r,'محاور الحرف متطابقة مع ثقوب الجنبين المقابلين، وعمق استقبال الجنب 10 مم من رسم الدولاب.');if(r.camOnly)for(const q of sidesOut)fail(q,'مقابل المراية الخلفية: مسمار الأليتة فقط، من غير كويلة.');
   }catch(e){r.blocked=true;fail(r,e.message);sidesOut.forEach(o=>fail(o,label+': لم تتولّد وصلة ناقصة.'));}
  }
  baseJoin(sidesOut,baseOut);
  const pending=[coverage(def,'R12P1','ظهر الوحدة','المرجع القديم يبيّن ظهرًا بلا ثقوب أسطوانية. المجرى وصلة مختلفة عن التخريم.','no-bores')];
  for(let i=1;i<=3;i++){
   pending.push(coverage(def,`R13P${i}`,`واجهة الدرج ${i}`,'تخريم تثبيت الوش أو المقبض مستبعد للمرحلة الحالية بناءً على كلامك، مش شرط عشان تستخدم التحديث.','waived'));
   pending.push(coverage(def,`R16P${i}`,`قاع علبة الدرج ${i}`,'المرجع القديم يبيّن قاعًا بلا تخريم ظاهر. وصلة القاع/المجرى لا تحتاج افتراض مسامير.','no-bores'));
  }
  pending.push(coverage(def,'runner-unresolved','تثبيت المجر · الجنب وصندوق الدرج','تثبيت المجر مستبعد للمرحلة الحالية بناءً على كلامك. قسم الورشة يظل يغيّر المقاسات والخلوص، بدون ثقوب تخمينية.','waived'));
  return [...rails,...sidesOut,baseOut,...drawers(def),...pending];
 }
 function doorPlan(def,config){const ref=E.hinge2,dep=E.hinge2Depth,legacy=config.revision===legacyRevision;const doors=['R23P1','R23P2'].map((id,i)=>{
  const p=def.parts.find(x=>x.id===id),name=i?'الضلفة اليمين':'الضلفة الشمال',ops=[],notes=[];
  if(!p||p.yaw!==0||!p.name.includes('ضلف')||p.size[1]<16||p.size[1]>24||p.size[2]<220||p.size[2]>950||p.size[0]<100||p.poly||p.round?.length||p.holes?.length)return {id,name,p,ops,blocked:true,notes:['هذه قاعدة الضلفة القصيرة المستطيلة فقط، مش نموذج 6 مفصلات.']};
  const [w,,h]=p.size;if(h-2*config.end<2*config.fixHalfPitch+8)return {id,name,p,ops,blocked:true,notes:['المفصلتان قريبين جدًا من بعض في الضلفة دي.']};
  const x=v=>i?w-v:v;
  for(const y of [config.end,h-config.end]){plus(ops,'back',x(config.cupEdge),y,ref.cupDia,legacy?null:dep.cupDepth,'HINGE CUP',dep.source,id);for(const v of [-1,1])plus(ops,'back',x(config.fixEdge),y+v*config.fixHalfPitch,ref.fixDia,legacy?null:dep.fixDepth,'HINGE FIXING',dep.source,id);}
  try{contained(p,ops);}catch(e){return{id,name,p,ops:[],blocked:true,notes:[e.message]};}
  if(p.drill?.length){notes.push('فيه تخريم محفوظ على القطعة. راجعه قبل أي تصدير آلي.');}
  notes.push(legacy?'ضلفة فقط حسب مراجعة 0.60 المحفوظة؛ لإضافة القاعدة لازم تحدّث القاعدة صراحة.':'المفصلة وفتحات التثبيت من مسقط الضلفة القصيرة نفسه، على وجه الداخل. لازم قاعدة المفصلة المقابلة تكون صالحة كمان.');
  return {id,name,p,ops,notes,blocked:!!p.drill?.length};
 });
 if(legacy)return doors;
 const M=E.hinge2Receiver;
 const blocks=['R20P1','R20P2'].map((id,i)=>{
  const p=def.parts.find(x=>x.id===id),name=i?'الجنب اليمين · قاعدة المفصلة':'الجنب الشمال · قاعدة المفصلة',q={id,name,p,ops:[],notes:[],blocked:false},door=doors[i];
  const stop=(s)=>{q.notes.push(s);q.ops=[];q.blocked=true;door.notes.push('قاعدة المفصلة المقابلة متوقفة: '+s);door.blocked=true;return q;};
  if(door.blocked||!door.ops.length||!p||p.yaw!==0||p.size[0]!==18||p.poly||p.holes?.length||p.round?.length||p.drill?.length)return stop('راجع الجنب المستطيل 18 مم، والتعديلات أو الثقوب السابقة.');
  const a=door.p,nearX=i?a.at[0]+a.size[0]:a.at[0],z=p.at[1]+p.size[1];
  if(Math.abs(z-a.at[1])>3||nearX<p.at[0]-3||nearX>p.at[0]+p.size[0]+3)return stop('موضع حافة الضلفة لم يعد مقابل حافة الجنب.');
  const inside=['right','left'][i],u=p.size[1]-config.plateSetback;
  for(const h of door.ops.filter(x=>x.label==='HINGE CUP')){
   const y=a.at[2]+h.v-p.at[2];for(const k of [-1,1])plus(q.ops,inside,u,y+k*config.plateHalfPitch,M.diameter,M.depth,'HINGE PLATE RECEIVER',M.source,door.id);
  }
  try{contained(p,q.ops);}catch(e){return stop(e.message);}
  q.notes.push('قاعدة المفصلة من نفس رسم الكوفي كورنر، مراكزها متوازنة حول ارتفاع الكوب، من داخل الجنب. عمقها ظاهر في مسقط الطرف.');return q;
 });
 const shelf=def.parts.find(p=>p.id==='R22P1'),left=blocks[0].p,right=blocks[1].p,S=E.miniBarShelf32;
 const shelfOut=coverage(def,'R22P1','الرف المتحرك','طرف الرف في الرسم يقعد على حامل. ثقوب الحوامل تكون في الجنبين، لا في الرف نفسه.','no-bores');
 try{
  if([left,right,shelf].some(bad)||left.size[0]!==18||right.size[0]!==18||shelf.size[2]!==18||!shelf.name.includes('رف متحرك')||Math.abs(shelf.at[0]-left.at[0]-left.size[0])>2||Math.abs(right.at[0]-shelf.at[0]-shelf.size[0])>2)throw Error('الرف أو الجنبان مش بالتركيب المناسب.');
  atomic(blocks,qs=>{for(let i=0;i<2;i++){
   const q=qs[i],p=q.p,face=i?'left':'right';
   for(const u of [S.backSetback,p.size[1]-S.frontSetback]){
    const z=u+p.at[1];if(z<shelf.at[1]+4||z>shelf.at[1]+shelf.size[1]-4)throw Error('محور حامل خرج من مسطح الرف.');
    for(const d of S.offsets)plus(q.ops,face,u,shelf.at[2]-p.at[2]+d,S.diam,S.depth,'ADJUSTABLE SHELF PIN',S.source,'R22P1');
   }
  }});
  for(const q of blocks){q.blocked=false;fail(q,'رف متحرك: صفّان Ø5 × 10 مم، أربع مراكز في كل صف على 32. الموضع متكيّف تحت منسوب الرف من رسم الميني بار.');}
 }catch(e){fail(shelfOut,'وضع حوامل الرف على الجنبين متوقف: '+e.message);}
 const baseOut={id:'R19P1',name:'القاعدة',p:def.parts.find(p=>p.id==='R19P1'),ops:[],notes:[],blocked:false};baseJoin(blocks,baseOut);
 return [...doors,...blocks,baseOut,shelfOut,coverage(def,'R18P1','القرصة','القرصة في النموذج مش ملامسة للجنبين. اختار أو راجع وصلتها قبل التوليد.'),coverage(def,'R21P1','ظهر الوحدة','لا يوجد نمط ثقوب مثبت للظهر؛ المجرى وصلة أخرى.','no-bores')];
 }
 function plan(m,d,cfg){const c=settings(d.id,cfg),old=E;try{E=m.kitchenPrivateProfile?.workshop||baseEvidence;if(!E&&defaults[d.id])return d.parts.map(p=>({id:p.id,name:p.name,p,ops:[],notes:['افتح ملف مشروع مطبخ ٣ الخاص اللي فيه مرجع التخريم.'],blocked:true}));return d.id==='K3CB2'?coordinated(m,d,c):d.id==='K3CB3'?doorPlan(d,c):X.plan(m,d,c);}finally{E=old;}}
 function dxf(piece,side,unitId,ruleRev=revision){
  if(piece.blocked)throw Error('التصدير متوقف للقطعة.');const ops=piece.ops.filter(x=>x.side===side);if(!ops.length)throw Error('مفيش مراكز لهذا الوجه.');
  const p={...piece.p,drill:ops},d=D.dims(p,side),seq=(...v)=>v.join('\n')+'\n',orig=D.dxf(p,side),end=seq(0,'ENDSEC',0,'EOF');
  const txt=(s,k)=>seq(0,'TEXT',100,'AcDbEntity',8,'REVIEW_NOTES',100,'AcDbText',10,0,20,R(d.l+8+k*5),30,0,40,3,1,s,7,'STANDARD',100,'AcDbText');
  const notes=[`${unitId} / ${piece.id} / ${side.toUpperCase()} / MM / ${ruleRev}`, 'SOURCE TEMPLATE ADAPTED - DESIGN REVIEW ONLY - NOT FOR CUTTING OR CNC', `U ${D.axes[d.u]}+, V ${D.axes[d.v]}+; RECTANGLE IS STOCK ENVELOPE`, 'COAXIAL REVIEW ONLY. CONFIRM ACTUAL HARDWARE, GROOVES AND FIT.',...(piece.preconditions||[]),...ops.map(o=>`${o.id} U ${o.u} V ${o.v} DIA ${o.diam} ${o.depth===null?'DEPTH NOT VERIFIED':'DRAWN DEPTH '+o.depth} / ${o.label}${o.pair?' / '+o.pair:''}${/^STEP\d+$/.test(o.source||'')?' / '+o.source:''}`)];
  return orig.replace(seq(2,'LAYER',70,2),seq(2,'LAYER',70,3)).replace(seq(0,'ENDTAB'),seq(0,'LAYER',2,'REVIEW_NOTES',70,0,62,7,6,'CONTINUOUS',0,'ENDTAB')).slice(0,-end.length)+notes.map(txt).join('')+end;
 }
 window.KitchenWorkshopDrilling=Object.freeze({revision,evidence:baseEvidence,defaults,supports,defaultFor,settings,clean,plan,dxf});
})();
