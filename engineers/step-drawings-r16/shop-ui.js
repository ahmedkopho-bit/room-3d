'use strict';
(()=>{const G=window.MihwarShopGeometry,S=window.MihwarShopSheet;if(!G||!S)return;
const el=(t,text='',attrs={})=>{const n=document.createElement(t);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const button=(s,fn,id)=>{const b=el('button',s,{type:'button',...(id?{id}:{})});b.onclick=fn;return b;};
const select=(id,items)=>{const c=el('select','',{id});for(const [k,v] of items)c.append(new Option(v,k));return c;};
const field=(text,input)=>{const l=el('label',text);l.append(input);return l;};
let singleton=null;
function mount(){if(singleton)return singleton;const box=el('dialog','',{class:'mw-shop-dialog','aria-labelledby':'mw-shop-heading'}),toolbar=el('div','',{class:'mw-shop-tools'}),status=el('p','',{role:'status','aria-live':'polite',id:'mw-shop-status'}),sheet=el('div','',{class:'mw-shop-preview',id:'mw-shop-preview'}),annotations=el('section','',{id:'mw-shop-compartment-notes','aria-label':'ملاحظات أجزاء الوحدة',hidden:''}),heading=el('h2','لوحات STEP للمراجعة',{id:'mw-shop-heading'}),info=el('p','إسقاط تقريبي من شبكة STEP المفتوحة. الأبعاد بالمليمتر. اللوحات غير صالحة للتصنيع.');
 const page=select('mw-shop-page',[]),cad=select('mw-shop-cad-view',[]),paper=select('mw-shop-paper',[['a3','A3 أفقي'],['a4','A4 أفقي']]),scale=select('mw-shop-scale',[['','اختيار تلقائي'],...[5,10,15,20,25,30,40,50,75,100].map(x=>[x,'1 : '+x])]);
 const title=el('details'),fields=el('div','',{class:'mw-shop-fields'}),dataInputs={};for(const [k,l] of [...S.meta,['notes','ملاحظات']]){const i=el('input','',{id:'mw-shop-'+k,type:k==='date'?'date':'text',maxlength:k==='notes'?140:65,autocomplete:'off'});dataInputs[k]=i;fields.append(field(l,i));}
 const images={};for(const [k,l] of [['logo','شعار الشركة (اختياري)'],['reference','صورة مرجعية من الجهاز (اختياري)']]){const f=el('input','',{id:'mw-shop-'+k,type:'file',accept:'image/png,image/jpeg,image/webp'});images[k]=f;fields.append(field(l,f));}
 title.append(el('summary','بيانات الخانة والشعار'),fields);
 const section=el('details'),sectionFields=el('div','',{class:'mw-shop-fields'}),cutInputs={};for(const [k,l] of [['ax','بداية القطاع X مم'],['ay','بداية القطاع Y مم'],['bx','نهاية القطاع X مم'],['by','نهاية القطاع Y مم']]){const i=el('input','',{type:'number',step:'any',min:-20000,max:20000,id:'mw-shop-'+k});cutInputs[k]=i;sectionFields.append(field(l,i));}
 section.append(el('summary','خط القطاع A-A'),el('p','أدخل نقطتين بالمليمتر من إحداثيات نموذج STEP بعد اختيار اتجاهه ووحدته. العلامات تظهر في المسقط.'),sectionFields,button('طبّق خط القطاع',()=>render(true),'mw-shop-section'));
 const details=el('details','',{id:'mw-shop-detail-config',hidden:''}),detailHelp=el('p','',{id:'mw-shop-detail-help'}),detailStatus=el('p','',{id:'mw-shop-detail-status',role:'status'}),detailList=el('ul','',{id:'mw-shop-detail-list'}),noteKind=select('mw-shop-detail-kind',[['led','LED'],['hardware','إكسسوار']]),detailFields=el('div','',{class:'mw-shop-fields'});
 const detailNumber=id=>el('input','',{id,type:'number',step:'any',required:'','aria-describedby':'mw-shop-detail-help'}),noteX=detailNumber('mw-shop-detail-x'),noteY=detailNumber('mw-shop-detail-y'),noteText=el('input','',{id:'mw-shop-detail-text',type:'text',maxlength:80,autocomplete:'off'});
 const addDetail=button('طبّق الملاحظة على الواجهة',applyDetail,'mw-shop-detail-apply');
 detailFields.append(field('نوع التفصيل',noteKind),field('X من يسار الواجهة (مم)',noteX),field('الارتفاع Y من أرضية الغرفة (مم)',noteY),field('النص المراد طباعته',noteText),addDetail);
 details.append(el('summary','ملاحظات LED والإكسسوارات للطباعة'),el('p','اختَر لوحة الوحدة. الملاحظات التي تطبّقها هنا فقط تظهر في PDF وDXF الواجهة. ملاحظة لكل نوع، وللمراجعة لا للتصنيع. لا تُحفظ في المشروع أو بعد تحديث الصفحة.'),detailHelp,detailFields,detailStatus,detailList);
 let revision=0,src=null,prepared=null,scope=null,photos={},appliedCut=null,cutPending=false,imgEpoch=0,printJob=null,detailPage='',detailRecords=new Map();
 const frontFor=p=>(src?.mode??'furniture')==='furniture'?p?.views.find(v=>v.id===p.unit+'-front'&&v.annotationBounds):undefined;
 const sourcePage=()=>prepared?.pages.find(p=>p.id===page.value);
 const fingerprint=v=>JSON.stringify([v.annotationBounds,v.items]);
 const noteRows=id=>[...(detailRecords.get(id)?.rows.values()??[])].sort((a,b)=>b.at[1]-a.at[1]||a.tag.localeCompare(b.tag));
 const detailMessage=(message,error=false)=>{detailStatus.textContent=message;detailStatus.dataset.error=String(error);};
 const clearDetailForm=()=>{noteKind.value='led';noteX.value=noteY.value=noteText.value='';};
 function fillDetails(row){noteKind.value=row.kind;noteX.value=row.at[0];noteY.value=row.at[1];noteText.value=row.text;detailMessage('عدّل الحقول ثم طبّق الملاحظة مرة ثانية.');noteText.focus();}
 function applyDetail(){const selected=sourcePage(),v=frontFor(selected);if(!v)return;
  try{const row=G.detailAnnotation(v,noteKind.value,noteX.valueAsNumber,noteY.valueAsNumber,noteText.value),entry=detailRecords.get(selected.id)||{key:fingerprint(v),rows:new Map()};
   entry.rows.set(row.kind,row);detailRecords.set(selected.id,entry);render();clearDetailForm();detailMessage('اتطبقت الملاحظة على الواجهة المحدّدة.');
  }catch(error){detailMessage(error.message,true);}
 }
 function renderDetails(selected){const v=frontFor(selected);details.hidden=!v;if(!v){detailPage='';clearDetailForm();detailMessage('');detailList.replaceChildren();return;}
  if(detailPage!==selected.id){clearDetailForm();detailMessage('');detailPage=selected.id;}
  const [x,y,X,Y]=v.annotationBounds;noteX.min=x;noteX.max=X;noteY.min=y;noteY.max=Y;detailHelp.textContent=`حدود الواجهة: X من ${x} إلى ${X} مم، والارتفاع Y من ${y} إلى ${Y} مم. لا تختَر موضعًا إلا بعد مراجعته على الرسم.`;
  detailList.replaceChildren(...noteRows(selected.id).map(row=>{const li=el('li'),edit=button('عدّل '+row.tag,()=>fillDetails(row)),remove=button('احذف '+row.tag,()=>{detailRecords.get(selected.id)?.rows.delete(row.kind);clearDetailForm();render();detailMessage('اتحذفت الملاحظة من التصدير القادم.');});li.append(el('bdi',`${row.tag} | ${row.label}: ${row.text}`),edit,remove);return li;}));
 }
 function detailPages(){return prepared.pages.map(p=>{const v=frontFor(p),rows=v?noteRows(p.id):[];return rows.length?{...p,printDetails:rows,views:p.views.map(each=>each===v?{...v,annotations:rows}:each)}:p;});}
 function checkDetails(){let invalid=false;for(const [id,entry] of detailRecords){const v=frontFor(prepared.pages.find(p=>p.id===id));if(!v||fingerprint(v)!==entry.key){invalid||=entry.rows.size>0;detailRecords.delete(id);}}return invalid;}

 const fail=e=>{status.textContent=e?.message||'اللوحة غير متاحة.';status.dataset.error='true';};
 const exportState=()=>{const disabled=!!cutPending||!prepared;pdf.disabled=png.disabled=disabled;DX.disabled=disabled||!cad.options.length;cad.disabled=DX.disabled;};
 function render(rebuild=false){if(!src)return;revision++;try{const old=page.value;if(rebuild){const a={x:cutInputs.ax.valueAsNumber,y:cutInputs.ay.valueAsNumber},b={x:cutInputs.bx.valueAsNumber,y:cutInputs.by.valueAsNumber};prepared=(src.builder||G.build)(src.raw,{a,b,id:'A-A'});appliedCut=prepared.section;cutPending=false;}if(!prepared)throw Error('راجع أبعاد التصميم.');const collection=prepared.pages;
 if(page.options.length!==collection.length||[...page.options].some((v,i)=>v.value!==collection[i].id)){page.replaceChildren(...collection.map((p,j)=>new Option(`${j+1} · ${p.title||p.views[0].title}`,p.id)));if(collection.some(p=>p.id===old))page.value=old;}
 const index=Math.max(0,collection.findIndex(p=>p.id===page.value));const model=session();const views=collection[index].views.filter(v=>!v.id.includes('iso'));const prevView=cad.value;cad.replaceChildren(...views.map(v=>new Option(v.title,v.id)));if(views.some(v=>v.id===prevView))cad.value=prevView;exportState();renderDetails(collection[index]);sheet.replaceChildren(S.pageSvg(model,model.pages[index],index));const fitted=[...new Set([...sheet.querySelectorAll('[data-scale]')].map(n=>Number(n.dataset.scale)))].sort((a,b)=>a-b),scaleInfo=model.scale&&fitted.some(n=>n!==model.scale)?' · المقياس المطلوب لا يكفي لبعض المساقط في الورقة دي. المقاييس الفعلية: '+fitted.map(n=>'1:'+n).join('، '):'';const notes=prepared.compartmentNotesByUnit?.[collection[index].unit]||[];annotations.hidden=!notes.length;annotations.replaceChildren();if(notes.length){const rows=el('ul');for(const row of notes){const entry=el('li');entry.append(el('strong',row.column+' / '+row.cell+' : '),el('bdi',row.text));rows.append(entry);}annotations.append(el('h3','ملاحظات أجزاء الوحدة'),el('p','للمراجعة داخل المحرر فقط. الملاحظات دي مش مطبوعة في PDF أو DXF.'),rows);}status.dataset.error='false';const cuts=collection.find(x=>x.id==='section-A-A')?.views[0]?.cuts;status.textContent=`${collection.length} لوحة · ${model.paper.toUpperCase()} · ${model.blocking} تنبيه هندسي`+(cuts&&!cuts.length?' · خط القطاع لا يقطع النموذج':'')+(src.mode==='step'?' · إسقاط شبكة الموديل للمراجعة':src.saved?' · من النسخة المحفوظة':' · من الحالة المفتوحة حاليًا')+scaleInfo+(cutPending?' · البيانات المعروضة من آخر خط قطاع معتمد. طبّق التعديل قبل التصدير.':'');
 }catch(e){if(rebuild)cutPending=true;exportState();fail(e);}}
 function session(){return {title:src.title,paper:paper.value,scale:Number(scale.value)||null,meta:Object.fromEntries(Object.entries(dataInputs).map(([k,v])=>[k,v.value])),image:{...photos},pages:detailPages(),mode:src.mode||'furniture',blocking:prepared.warnings.filter(w=>w.blocking).length};}
 const exportHeld='ما اتصدّرش ملف. راجع حالة رفع المقاس في التصميم الأول.';
 async function guarded(item){const stamp=revision,view=cad.value;if(!item||src!==item||!box.open||cutPending||!prepared)return false;
  if(item.authorize&&await item.authorize()!==true){if(src===item)fail(Error(exportHeld));return false;}
  return src===item&&box.open&&!cutPending&&!!prepared&&stamp===revision&&view===cad.value;
 }
 function finishPrint(job){if(printJob!==job||!job.ready||!job.data)return;if(job.revision===revision&&!cutPending&&box.open){src?.keepPrint?.(job.popup);job.popup.postMessage({kind:'mw-shop-sheet',design:job.data},location.origin);}else job.popup.close();printJob=null;}
 async function issuePrint(){const item=src;if(printJob?.popup.closed)printJob=null;if(!prepared||cutPending||!item||printJob)return;
  let job;try{const popup=window.open(new URL('./step-drawings-r16/print.html',location.href),'_blank','popup');if(!popup)throw Error('المتصفح منع نافذة الطباعة. اسمح بالنوافذ من محور وحاول تاني.');
   job={popup,ready:false,data:null,revision};printJob=job;const data=session();if(!await guarded(item)||printJob!==job){popup.close();if(printJob===job)printJob=null;return;}job.data=data;finishPrint(job);
  }catch(e){if(job){job.popup.close();if(printJob===job)printJob=null;}fail(e);}}
 window.addEventListener('message',e=>{const job=printJob;if(!job||e.origin!==location.origin||e.source!==job.popup||e.data?.kind!=='mw-shop-sheet-ready')return;job.ready=true;finishPrint(job);});
 const DX=button('نزّل DXF اللوحة',async()=>{const item=src;try{if(!await guarded(item))return;const p=detailPages().find(p=>p.id===page.value);const v=p?.views.find(v=>v.id===cad.value&&!v.id.includes('iso'));if(!v)throw Error('اختار مسقط أو واجهة أو قطاع لتصدير DXF.');S.download(new Blob([G.dxf(v,{stepMeshReview:true})],{type:'application/dxf'}),'step-mesh-review-'+v.id+'.dxf');}catch(e){fail(e);}},'mw-shop-dxf');
 const pdf=button('افتح صفحة PDF',issuePrint,'mw-shop-pdf'),png=button('نزّل PNG للأيزومتريك',async()=>{const item=src;try{if(!await guarded(item))return;const stamp=revision,data=session(),page=data.pages[0],blob=await S.png(data,page);if(stamp!==revision||src!==item||!box.open||cutPending)return;S.download(blob,'mihwar-step-mesh-review.png');}catch(e){fail(e);}},'mw-shop-png');
 toolbar.append(field('مقاس الورق',paper),field('المقياس المفضل',scale),field('اللوحة',page),field('رسم DXF',cad),pdf,DX,png,button('إغلاق',()=>box.close(),'mw-shop-close'));
 for(const node of Object.values(cutInputs))node.addEventListener('input',()=>{cutPending=true;exportState();status.textContent='خط القطاع اتعدّل. طبّق التعديل قبل التصدير.';});
 const config=el('section','',{class:'mw-shop-config'});config.append(title,section,details);box.append(heading,info,toolbar,config,status,annotations,sheet);document.body.append(box);for(const t of [paper,scale,page,...Object.values(dataInputs)])t.addEventListener(t.tagName==='INPUT'?'input':'change',()=>render());
 for(const [k,v] of Object.entries(images))v.onchange=async()=>{const n=imgEpoch,file=v.files?.[0];try{const url=await S.image(file);if(n!==imgEpoch||v.files?.[0]!==file)return;photos[k]=url;render();}catch(e){if(n===imgEpoch){v.value='';fail(e);}}};
 function open(current){try{if(scope!==current.scope){imgEpoch++;for(const [k,v] of Object.entries(dataInputs))v.value='';for(const v of Object.values(images))v.value='';photos={};appliedCut=null;detailRecords.clear();detailPage='';details.open=false;scope=current.scope;}
  src=current;prepared=(src.builder||G.build)(src.raw,appliedCut||undefined);const c=prepared.section,invalidDetails=checkDetails();cutPending=false;
  for(const [name,input] of Object.entries(cutInputs))input.value=c[name[0]][name[1]];if(!box.open)box.showModal();render();if(invalidDetails){status.textContent+=' · واجهة اتغيّرت؛ ملاحظات تصديرها اتشالت. راجعها وأضفها مرة ثانية.';}
 }catch(e){fail(e);throw e;}}
 box.addEventListener('close',()=>{if(printJob){printJob.popup.close();printJob=null;}src=null;prepared=null;annotations.hidden=true;annotations.replaceChildren();sheet.replaceChildren();});return singleton={open,close:()=>{if(box.open)box.close();}};}
 window.MihwarShopUI=Object.freeze({mount});
})();
