'use strict';
window.mihwarStepUI=({get,request,json,onEditor})=>{
 const ownerRoute='/api/owner/step/workspace',engineerRoute='/api/engineer/step/workspace',grantRoute='/api/owner/step/engineer-access';let route=ownerRoute,privateOnly=false;const top=()=>get('step-tools');const slot=()=>get('step-frame-slot');const note=()=>get('step-status');const review=()=>get('step-publish-review');
 let epoch=0,frame=null,editorOrigin=null,ready=null,current=null,editorReady=false;const commands=new Map();let seq=0;
 const body=(method,value)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
 const send=(path,method,value)=>request(path,body(method,value)).then(r=>r.json());
 const set=s=>note().textContent=s;
 const encode=value=>{const bytes=new Uint8Array(value);let out='';for(let p=0;p<bytes.length;p+=0x6000)out+=btoa(String.fromCharCode(...bytes.subarray(p,p+0x6000)));return out;};
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 const actionButtons=on=>{get('step-save').disabled=!on;get('step-prepare').disabled=!on||privateOnly;};
 function unmount(){for(const p of commands.values()){clearTimeout(p.timer);p.reject(Error('closed'));}commands.clear();frame=null;ready=null;current=null;editorReady=false;slot().replaceChildren();slot().hidden=true;slot().inert=false;actionButtons(false);review().hidden=true;review().replaceChildren();}
 function close(){epoch++;unmount();top().hidden=true;get('step-engineer-access').hidden=true;}
 function checkOrigin(value){const proven=new URL(value);if(proven.origin!==value||proven.origin===location.origin)throw Error('invalid editor origin');if(proven.protocol!=='https:'&&!(location.hostname==='127.0.0.1'&&proven.hostname==='127.0.0.1'&&proven.protocol==='http:'))throw Error('invalid editor origin');return proven.origin;}
 addEventListener('message',e=>{if(e.origin!==editorOrigin||!frame||e.source!==frame.contentWindow||!e.data)return;const d=e.data;if(d.kind==='mihwar-step-boot'){const target=frame,run=epoch;if(typeof d.nonce!=='string'||!/^[a-f0-9]{32}$/.test(d.nonce))return;json(route+'/editor-access?nonce='+d.nonce).then(ticket=>{if(run===epoch&&frame===target)target.contentWindow.postMessage({kind:'mihwar-step-permit',ticket},editorOrigin);}).catch(()=>{if(run===epoch)set('تعذّر التحقق من صلاحية المحرر.');});return;}if(d.kind==='mihwar-step-ready'){ready?.();return;}if(d.kind!=='mihwar-step-result'||!commands.has(d.id))return;const r=commands.get(d.id);commands.delete(d.id);clearTimeout(r.timer);d.ok?r.resolve(d.result):r.reject(Error(d.result||'editor'));});
 function command(action,value={}){if(!frame)return Promise.reject(Error('closed'));const id=String(++seq);return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{commands.delete(id);reject(Error('editor slow'));},30000);commands.set(id,{resolve,reject,timer});frame.contentWindow.postMessage({kind:'mihwar-step-command',id,action,...value},editorOrigin);});}
 async function editor(draft,sourceLabel,local=null){
  unmount();const run=++epoch;set(draft?'جاري فتح المسودة…':'اختار ملف STEP من داخل المحرر.');
  if(sourceLabel)set('ده رابط مشاهدة قديم. عشان تعدّل، اختار ملف STEP الأصلي لـ '+sourceLabel+'. هنحفظه كمسودة جديدة، واللينك القديم هيفضل زي ما هو.');
  const f=document.createElement('iframe');f.title='محرر STEP';f.sandbox='allow-scripts allow-same-origin allow-downloads';
  const ok=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('editor slow')),18000);ready=()=>{clearTimeout(timer);resolve();};});frame=f;slot().hidden=false;f.src=editorOrigin+'/?tool=1';slot().append(f);onEditor?.();
  try{await ok;if(run!==epoch)return;editorReady=true;if(draft){await command('open',{name:draft.name,buffer:decode(draft.source),state:draft.state,flags:draft.flags});if(run!==epoch)return;current={id:draft.id,rev:draft.rev,slug:draft.slug};set('المسودة مفتوحة للتعديل.');}else if(local){const imported=await command('open',{name:local.name,buffer:local.buffer,state:{unit:'mm',up:'y',title:local.title},flags:{off:false,parts:false}});if(run!==epoch)return;if(!imported?.parts)throw Error('empty model');set(`اتفتح نموذج الخزانة في المحرر: ${imported.parts} قطع. لسه ما اتحفظش ولا اتنشر.`);}actionButtons(true);}catch{if(run===epoch)set('تعذّر فتح المحرر.');}
 }
 function displayedLink(info){try{const u=new URL(info.url);if(!/^room-[a-f0-9]{24}$/.test(info.slug)||u.href!==new URL('../'+info.slug+'/',location.href).href)return null;const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='افتح رابط العميل';return a;}catch{return null;}}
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
  for(const x of d.drafts){const li=line(x.title+' · '+labels[x.state]);const link=x.state==='published'&&displayedLink(x);if(link)li.append(link,document.createTextNode(' '));li.append(button('افتح للتعديل',async()=>{const old=epoch;try{const x2=await json(route+'/drafts/'+x.id);if(old===epoch)editor(x2);}catch{if(old===epoch)set('المسودة مش متاحة.');}}));}
  if(!preserve)set(d.fixture?'نسخة اختبار محلية. مفيش نشر على الإنترنت.':'اختار مشروع أو افتح محرر STEP.');
 }
 async function save(){const x=await command('snapshot'); const draft={name:x.name,source:encode(x.buffer),state:x.state,flags:x.flags};const saved=current?await send(route+'/drafts/'+current.id,'POST',{...draft,rev:current.rev}):await send(route+'/drafts','POST',draft);current={id:saved.id,rev:saved.rev,slug:saved.slug};return saved;}
 get('step-new').onclick=()=>editor(null,null);
 get('step-save').onclick=async()=>{const run=epoch;actionButtons(false);review().hidden=true;try{await save();if(run!==epoch)return;await list(true);set('المسودة اتحفظت بشكل خاص.');}catch{if(run===epoch)set('الحفظ ما تمش. اتأكد إن ملف STEP اتحمّل، أو افتح آخر نسخة وجرب تاني.');}finally{if(run===epoch)actionButtons(true);}};
 get('step-prepare').onclick=async()=>{if(privateOnly)return;const run=epoch;actionButtons(false);slot().inert=true;let reviewing=false;review().hidden=true;set('جاري تجهيز معاينة النشر…');try{
  const saved=await save();if(run!==epoch)return;if(saved.state==='published'){set('اللينك المنشور محفوظ. عشان تعمل لينك جديد، ابدأ مسودة جديدة.');return;}
  const out=await command('publish-bundle');if(run!==epoch)return;const path=route+'/drafts/'+saved.id;
  const ready=await send(path+'/prepare','POST',{rev:saved.rev,files:out.files.map(x=>({name:x.name,data:encode(x.data)}))});if(run!==epoch)return;
  reviewing=true;review().hidden=false;review().replaceChildren();const text=document.createElement('p');text.textContent=(ready.fixture?'محاكاة نشر محلية فقط: ':'أي شخص معاه اللينك يقدر يشوفه: ')+ready.title+' · '+ready.slug;const link=document.createElement('code');link.dir='ltr';link.textContent=ready.url;review().append(text,link);
  const yes=button(ready.fixture?'أكد النشر التجريبي':'أكد النشر للعميل',async()=>{yes.disabled=true;try{
    const done=await send(path+'/publish','POST',{ticket:ready.ticket,digest:ready.digest,confirm:true});if(run!==epoch)return;
    const u=new URL(done.url);if(!/^room-[a-f0-9]{24}$/.test(ready.slug)||u.href!==ready.url||!(u.protocol==='https:'||location.hostname==='127.0.0.1'&&u.hostname==='127.0.0.1'))throw Error();
    const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=ready.fixture?'افتح لينك العميل التجريبي':'افتح لينك العميل لما يكون جاهز';review().replaceChildren(a);slot().inert=false;actionButtons(true);await list(true);set(ready.fixture?'النشر التجريبي تم. اللينك محلي فقط.':'ملفات العميل اتسجلت. الموقع ممكن ياخد وقت عشان يحدّث اللينك.');
   }catch{if(run===epoch){yes.disabled=false;set('النشر مش متحقق. ما فيش تأكيد بإنشاء لينك.');}}});
  review().append(yes,button('إلغاء',async()=>{try{await send(path+'/cancel','POST',{ticket:ready.ticket});if(run!==epoch)return;review().hidden=true;review().replaceChildren();slot().inert=false;actionButtons(true);set('النشر اتلغى؛ المسودة لسه خاصة.');}catch{if(run===epoch)set('تعذّر تأكيد الإلغاء. ما اتعملش نشر من غير ضغط تأكيد.');}}));set('راجع الاسم واللينك قبل التأكيد.');review().scrollIntoView({block:'nearest'});
 }catch{if(run===epoch)set('معاينة النشر ما اتجهزتش. اللينكات الحالية ما اتغيرتش.');}finally{if(run===epoch&&!reviewing){slot().inert=false;actionButtons(true);}}};
 return {close,presentEditor(on){if(!frame)return;slot().hidden=!on;if(!on){review().hidden=true;slot().inert=false;}actionButtons(on&&!slot().inert&&editorReady);},async show({engineer=false,canManage=false,privateDraft=false}={}){route=engineer?engineerRoute:ownerRoute;privateOnly=privateDraft===true;get('step-prepare').hidden=privateOnly;try{await list();await manageGrant(canManage);}catch{set('مشروعات STEP مش متاحة دلوقتي.');}},async openLocalStep(source){if(!(source?.buffer instanceof ArrayBuffer)||source.buffer.byteLength<1||source.buffer.byteLength>12000000||typeof source.name!=='string'||source.name.length>150||!source.name.endsWith('.step'))throw Error('source');const run=epoch;route=ownerRoute;await list();if(run!==epoch)return;return editor(null,null,source);}};
};
