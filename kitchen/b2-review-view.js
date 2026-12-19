(()=>{
  'use strict';
  const NS='http://www.w3.org/2000/svg';
  function node(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x;}
  function shape(tag,attr,text){const el=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attr))el.setAttribute(key,value);if(text)el.textContent=text;return el;}
  function num(n){return Number(n.toFixed(3)).toString();}
  function dimensions(a){const v=node('span','b2Number',a.map(num).join(' × '));v.dir='ltr';return v;}
  function card(label,value,note,kind){const article=node('article','b2EvidenceCard '+kind);article.append(node('h3','',label));const metric=node('div','b2Metric');metric.append(value);article.append(metric,node('p','',note));return article;}
  function diagram(q,span,overlap,stock){
    const figure=node('figure','b2Diagram');
    const svg=shape('svg',{viewBox:'0 0 420 218',role:'img','aria-label':'رسم علوي توضيحي: المرايتان بين الجنبين، والظهر موضح بخط متقطع لعدم اعتماد المجرى','aria-describedby':'b2DiagramCaption'});
    const x=50,y=33,w=320,d=113,t=17; const line=(x1,y1,x2,y2,extra={})=>shape('line',{x1,y1,x2,y2,stroke:'#6b6b61','stroke-width':1,...extra});
    const label=(x,y,txt,extra={})=>shape('text',{x,y,fill:'#193c33','text-anchor':'middle','font-size':14,...extra},txt);
    svg.append(shape('rect',{x:1,y:1,width:418,height:216,rx:13,fill:'#f6f7f1',stroke:'#d4dfd7'}));
    svg.append(shape('rect',{x,y,width:w,height:d,fill:'#fcfcf7',stroke:'#8e9f91','stroke-dasharray':'3 2'}));
    for(const left of [x,x+w-t])svg.append(shape('rect',{x:left,y,width:t,height:d,fill:'#9db7a8',stroke:'#496e60'}));
    for(const top of [y,y+d-24])svg.append(shape('rect',{x:x+t,y:top,width:w-2*t,height:24,fill:'#dfeaab',stroke:'#6c8150'}));
    svg.append(line(x+t,y+28,x+w-t,y+28,{stroke:'#a05c20','stroke-width':2,'stroke-dasharray':'6 4'}));
    svg.append(label(210,y+17,'المراية الخلفية'),label(210,y+d-7,'المراية الأمامية'),label(210,90,`${num(span)} مم · فتحة مرجعية`,{'font-weight':700}));
    svg.append(line(x,168,x+w,168),line(x,161,x,174),line(x+w,161,x+w,174));
    svg.append(label(210,190,`العرض الحالي ${num(q.width)} مم`),label(210,209,`سمك الجنب ${num(stock)} مم · رسم غير مقياسي`,{'font-size':11,fill:'#617369'}));
    figure.append(svg,node('figcaption','',overlap==null?'خط الظهر متقطع: تفاصيل المجرى غير مؤكدة.':`الخط المتقطع يوضح موقع الظهر تقريبيًا. التداخل الحالي مع المراية الخلفية ${num(overlap)} مم في الأغلفة، وليس قياس مجرى.`));
    figure.lastElementChild.id='b2DiagramCaption';return figure;
  }
  const fieldGroups=[
    ['المرايتان والخلع',[['frontRail','عرض المراية الأمامية'],['rearRail','عرض المراية الخلفية'],['reliefDown','نزول خلع المقبض'],['reliefWidth','عرض الخلع']]],
    ['فريزة الظهر',[['grooveWidth','عرض المجرى'],['grooveDepth','عمق المجرى'],['grooveSetback','من الحافة الخلفية']]],
    ['مجر جانبي',[['sideLength','طول المجر'],['sideLeft','خلوص يسار'],['sideRight','خلوص يمين']]],
    ['مجر سفلي',[['underLength','طول المجر'],['underLeft','خلوص يسار'],['underRight','خلوص يمين']]]
  ];
  function editor(host,q,onApply){
    const r=window.KitchenB2Rules.forId(window.KitchenB2Rules.workshopId);
    host.hidden=!q.currentRails;if(host.hidden)return;
    const values=q.workshop??r.defaults;
    const form=node('form','b2WorkshopForm');
    const fields={};const picker=document.createElement('select');picker.id='b2Mount';picker.append(new Option('جانبي','side'),new Option('سفلي','under'));picker.value=values.mount;
    const bar=node('div','b2WorkshopBar');const mount=node('label','','نوع المجر في المعاينة');mount.append(picker);const apply=node('button','go','طبّق إعدادات الورشة');apply.type='submit';apply.id='b2WorkshopApply';bar.append(mount,apply);
    const source=node('p','',q.workshop?'القيم دي محفوظة مع الملف. مقاسات المصدر في CutList مستقلة.':'الملف القديم اتفتح بقواعده الأصلية. تقدر تطبّق إعدادات الورشة هنا لو عايز تحدّثه.');
    const presets=node('div','b2WorkshopBar');presets.append(node('span','','أطوال المجر المتاحة (مم)'));for(const len of r.runnerSizes){const opt=node('button','',String(len));opt.type='button';opt.dataset.runnerPreset=len;opt.onclick=()=>{const f=fields[picker.value==='side'?'sideLength':'underLength'];f.value=len;f.focus();};presets.append(opt);}form.append(node('h3','','إعدادات ورشة B2 · مم'),source,bar,presets);
    const groups=node('div','b2WorkshopGroups');
    for(const [title,items] of fieldGroups){const group=node('fieldset','');group.append(node('legend','',title));for(const [key,name] of items){const label=node('label','',name),inp=document.createElement('input');inp.type='number';inp.inputMode='decimal';inp.step='0.001';inp.required=true;inp.min=r.ranges[key][0];inp.max=r.ranges[key][1];inp.id='b2w-'+key;inp.value=values[key];label.append(inp);fields[key]=inp;group.append(label);}groups.append(group);}
    const msg=node('p','','');msg.setAttribute('role','alert');msg.className='b2WorkshopError';form.append(groups,msg);
    form.onsubmit=e=>{e.preventDefault();msg.textContent='';try{const next=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.valueAsNumber]));onApply(window.KitchenB2Rules.validateWorkshop({...next,mount:picker.value}));}catch(err){msg.textContent=err.message;}};
    if(host.firstChild)host.replaceChild(form,host.firstChild);else host.append(form);
  }
  function sections(w){
    const stack=node('div','b2Sections');
    const make=(label,path,lines,tags)=>{const f=node('figure','b2Diagram');const v=shape('svg',{viewBox:'0 0 360 128',role:'img','aria-label':label});v.append(shape('rect',{x:1,y:1,width:358,height:126,rx:10,fill:'#f6f7f1',stroke:'#d4dfd7'}),shape('path',{d:path,fill:'#dfeaab',stroke:'#566744','stroke-width':2}));for(const [x1,y1,x2,y2] of lines)v.append(shape('line',{x1,y1,x2,y2,stroke:'#a05c20','stroke-width':2,'stroke-dasharray':'3 2'}));for(const [x,y,t] of tags)v.append(shape('text',{x,y,fill:'#193c33','font-size':13,'text-anchor':'middle'},t));f.append(v,node('figcaption','',label+' · رسم غير مقياسي'));return f;};
    stack.append(make('خلع المقبض في الأمام','M26 26H159V96H95V76H26Z',[[26,76,95,76],[95,76,95,96]],[[253,46,`نزول ${num(w.reliefDown)} مم`],[253,72,`عرض ${num(w.reliefWidth)} مم`]]),make('فريزة الظهر من الحافة الخلفية','M26 38H163V91H123V70H101V91H26Z',[[101,70,123,70],[123,70,123,91],[123,98,163,98]],[[254,46,`عرض ${num(w.grooveWidth)} · عمق ${num(w.grooveDepth)} مم`],[254,74,`من الحافة ${num(w.grooveSetback)} مم`]]));return stack;
  }
  function workshopEvidence(host,q,r,rail){
    const w=q.workshop,hasDiff=w.frontRail!==w.rearRail;
    const rear=rail?.groups.find(g=>g.ids.includes('R17P2'))?.dim,front=rail?.groups.find(g=>g.ids.includes('R17P1'))?.dim;
    const railMetric=hasDiff?node('span','',`أمام ${num(w.frontRail)} / خلف ${num(w.rearRail)} مم`):front?dimensions(front):node('span','','المرايتان غير مركبتين');
    const key=w.mount==='side'?'side':'under',name=key==='side'?'جانبي':'سفلي',left=w[key+'Left'],right=w[key+'Right'];
    const engine=window.KitchenB2Rules,span=engine.railSpan(q.width,r),target=num(span-left-right),dims=r.drawerWidthFromRunner?engine.drawerWidths(q.width,w,r):null,isFit=q.gaps.length>0&&q.gaps.every(g=>g.left===left&&g.right===right);
    const h=node('div','b2EvidenceHeading');h.append(node('h2','','B2 · المصدر وقواعد الورشة'),node('span','b2ReviewTag','مراجعة فقط · ليست للقص أو التخريم'));
    const cards=node('div','b2EvidenceCards');cards.append(card('المصدر · صف 17',dimensions(rail?.base??r.top.sourceSize),'مقاس التقرير الأصلي لقطعتين. لم يتغير.', 'b2Source'),card('المرايتان في 3D',railMetric,hasDiff?`بين الجنبين · طول ${num(front?.[0]??span)} مم · سمك ${num(rear?.[2]??r.material.carcassThickness)} مم.`:'المرايتان بنفس المقاس بين الجنبين.', 'b2Draft'),card(`المجر المختار · ${name}`,node('span','',`${num(w[key+'Length'])} مم`),dims?`يمين ${num(right)} مم · يسار ${num(left)} مم. عرض الوش والضهر ${num(dims.frontBack)} مم؛ العرض الخارجي للصندوق ${num(dims.outside)} مم.`:`يمين ${num(right)} مم · يسار ${num(left)} مم. العرض الخارجي المستهدف للصندوق ${target} مم.`, 'b2Source'));
    const calc=dims?node('p','b2Fit'):null;if(calc){const eq=node('bdi','',`${num(dims.inside)} − ${num(2*dims.sideThickness)} − ${num(right)} − ${num(left)} = ${num(dims.frontBack)}`);eq.dir='ltr';calc.append('عرض وش وضهر علبة الدرج بالمليمتر: ',eq,'. سماكة جنبي الدرج مطروحة من العرض الداخلي للوحدة بعد حساب الخلوص.');}
    const fit=node('p','b2Fit',isFit?'خلوص الجنبين في الرسم يطابق الإعدادات؛ عمق الجنب يساوي طول المجر. تثبيت المجر وحركة الدرج لم يُختبرا.':(r.drawerFromRunner?'عمق جنب الدرج يساوي طول المجر؛ الخلوص العرضي الموروث مختلف عن الهدف. عرض صندوق الدرج لم يتغير تلقائيًا.':'خلوص أغلفة الأدراج الموروث مختلف عن الهدف. لم يتم تعديل قطع الأدراج تلقائيًا.'));
    const context=node('p','b2Provenance',`المقاسات من تعليمات الورشة. فريزة الظهر والخلع مرسومان كقطاعات توضيحية فقط، مش قطع أو تخريم في نموذج 3D. تقرير العدد القديم: ${r.hardwareReport.qty} أطقم × ${r.hardwareReport.length} مم، مش اختيار الورشة.`);
    const version=node('p','b2Version');version.append(node('span','','نسخة القواعد: '),node('code','',r.id));
    host.replaceChildren(h,cards,...(calc?[calc]:[]),fit,sections(w),context,version);host.dataset.profile=r.id;
  }
  function render(host,project,q,contacts){
    if(!host||!q)return;
    const r=window.KitchenB2Rules.projectProfile(project);
    const rail=q.rows.find(x=>x.id===r.top.railRow);
    if(q.workshop){workshopEvidence(host,q,r,rail);return;}
    const body=q.rows.find(x=>x.id===r.top.retiredRow);
    const model=q.currentRails?rail?.groups[0]?.dim:null;
    const rear=contacts.find(x=>x.label.includes('الظهر مع المراية الخلفية'));
    const overlap=rear?.kind==='تداخل أغلفة'?rear.mm:null;
    const span=window.KitchenB2Rules.railSpan(q.width,r);
    const tag=node('span','b2ReviewTag','مراجعة فقط · ليست للقص أو التخريم');
    const h=node('div','b2EvidenceHeading');h.append(node('h2','','B2 · من التقرير إلى التجميع'),tag);
    const info=node('p','b2Provenance','المقاسات الأصلية من CutList. STEP مرجع للمكان فقط. القيم المبدئية تظل مستقلة لحد ما تتقاس في الورشة.');
    const cards=node('div','b2EvidenceCards');
    cards.append(
      card('المصدر · صف 17',dimensions(rail?.base??r.top.sourceSize),`${r.top.count} قطعة في التقرير. ده مقاس المصدر، مش مقاس قص مستحدث.`, 'b2Source'),
      card('النموذج · العرض الحالي',model?dimensions(model):node('span','','المرايتان غير مركبتين'),body?.retired?'المرايتان بدل القرصة الكاملة (صف 9). عمق المراية في النموذج مبدئي.':'الملف المفتوح يرجع لتركيب أقدم؛ ملف المراجعة الجديد فيه المرايتان.', 'b2Draft'),
      card('المجر · من تقرير العدد',node('span','',`${r.hardwareReport.length} مم · ${r.hardwareReport.qty} أطقم`),'نوع التركيب والخلوص الفعلي لكل جنب لم يتأكدوا.', 'b2Unconfirmed')
    );
    const detail=node('div','b2EvidenceDetail');const needs=node('div','b2EvidenceNeeds');
    needs.append(node('h3','','المطلوب تأكيده من B2 الحقيقي'));
    const list=node('ul');for(const text of ['عرض المراية بعد التجهيز ومقاس الخلع الأمامي للمقبض.','قطاع الظهر: عرض وعمق المجرى والمسافة من حافة الظهر.','موديل المجر، وطريقة تركيبه والخلوص من الجنبين مع حركة الدرج.'])list.append(node('li','',text));
    needs.append(list,node('p','',`الـ ${r.workshopExamples.rearSetback} مم من الخلف مثال ورشة فقط. المجرى والخلع غير مرسومين.`));
    const version=node('p','b2Version');version.append(node('span','','نسخة قواعد محفوظة مع المشروع: '));const v=node('code','',r.id);v.dir='ltr';version.append(v);needs.append(version);
    detail.append(q.currentRails?diagram(q,span,overlap,r.material.carcassThickness):node('p','b2Provenance','لا يظهر مخطط المرايتين لأن الملف المفتوح لا يحتوي على التركيب المحدث.'),needs);
    host.replaceChildren(h,info,cards,detail);
    host.dataset.profile=r.id;
  }
  window.KitchenB2ReviewView=Object.freeze({render,editor});
})();
