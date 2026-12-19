(()=>{'use strict';
 const D=window.KitchenDrill,P=window.KitchenDrillPatterns;
 const familyNames={row:'صف ثقوب',hinge:'مفصلات',explicit:'ثقوب منفصلة',joint:'وصلات متعددة الأوجه',contour:'مجرى أو قطاع',reference:'مرجع فقط'};
 const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const pair=(text,field)=>{const label=node('label',text);label.append(field);return label;};
 const opt=(id,values)=>{const e=node('select');e.id=id;e.append(...values.map(([v,t])=>new Option(t,v)));return e;};
 function create(actions){
  const host=node('details');host.id='drillPatternLibrary';host.hidden=true;host.append(node('summary','مكتبة أنماط التخريم'));
  const lead=node('p','المكتبة تعرض أسماء ملفاتك ومراجع المُولِّد. أبعاد التخريم تدخلها من الرسمة؛ الأسماء ليست اعتمادًا لمقاسات المصنع.');lead.className='muted';host.append(lead);
  const box=node('div');box.className='drillPatternFilters';const source=opt('drillPatternSource',[['all','كل المصادر'],['native','ملفات المكتبة الأصلية'],['generator','أسماء من مصدر المُولِّد فقط']]);const search=node('input');search.id='drillPatternSearch';search.type='search';search.placeholder='مثال: كويلة، مفصلات، Slide';
  const card=opt('drillPatternItem',[]),stored=opt('drillPatternStored',[]);box.append(pair('المصدر',source),pair('ابحث بالاسم أو المجلد',search),pair('النمط أو المرجع',card),pair('تعديل نمط محفوظ في القطعة',stored));host.append(box);
  const info=node('p');info.id='drillPatternInfo';info.className='drillPatternCard';host.append(info);
  const editor=node('form');editor.id='drillPatternForm';host.append(editor);
  const msg=node('p');msg.id='drillPatternError';msg.className='drillPatternError';msg.setAttribute('role','alert');host.append(msg);
  let activeId=null,previous=null;
  function filter(){
   const term=search.value.trim().toLowerCase(),value=card.value;const rows=P.entries.filter(e=>(source.value==='all'||e.source===source.value)&&(!term||[e.title,e.folder,e.path,familyNames[e.family]].some(x=>x.toLowerCase().includes(term))));
   card.replaceChildren(new Option(`اختر من ${rows.length} نتيجة`,''),...rows.map(e=>new Option(e.folder+' · '+e.title,e.id))); if(rows.some(e=>e.id===value))card.value=value;return rows;
  }
  function fill(e,cfg){
   editor.replaceChildren();editor.hidden=!P.admit(e);msg.textContent='';
   info.textContent=e?`${familyNames[e.family]} · ${e.source==='native'?'اسم من الملف الأصلي':'اسم من مصدر المُولِّد، لم تُفحص النسخة الناتجة'}. ${e.nativeGate?'يتطلب 3minifix تحقق SolidWorks على اللوحين قبل اعتماد توزيع الفتحات. الإدخال اليدوي لا يطابق الفيتشر تلقائيًا.':e.family==='contour'?'هذا قطاع أو جيب. ليس مجموعة ثقوب؛ لا يتولّد له DXF في هذه النسخة.':P.admit(e)?'القيم المطبقة هنا من رسمتك وليست مقاسات اعتماد جاهزة.':'عنصر مرجعي؛ لا يتولّد له تخريم.'}`:'اختر نمطًا أو مرجعًا من القائمة.';
   if(editor.hidden)return;
   const settings=node('div');settings.className='drillPatternGrid';const controls={side:opt('pattern-side',Object.entries(D.faces)),uEdge:opt('pattern-uEdge',[['near','أول U'],['far','آخر U']]),vEdge:opt('pattern-vEdge',[['near','أول V'],['far','آخر V']]),axis:opt('pattern-axis',[['V','V'],['U','U']])};
   settings.append(pair('سطح الدخول',controls.side),pair('مرجع U',controls.uEdge),pair('مرجع V',controls.vEdge));controls.side.value=cfg?.side??actions.face();controls.uEdge.value=cfg?.uEdge??'near';controls.vEdge.value=cfg?.vEdge??'near';controls.axis.value=cfg?.axis??'V';
   const fields=P.types[e.family].fields;if(fields.length)settings.append(pair('اتجاه التكرار',controls.axis));
   for(const [key,title] of fields){const n=node('input');n.type='number';n.step=key==='count'?'1':'any';n.required=true;n.id='pattern-'+key;n.value=cfg?.[key]??(key==='count'&&e.count?e.count:'');controls[key]=n;settings.append(pair(title,n));}
   editor.append(settings);let pointEntry=null;
   if(!fields.length){pointEntry=node('textarea');pointEntry.id='pattern-points';pointEntry.rows=4;pointEntry.dir='ltr';pointEntry.required=true;pointEntry.value=cfg?.points?.map(a=>a.join(', ')).join('\n')??'';editor.append(pair('كل سطر: U، V، القطر، العمق (مم). افصل القيم بفواصل أو مسافات.',pointEntry));}
   const help=node('p','الثقوب عمياء للمراجعة؛ املأ القيم من الرسم. لتعديل ثقب منفرد من قائمة العمليات، تُفصل مجموعته وتتحول لثقوب يدوية قابلة للتحرير.');help.className='muted';editor.append(help);
   const submit=node('button',previous?'حدّث النمط المحفوظ':'طبّق النمط على القطعة');submit.type='submit';submit.className='go';submit.id='drillPatternApply';editor.append(submit);
   editor.onsubmit=event=>{event.preventDefault();msg.textContent='';try{const cfg={side:controls.side.value,uEdge:controls.uEdge.value,vEdge:controls.vEdge.value,axis:controls.axis.value};for(const [key] of fields)cfg[key]=controls[key].valueAsNumber;if(pointEntry)cfg.points=pointEntry.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>line.split(/[\s,،;]+/).map(x=>Number(x)));const part=actions.part();if(!part)throw Error('اختار قطعة قبل تطبيق النمط.');const list=P.apply(part,e.id,cfg,previous);if(actions.apply(list,cfg.side)){const active=list.at(-1)?.pattern;if(active){previous=active.id;stored.value=previous;fill(e,active.cfg);}msg.textContent='اتحدثت عمليات القطعة. احفظ مشروع JSON لو عايز ترجع للنمط.';}}catch(err){msg.textContent=err.message;}};
  }
  function change(){previous=null;activeId=card.value;stored.value='';fill(P.item(activeId));}
  search.oninput=source.onchange=()=>{filter();change();};card.onchange=change;
  function refresh(){const old=stored.value,a=actions.part();const rows=a?P.placements(a):[];stored.replaceChildren(new Option('نمط جديد',''),...rows.map(x=>new Option(x.id+' · '+P.item(x.sourceId)?.title,x.id)));if(rows.some(x=>x.id===old))stored.value=old;}
  stored.onchange=()=>{if(!stored.value){change();return;}const p=P.placements(actions.part()).find(x=>x.id===stored.value);if(p){previous=p.id;activeId=p.sourceId;source.value='all';search.value='';filter();card.value=activeId;fill(P.item(activeId),p.cfg);}};
  function reset(){source.value='all';search.value='';card.value='';filter();refresh();change();}
  return Object.freeze({host,reset,refresh});
 }
 window.KitchenDrillLibrary=Object.freeze({create});
})();
