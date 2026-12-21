'use strict';
window.mihwarStepUI=({get,request,json,onEditor,openPrivateRender})=>{
 const ownerRoute='/api/owner/step/workspace',engineerRoute='/api/engineer/step/workspace',grantRoute='/api/owner/step/engineer-access';let route=ownerRoute;const top=()=>get('step-tools');const slot=()=>get('step-frame-slot');const note=()=>get('step-status');const review=()=>get('step-publish-review');const footer=()=>get('step-publish-footer');
 let allowRender=false;let epoch=0,frame=null,editorOrigin=null,ready=null,current=null,editorReady=false,busy=false;const commands=new Map();let seq=0;
 const body=(method,value)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
 const send=(path,method,value)=>request(path,body(method,value)).then(r=>r.json());
 const set=s=>{note().textContent=s;const bottom=get('step-publish-status');if(bottom)bottom.textContent=s;};
 const encode=value=>{const bytes=new Uint8Array(value);let out='';for(let p=0;p<bytes.length;p+=0x6000)out+=btoa(String.fromCharCode(...bytes.subarray(p,p+0x6000)));return out;};
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 const actionButtons=on=>{on=on&&!busy;const hasLink=!!clientUrl(current),canCheck=!busy&&hasLink;get('step-save').disabled=!on||!!current?.pending;for(const id of ['step-render','step-render-bottom']){const b=get(id);b.hidden=!allowRender;b.disabled=!on;}get('step-prepare').disabled=!on&&!canCheck;const bottom=get('step-prepare-bottom');if(bottom){bottom.disabled=!on&&!canCheck;bottom.textContent=hasLink?'اعرض رابط العميل':'نشر رابط للعميل';get('step-publish-help').hidden=hasLink;}};
 function unmount(){for(const p of commands.values()){clearTimeout(p.timer);p.reject(Error('closed'));}commands.clear();frame=null;ready=null;current=null;editorReady=false;busy=false;slot().replaceChildren();slot().hidden=true;slot().inert=false;note().removeAttribute('aria-live');if(footer())footer().hidden=true;actionButtons(false);review().hidden=true;review().replaceChildren();}
 function close(){epoch++;unmount();top().hidden=true;get('step-engineer-access').hidden=true;}
 function checkOrigin(value){const proven=new URL(value);if(proven.origin!==value||proven.origin===location.origin)throw Error('invalid editor origin');if(proven.protocol!=='https:'&&!(location.hostname==='127.0.0.1'&&proven.hostname==='127.0.0.1'&&proven.protocol==='http:'))throw Error('invalid editor origin');return proven.origin;}
 addEventListener('message',e=>{if(e.origin!==editorOrigin||!frame||e.source!==frame.contentWindow||!e.data)return;const d=e.data;if(d.kind==='mihwar-step-boot'){const target=frame,run=epoch;if(typeof d.nonce!=='string'||!/^[a-f0-9]{32}$/.test(d.nonce))return;json(route+'/editor-access?nonce='+d.nonce).then(ticket=>{if(run===epoch&&frame===target)target.contentWindow.postMessage({kind:'mihwar-step-permit',ticket},editorOrigin);}).catch(()=>{if(run===epoch)set('تعذّر التحقق من صلاحية المحرر.');});return;}if(d.kind==='mihwar-step-ready'){ready?.();return;}if(d.kind!=='mihwar-step-result'||!commands.has(d.id))return;const r=commands.get(d.id);commands.delete(d.id);clearTimeout(r.timer);d.ok?r.resolve(d.result):r.reject(Error(d.result||'editor'));});
 function command(action,value={}){if(!frame)return Promise.reject(Error('closed'));const id=String(++seq);return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{commands.delete(id);reject(Error('editor slow'));},30000);commands.set(id,{resolve,reject,timer});frame.contentWindow.postMessage({kind:'mihwar-step-command',id,action,...value},editorOrigin);});}
 async function editor(draft,sourceLabel,local=null){
  unmount();const run=++epoch;set(draft?'جاري فتح المسودة…':'اختار ملف STEP من داخل المحرر.');
  if(sourceLabel)set('ده رابط مشاهدة قديم. عشان تعدّل، اختار ملف STEP الأصلي لـ '+sourceLabel+'. هنحفظه كمسودة جديدة، واللينك القديم هيفضل زي ما هو.');
  const f=document.createElement('iframe');f.title='محرر STEP';f.sandbox='allow-scripts allow-same-origin allow-downloads';
  const ok=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('editor slow')),18000);ready=()=>{clearTimeout(timer);resolve();};});frame=f;slot().hidden=false;note().setAttribute('aria-live','off');if(footer())footer().hidden=false;f.src=editorOrigin+'/?tool=1';slot().append(f);onEditor?.();
  if(draft){rememberDraft(draft);if(clientUrl(current)){showClient(current,{pending:false,scroll:false});actionButtons(false);}}
  try{await ok;if(run!==epoch)return;editorReady=true;if(draft){await command('open',{name:draft.name,buffer:decode(draft.source),state:draft.state,flags:draft.flags});if(run!==epoch)return;rememberDraft(draft);if(clientUrl(current)){showClient(current,{pending:false,scroll:false});set('الرابط المنشور محفوظ.');}else if(current?.pending)set('محاولة النشر السابقة لسه قيد التحقق.');else set('المسودة مفتوحة للتعديل.');}else if(local){const imported=await command('open',{name:local.name,buffer:local.buffer,state:{unit:'mm',up:'y',title:local.title},flags:{off:false,parts:false}});if(run!==epoch)return;if(!imported?.parts)throw Error('empty model');set(`اتفتح نموذج الخزانة في المحرر: ${imported.parts} قطع. لسه ما اتحفظش ولا اتنشر.`);}actionButtons(true);}catch{if(run===epoch)set('تعذّر فتح المحرر.');}
 }
 function clientUrl(info){try{const u=new URL(info.url);if(!/^room-[a-f0-9]{24}$/.test(info.slug))return null;const site=location.hostname==='127.0.0.1'?location.origin:'https://ahmedkopho-bit.github.io';const expected=new URL('/room-3d/'+info.slug+'/',site);if(u.href!==expected.href)return null;return u.href;}catch{return null;}}
 function rememberDraft(d){current={id:d.id,rev:d.rev,slug:d.slug,...(clientUrl(d)?{url:d.url}:{}),...((d.phase==='publishing'||d.state==='publishing')?{pending:true}:{})};}
 function displayedLink(info,text='افتح رابط العميل'){const url=clientUrl(info);if(!url)return null;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=text;return a;}
 function showClient(info,{pending=true,scroll=true,fixture=false}={}){
  const a=displayedLink(info,fixture?'افتح رابط العميل التجريبي':'افتح رابط العميل');if(!a)return false;
  const box=document.createElement('div');box.className='step-client-link';
  const p=document.createElement('p');p.textContent=fixture?'ده رابط محلي للاختبار فقط.':pending?'رابط العميل اتعمل. لو ما فتحش فورًا، استنى لحد ما الموقع يحدّث النشر.':'ده رابط العميل المحفوظ للمشروع ده.';
  const url=document.createElement('input');url.type='text';url.readOnly=true;url.setAttribute('aria-label','رابط العميل');url.value=a.href;url.dir='ltr';
  const actions=document.createElement('div');actions.className='step-actions';
  const copy=button('انسخ رابط العميل',async()=>{try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(url.value);set('تم نسخ رابط العميل.');}catch{url.focus();url.select();set('الرابط متحدد. انسخه من الخانة.');}});
  actions.append(copy,a);box.append(p,url,actions);review().hidden=false;review().replaceChildren(box);
  if(scroll)review().scrollIntoView({block:'nearest'});return true;
 }
 async function manageGrant(canManage){
  const panel=get('step-engineer-access'),label=get('step-engineer-state'),toggle=get('step-engineer-toggle'),run=epoch;panel.hidden=!canManage;if(!canManage)return;
  const render=data=>{if(!data||typeof data.engineer!=='string'||typeof data.enabled!=='boolean')throw Error();label.textContent=data.engineer+' · '+(data.enabled?'الصلاحية مفعّلة':'الصلاحية مقفولة');toggle.textContent=data.enabled?'أوقف صلاحية المهندس':'فعّل صلاحية المهندس';toggle.disabled=false;
   toggle.onclick=async()=>{const at=epoch;toggle.disabled=true;try{const confirmed=await send(grantRoute,'POST',{enabled:!data.enabled});if(at===epoch)render(confirmed);}catch{if(at===epoch){label.textContent='تعذّر تأكيد حالة الصلاحية. افتح القسم من جديد قبل المحاولة.';toggle.disabled=true;}}};
  };
  toggle.disabled=true;toggle.onclick=null;label.textContent='جاري قراءة صلاحية المهندس…';
  try{const state=await json(grantRoute);if(run===epoch)render(state);}catch{if(run===epoch)label.textContent='حالة صلاحية المهندس مش متاحة الآن.';}
 }
 function line(text){const li=document.createElement('li');li.append(document.createTextNode(text+' '));get('step-list').append(li);return li;}
 function button(label,cb){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=cb;return b;}
 async function list(preserve=false){const run=epoch,d=await json(route);if(run!==epoch)return;editorOrigin=checkOrigin(d.editorOrigin);top().hidden=false;get('step-list').replaceChildren();const labels={open:'مفتوح',locked:'مقفول',unknown:'الحالة غير متاحة',published:'تم الإرسال للنشر',publishing:'حالة النشر قيد المراجعة',draft:'مسودة خاصة'};
  for(const x of d.rooms||[]){const li=line(x.label+' · '+(labels[x.state]||labels.unknown));li.append(button('أرفق STEP للتعديل',()=>editor(null,x.label)));}
  if(!Array.isArray(d.rooms))line('حالة الروابط القديمة مش متاحة حالياً.');
  for(const x of d.drafts){const li=line(x.title+' · '+labels[x.state]);const link=x.state==='published'&&displayedLink(x);if(link)li.append(link,document.createTextNode(' '));if(allowRender)li.append(button('إنشاء ريندر خاص',()=>openPrivateRender?.('stp-'+x.id)));li.append(button('افتح للتعديل',async()=>{const old=epoch;try{const x2=await json(route+'/drafts/'+x.id);if(old===epoch)editor({...x2,phase:x.state},null);}catch{if(old===epoch)set('المسودة مش متاحة.');}}));}
  if(!preserve)set(d.fixture?'نسخة اختبار محلية. مفيش نشر على الإنترنت.':'اختار مشروع أو افتح محرر STEP.');return d;
 }
 async function save(){const active=current,run=epoch;const x=await command('snapshot');if(run!==epoch)throw Error('closed');
  if(!(x?.buffer instanceof ArrayBuffer)||x.buffer.byteLength<1)throw Error('import-required');
  if(x.buffer.byteLength>11*1024*1024)throw Error('source-too-large');
  const draft={name:x.name,source:encode(x.buffer),state:x.state,flags:x.flags};const saved=active?await send(route+'/drafts/'+active.id,'POST',{...draft,rev:active.rev}):await send(route+'/drafts','POST',draft);if(run===epoch)rememberDraft(saved);return {...saved,access:x.flags};
 }
 const explain=e=>{
  if(e?.message==='import-required')return 'حمّل ملف STEP في المحرر الأول، وبعدين جرّب النشر.';
  if(e?.message==='source-too-large')return 'ملف STEP أكبر من حد الحفظ الحالي (11 ميجابايت). استخدم نسخة أخف من الملف.';
  if(e?.message==='editor-unavailable')return 'المحرر ما قدرش يجهّز نموذج العرض. جرّب إعادة التحويل أولًا، أو جرّب نسخة أخف.';
  if(e?.message==='editor slow')return 'تجهيز النموذج أخد وقت أطول من المتوقع. استنى لحد ما التحميل يخلص وجرب من جديد.';
  if(e?.status===401||e?.status===403)return 'اتأكد إنك مسجل دخول وإن صلاحية النشر مفعّلة للحساب.';
  if(e?.status===413)return 'حجم النموذج أو ملفات العرض أكبر من الحد المسموح. جرّب نسخة أخف.';
  if(e?.status===409)return 'المسودة اتحركت أو معاينة النشر انتهت. افتح أحدث نسخة قبل المحاولة.';
  if(e?.status===429)return 'الخدمة مشغولة مؤقتًا. ما اتعملش نشر. حاول تاني بعد شوية.';
  if(e?.status===400)return 'في إعداد أو ملف عرض مش مقبول. راجع اسم المشروع والنموذج وجرب تاني.';
  return 'ما اتأكدناش من تجهيز معاينة النشر. افتح أحدث نسخة قبل المحاولة.';
 };
 get('step-new').onclick=()=>editor(null,null);
 const privateRender=async()=>{
  const run=epoch;if(!allowRender||!editorReady||busy)return;
  if(current?.id){openPrivateRender?.('stp-'+current.id);return;}
  busy=true;actionButtons(false);set('جاري حفظ ملف STEP الخاص قبل فتح استوديو الرندر…');
  try{const saved=await save();if(run===epoch)openPrivateRender?.('stp-'+saved.id);}
  catch(e){if(run===epoch)set(explain(e));}finally{if(run===epoch){busy=false;actionButtons(true);}}
 };
 for(const id of ['step-render','step-render-bottom'])get(id).onclick=privateRender;
 get('step-save').onclick=async()=>{const run=epoch;actionButtons(false);review().hidden=true;try{await save();if(run!==epoch)return;await list(true);if(run!==epoch)return;if(clientUrl(current))showClient(current,{pending:false,scroll:false});set('المسودة اتحفظت بشكل خاص.');}catch(e){if(run===epoch)set(explain(e));}finally{if(run===epoch)actionButtons(true);}};
 const prepare=async()=>{
  const run=epoch;if(!frame||slot().inert||busy)return;
  if(clientUrl(current)){showClient(current,{pending:false});set('اللينك المنشور محفوظ. عشان تعمل لينك جديد، ابدأ مسودة جديدة.');return;}
  if(!editorReady)return;
  if(current?.pending){set('محاولة النشر السابقة لسه قيد التحقق. افتح حالة المشروع من القائمة قبل أي محاولة جديدة.');return;}
  busy=true;actionButtons(false);slot().inert=true;let reviewing=false;review().hidden=true;set('جاري تجهيز معاينة النشر…');
  try{
   const saved=await save();if(run!==epoch)return;
   if(clientUrl(saved)){showClient(saved,{pending:false});set('الرابط المنشور محفوظ.');return;}
   if(saved.state==='publishing'){set('محاولة النشر السابقة لسه قيد التحقق. ما تضغطش نشر تاني لنفس المشروع.');return;}
   const out=await command('publish-bundle');if(run!==epoch)return;
   const path=route+'/drafts/'+saved.id;
   const ready=await send(path+'/prepare','POST',{rev:saved.rev,files:out.files.map(x=>({name:x.name,data:encode(x.data)}))});if(run!==epoch)return;
   if(!clientUrl(ready)||ready.slug!==saved.slug||typeof ready.ticket!=='string'||typeof ready.digest!=='string')throw Error('unverified preview');
   reviewing=true;review().hidden=false;review().replaceChildren();const text=document.createElement('p');text.textContent=(ready.fixture?'محاكاة نشر محلية فقط: ':'أي شخص معاه اللينك يقدر يشوفه: ')+ready.title;const link=document.createElement('code');link.dir='ltr';link.textContent=ready.url;review().append(text,link);if(saved.access?.off||saved.access?.until){const access=document.createElement('p');access.textContent=saved.access.off?'إعدادات المشروع بتخلي الرابط مقفول على العميل. راجعها لو عايز يبدأ مفتوح.':'إعدادات المشروع بتقفل الرابط تلقائيًا في '+saved.access.until+'.';review().append(access);}
   let deciding=false;const yes=button(ready.fixture?'أكد النشر التجريبي':'أكد نشر رابط العميل',async()=>{
    if(deciding||run!==epoch)return;deciding=true;yes.disabled=true;cancel.disabled=true;set('جاري تسجيل نشر رابط العميل…');
    try{
     let done,readBack=false;
     try {done=await send(path+'/publish','POST',{ticket:ready.ticket,digest:ready.digest,confirm:true});}
     catch(err){const status=await json(path).catch(()=>null);if(status?.slug!==ready.slug||clientUrl(status)!==ready.url)throw err;done=status;readBack=true;}
     if(run!==epoch)return;
     if(done.url!==ready.url||!clientUrl({...ready,url:done.url}))throw Error('unverified publication');
     current={...current,url:done.url,...(Number.isInteger(done.rev)?{rev:done.rev}:{})};busy=false;showClient(current,{fixture:ready.fixture===true});slot().inert=false;actionButtons(true);
     const workspace=await list(true).catch(()=>null);if(run===epoch){const row=workspace?.drafts?.find(d=>d.id===saved.id&&d.rev===saved.rev+2&&clientUrl(d)===ready.url);if(row&&current?.id===row.id)current.rev=row.rev;set(ready.fixture?'النشر التجريبي تم. الرابط محلي فقط.':readBack?'اتأكدنا من رابط العميل من حالة المشروع.':'رابط العميل اتعمل واتحفظ.');}
    }catch(err){if(run===epoch){yes.disabled=true;current={...current,pending:true};busy=false;slot().inert=false;actionButtons(true);await list(true).catch(()=>{});if(run!==epoch)return;set(err?.status===409?'معاينة النشر انتهت أو العملية لسه قيد التحقق. ارجع لأحدث مسودة قبل المحاولة.':'ما اتأكدناش من النشر. ما تعيدش النشر قبل ما تفتح حالة المشروع من جديد.');}}
   });
   const cancel=button('إلغاء',async()=>{if(deciding||run!==epoch)return;deciding=true;yes.disabled=true;cancel.disabled=true;try{await send(path+'/cancel','POST',{ticket:ready.ticket});if(run!==epoch)return;review().hidden=true;review().replaceChildren();busy=false;slot().inert=false;actionButtons(true);set('النشر اتلغى؛ المسودة لسه خاصة.');}catch{if(run===epoch){review().hidden=true;busy=false;slot().inert=false;actionButtons(true);set('ما اتأكدناش من إلغاء المعاينة. ما اتبعتش طلب للنشر.');}}});review().append(yes,cancel);
   set('راجع الاسم واللينك قبل التأكيد.');review().scrollIntoView({block:'nearest'});yes.focus({preventScroll:true});
  }catch(e){if(run===epoch)set(explain(e));}finally{if(run===epoch&&!reviewing){busy=false;slot().inert=false;actionButtons(true);}}
 };
 get('step-prepare').onclick=prepare;const bottom=get('step-prepare-bottom');if(bottom)bottom.onclick=prepare;
 return {close,presentEditor(on){if(!frame)return;slot().hidden=!on;if(on)note().setAttribute('aria-live','off');else note().removeAttribute('aria-live');if(footer())footer().hidden=!on;if(!on&&!busy){review().hidden=true;slot().inert=false;}actionButtons(on&&!slot().inert&&editorReady);},async show({engineer=false,canManage=false,privateRender=false}={}){allowRender=privateRender;route=engineer?engineerRoute:ownerRoute;try{await list();await manageGrant(canManage);}catch{set('مشروعات STEP مش متاحة دلوقتي.');}},async openLocalStep(source){if(!(source?.buffer instanceof ArrayBuffer)||source.buffer.byteLength<1||source.buffer.byteLength>12000000||typeof source.name!=='string'||source.name.length>150||!source.name.endsWith('.step'))throw Error('source');const run=epoch;route=ownerRoute;await list();if(run!==epoch)return;return editor(null,null,source);}};
};
