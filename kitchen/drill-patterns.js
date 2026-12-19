(()=>{'use strict';
 const D=window.KitchenDrill,C=window.KitchenDrillCatalog,revision='k3-pattern-1';
 let items=new Map(),entries=[],active=null;
 function useCatalog(c){if(c===active)return;if(c!==undefined&&c!==null&&(!c||c.schema!==1||!Array.isArray(c.entries)||c.entries.length>160||c.entries.some(x=>!x||!/^((native|generator)-[0-9a-f]{10})$/.test(x.id)||!['native','generator'].includes(x.source)||!['row','hinge','explicit','joint','contour','reference'].includes(x.family)||['title','folder','path'].some(k=>typeof x[k]!=='string'||x[k].length>300))||new Set(c.entries.map(x=>x.id)).size!==c.entries.length))throw Error('ملف مكتبة التخريم غير صالح.');active=c;items=new Map((c?.entries||[]).map(e=>[e.id,Object.freeze({...e})]));entries=Object.freeze([...items.values()]);}
 useCatalog(C);
 const getCatalog=()=>active;
 const common=[['u','بداية U مم'],['v','بداية V مم']],series=[['count','العدد'],['pitch','المسافة بين المراكز مم']],bore=[['diam','القطر مم'],['depth','العمق مم']];
 const types=Object.freeze({row:{title:'صف ثقوب',fields:[...common,...series,...bore]},hinge:{title:'كوب مفصلة + فتحتا تثبيت',fields:[...common,...series,...bore,['cross','إزاحة خط التثبيت مم (±)'],['spread','المسافة بين فتحتَي التثبيت مم'],['fixDiam','قطر فتحة التثبيت مم'],['fixDepth','عمق فتحة التثبيت مم']]},explicit:{title:'مراكز منفصلة بإحداثياتك',fields:[]},joint:{title:'وصلة مدخلة يدويًا، وجه واحد في كل مرة',fields:[]}});
 const round=x=>Math.round(x*10000)/10000;
 function admit(entry){return entry&&Object.hasOwn(types,entry.family);}
 function validateInput(entry,index){
  if(!admit(entry)||!index||!Object.hasOwn(D.faces,index.side)||!['near','far'].includes(index.uEdge)||!['near','far'].includes(index.vEdge)||!['U','V'].includes(index.axis))throw Error('اختار نوع النمط والوجه والحافتين والاتجاه.');
  const cfg={side:index.side,uEdge:index.uEdge,vEdge:index.vEdge,axis:index.axis};
  if(entry.family==='explicit'||entry.family==='joint'){
   if(!Array.isArray(index.points)||index.points.length<1||index.points.length>32)throw Error('أدخل من صف واحد إلى ٣٢ صفًا. كل صف: U، V، القطر، العمق.');
   cfg.points=index.points.map(row=>{if(!Array.isArray(row)||row.length!==4||row.some(x=>typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>5000))throw Error('كل صف يحتاج ٤ قيم: U، V، القطر، العمق.');return row.map(round);});
  }else for(const [key] of types[entry.family].fields){
   const x=index[key];if(typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>5000)throw Error('كمّل كل الأبعاد من الرسمة.');cfg[key]=round(x);
  }
  if('count'in cfg&&(!Number.isInteger(cfg.count)||cfg.count<1||cfg.count>32||(cfg.count>1?cfg.pitch<=0:cfg.pitch<0)))throw Error('راجع عدد الفتحات والمسافة الموجبة بين المراكز.');
  if(entry.family==='hinge'&&(cfg.count*3>32||cfg.spread<=0))throw Error('راجع عدد المفصلات والمسافة بين فتحتي التثبيت.');
  return cfg;
 }
 function build(entry,cfg){
  if(cfg.points)return cfg.points;
  const p=[];
  for(let i=0;i<cfg.count;i++){
   const u=cfg.u+(cfg.axis==='U'?i*cfg.pitch:0), v=cfg.v+(cfg.axis==='V'?i*cfg.pitch:0);p.push([u,v,cfg.diam,cfg.depth]);
   if(entry.family==='hinge')for(const d of [-1,1])p.push(cfg.axis==='U'?[u+d*cfg.spread/2,v+cfg.cross,cfg.fixDiam,cfg.fixDepth]:[u+cfg.cross,v+d*cfg.spread/2,cfg.fixDiam,cfg.fixDepth]);
  }
  return p;
 }
 function validStored(raw){
  if(!raw||raw.revision!==revision||!/^DP[1-9]\d{0,3}$/.test(raw.id)||!Number.isInteger(raw.seq)||raw.seq<0||raw.seq>31||!items.has(raw.sourceId))throw Error('نسخة نمط التخريم المحفوظة غير مدعومة.');
  const cfg=validateInput(items.get(raw.sourceId),raw.cfg);if(raw.seq>=build(items.get(raw.sourceId),cfg).length)throw Error('ترقيم ثقوب النمط غير صالح.');
  const origin=raw.origin; if(origin!==undefined&&(origin?.rule!=='k3-b3-shelf32-v1'||!['front','rear'].includes(origin.key)||raw.sourceId!=='generator-5ac5e3785d'))throw Error('مصدر التوليد غير صالح.');
  return {revision,id:raw.id,sourceId:raw.sourceId,seq:raw.seq,cfg,...(origin?{origin:{rule:origin.rule,key:origin.key}}:{})};
 }
 function matches(op,meta){const [u,v,d,h]=build(items.get(meta.sourceId),meta.cfg)[meta.seq];return op.anchor?.uEdge===meta.cfg.uEdge&&op.anchor?.vEdge===meta.cfg.vEdge&&Math.abs(op.anchor.u-u)<.00011&&Math.abs(op.anchor.v-v)<.00011&&Math.abs(op.diam-d)<.00011&&Math.abs(op.depth-h)<.00011;}
 function placements(part){const map=new Map();for(const op of part.drill||[])if(op.pattern&&!map.has(op.pattern.id))map.set(op.pattern.id,op.pattern);return [...map.values()];}
 function apply(part,sourceId,cfg,priorId,newOrigin){
  const entry=items.get(sourceId);cfg=validateInput(entry,cfg);
  const prior=placements(part),stored=prior.find(x=>x.id===priorId);const origin=newOrigin||(stored?.sourceId===sourceId?stored.origin:undefined);if(priorId&&!prior.some(x=>x.id===priorId))throw Error('النمط المختار لم يعد موجودًا.');
  let n=1;while(prior.some(x=>x.id==='DP'+n))n++;const id=priorId||'DP'+n;
  const others=(part.drill||[]).filter(x=>x.pattern?.id!==priorId||!priorId), hids=new Set(others.map(x=>x.id));let i=1;
  const generated=build(entry,cfg).map(([u,v,diam,depth],seq)=>{while(hids.has('H'+i))i++;return {id:'H'+i++,side:cfg.side,u,v,diam,depth,preset:'manual',anchor:{uEdge:cfg.uEdge,vEdge:cfg.vEdge,u:round(u),v:round(v)},pattern:{revision,id,sourceId,seq,cfg,...(origin?{origin}:{})}};});
  return D.validate(part,[...others,...generated]);
 }
 window.KitchenDrillPatterns=Object.freeze({revision,get entries(){return entries;},useCatalog,getCatalog,types,admit,validStored,matches,apply,placements,item:id=>items.get(id)});
})();
