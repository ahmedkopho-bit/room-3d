'use strict';
window.mihwarStepUI=({get,request,json,onEditor,openPrivateRender})=>{
 const ownerRoute='/api/owner/step/workspace', engineerRoute='/api/engineer/step/workspace',grantRoute='/api/owner/step/engineer-access';
 let route=ownerRoute,privateOnly=false,editorOrigin='',shareMode='disabled',canRender=false,epoch=0,seq=0,frame=null,loaded=false,readyState=null,readyTimer=null,current=null,busy=false,previewStop=null;
 let shop=null,drawingOwner=false,closingPrint=null;
 const commands=new Map(),top=()=>get('step-tools'),slot=()=>get('step-frame-slot'),note=()=>get('step-status'),review=()=>get('step-publish-review'),footer=()=>get('step-publish-footer');
 const encode=value=>{const bytes=value instanceof Uint8Array?value:new Uint8Array(value);let out='';for(let p=0;p<bytes.length;p+=0x6000)out+=btoa(String.fromCharCode(...bytes.subarray(p,p+0x6000)));return out;};
 const decode=s=>{const raw=atob(s),output=new Uint8Array(raw.length);for(let p=0;p<raw.length;p++)output[p]=raw.charCodeAt(p);return output.buffer;};
 const body=value=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
 const write=async (path,v)=>(await request(path,body(v))).json();
 const e=(tag,text,attrs={})=>{const node=document.createElement(tag);node.textContent=text;for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;};
 const b=(text,cb)=>{const node=e('button',text,{type:'button'});node.onclick=cb;return node;};
 const qaRoute='/api/owner/step/fresh-v1',qaId=/^pm1_[a-f0-9]{32}$/,qaLabel='Mihwar QA - new delete test';
 let qaEditor=false,qaBox=null,qaRow=null,qaMode=false;
 const qaPanel=()=>get('step-qa-controls');
 const idPattern=/^[a-f0-9]{24}$/;
 function status(text){note().textContent=text;const bottom=get('step-publish-status');if(bottom)bottom.textContent=text;}
 let hasProjectTrash=false,savedSnapshot=null,libraryTrashPending=false;const fingerprint=x=>x?.buffer instanceof ArrayBuffer?JSON.stringify([x.name,encode(x.buffer),x.state,x.flags]):null;
 const nativeTrash=window.MihwarProjectLifecycle?.mount({editor:get('step-save').parentElement,library:get('step-list').parentElement,allowed:()=>hasProjectTrash&&!qaEditor&&!top().hidden,existing:()=>current?{id:current.id,version:String(current.rev)+'.'+current.generation,title:current.title,generation:current.generation,rev:current.rev,ready:!!frame&&loaded&&!busy&&!current.pending&&!slot().hidden}:null,read:p=>json(route+'/drafts'+p),write:(p,x)=>write(route+'/drafts'+p,x),beforeTrash:async()=>savedSnapshot!==null&&fingerprint(await command('snapshot'))===savedSnapshot,onTrash:async()=>{unmount();await list();},onRestore:async()=>list(true),report:text=>{note().textContent=text;const bottom=get('step-publish-status');if(bottom)bottom.textContent='';}});
 function controls(){nativeTrash?.sync();
  const on=!!frame&&loaded&&!busy&&!slot().hidden;
  get('step-save').disabled=!on||!!current?.pending||qaEditor&&!!qaRow?.ready;
  const draw=get('step-drawings');if(draw){draw.hidden=!drawingOwner||qaEditor;draw.disabled=!on;}
  for(const key of ['step-render','step-render-bottom']){const x=get(key);if(x){x.hidden=!canRender||qaEditor;x.disabled=!on;}}
  const canShare=!privateOnly&&shareMode==='managed'&&!qaEditor;
  for(const key of ['step-prepare','step-prepare-bottom']){const x=get(key);if(x){x.hidden=!canShare;x.disabled=!on;x.textContent='نشر رابط للعميل';}}
  frame?.contentWindow?.postMessage({kind:'mihwar-step-publish-entry-state',available:canShare,ready:on&&canShare},editorOrigin);
  const sr=get('step-publish-help');if(sr){sr.textContent=!privateOnly&&shareMode==='managed'?'اختار مين يقدر يشوف العرض، وحدد وقت الانتهاء. مفيش رابط قبل تأكيدك.':'مشاركة الروابط الجديدة مش مفعّلة دلوقتي. الحفظ الخاص يظل متاح.';sr.hidden=!frame;}
 }
 function clearReview(){previewStop?.();previewStop=null;review().replaceChildren();review().hidden=true;}
 function unmount(){cancelLibraryTrash?.();savedSnapshot=null;
  shop?.close();closingPrint?.();closingPrint=null;
  clearTimeout(readyTimer);readyState?.reject(Error('closed'));readyState=null;
  for(const c of commands.values()){clearTimeout(c.timer);c.reject(Error('closed'));}commands.clear();frame=null;loaded=false;current=null;busy=false;slot().replaceChildren();slot().hidden=true;slot().inert=false;footer().hidden=true;clearReview();controls();
 }
 function close(){drawingOwner=false;hasProjectTrash=false;qaMode=false;qaBox=null;qaRow=null;qaEditor=false;qaPanel()?.remove();epoch++;unmount();top().hidden=true;get('step-engineer-access').hidden=true;}
 function checkedOrigin(value){const u=new URL(value);if(u.origin!==value||u.origin===location.origin)throw Error('invalid origin');if(u.protocol!=='https:'&&!(location.hostname==='127.0.0.1'&&u.hostname==='127.0.0.1'&&u.protocol==='http:'))throw Error('invalid origin');return u.origin;}
 addEventListener('message',event=>{
  if(!frame||event.origin!==editorOrigin||event.source!==frame.contentWindow||!event.data)return;const d=event.data;
  if(d.kind==='mihwar-step-publish-entry-init'){controls();return;}
  if(d.kind==='mihwar-step-publish-entry-open'){share(true);return;}
  if(d.kind==='mihwar-step-boot'){
   const target=frame,run=epoch;if(typeof d.nonce!=='string'||!/^[a-f0-9]{32}$/.test(d.nonce))return;
   void json(route+'/editor-access?nonce='+d.nonce).then(ticket=>{if(run===epoch&&target===frame)target.contentWindow.postMessage({kind:'mihwar-step-permit',ticket},editorOrigin);}).catch(()=>{if(run===epoch){status('تعذّر تأكيد صلاحية المحرر.');readyState?.reject(Error('editor-permission'));}});return;
  }
  if(d.kind==='mihwar-step-ready'){readyState?.resolve();return;}
  if(d.kind==='mihwar-step-state'){
   if(busy)return;
   if(d.status==='converting'){loaded=false;controls();status('جاري تحويل الملف داخل محرر STEP…');}
   if(d.status==='loaded'){loaded=true;controls();status('الموديل جاهز. احفظه بشكل خاص قبل مشاركته.');}
   if(d.status==='invalid'){loaded=d.usable===true;controls();status('الملف الجديد ما اتفتحش. راجع الرسالة في المحرر.');}return;
  }
  if(d.kind!=='mihwar-step-result'||!commands.has(d.id))return;const c=commands.get(d.id);commands.delete(d.id);clearTimeout(c.timer);d.ok?c.resolve(d.result):c.reject(Error(d.result||'editor'));
 });
 function command(action,extra={}){
  if(!frame)return Promise.reject(Error('closed'));const id=String(++seq);
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{commands.delete(id);reject(Error('editor-slow'));},action==='open'?180000:90000);commands.set(id,{resolve,reject,timer});frame.contentWindow.postMessage({kind:'mihwar-step-command',id,action,...extra},editorOrigin);});
 }
 function oldUrl(info){try{if(!/^room-[a-f0-9]{24}$/.test(info?.slug))return '';const u=new URL(info.url);return u.href===new URL('/room-3d/'+info.slug+'/',location.origin).href?u.href:'';}catch{return '';}}
 function shareUrl(value,mode){try{const u=new URL(value);if(u.origin!==location.origin||u.search)return '';const key=new URLSearchParams(u.hash.slice(1));const pub=mode==='public';return u.pathname===(pub?'/room-3d/engineers/step-share.html':'/room-3d/engineers/')&&/^[A-Za-z0-9_-]{43}$/.test(key.get(pub?'key':'stepShare')||'')&&[...key].length===1?u.href:'';}catch{return '';}}
 function link(href,text){return e('a',text,{href,target:'_blank',rel:'noopener noreferrer'});}
 function track(d){current={id:d.id,rev:d.rev,generation:d.archiveGeneration??0,slug:d.slug,title:d.title,old:oldUrl(d),pending:d.phase==='publishing'||d.state==='publishing'};}
 async function editor(draft=null,sourceLabel='',local=null,qa=false){
  qaEditor=qa;unmount();const run=++epoch;busy=true;slot().hidden=false;footer().hidden=false;
  if(draft&&!qa)track(draft);
  const loader=e('p',draft?'جاري استرجاع الموديل والإعدادات…':'جاري تحميل محرر STEP…',{class:'step-inline-loader',role:'status'});slot().append(loader);status('جاري فتح محرر STEP…');
  const f=e('iframe','',{title:'محرر STEP',sandbox:'allow-scripts allow-same-origin allow-downloads'});f.hidden=true;frame=f;
  const go=new Promise((resolve,reject)=>{readyState={resolve,reject};readyTimer=setTimeout(()=>reject(Error('editor-slow')),22000);});
  f.src=editorOrigin+'/?tool=1';slot().append(f);onEditor?.();controls();
  try{
   await go;if(run!==epoch)return;clearTimeout(readyTimer);readyState=null;loader.hidden=true;f.hidden=false;
   if(draft||local){
    const arg=draft?{name:draft.name,buffer:decode(draft.source),converted:draft.converted?decode(draft.converted):undefined,state:draft.state,flags:draft.flags}:{name:local.name,buffer:local.buffer,state:{unit:'mm',up:'y',title:local.title},flags:{}};
    const opened=await command('open',arg);if(run!==epoch)return;if(!opened?.parts)throw Error('editor-unavailable');loaded=true;if(draft&&!qa){const x=await command('snapshot');if(run!==epoch)return;savedSnapshot=fingerprint(x);}
    status(draft?(draft.converted?'اتفتح نفس الموديل المحفوظ وإعداداته.':'اتفتح ملف المسودة القديمة من المصدر. احفظها لتثبيت الموديل والإعدادات بالصيغة الجديدة.'):'النموذج جاهز، لسه ما اتحفظش.');
    if(draft&&!qa&&shareMode==='managed')await readCurrentShare(false).catch(()=>{});
   }else status(sourceLabel?'ده رابط قديم. ارفع ملف STEP الأصلي عشان تفتح مشروع منفصل.':'اختر ملف STEP أو STP من داخل المحرر.');
  }catch(err){if(run===epoch){loader.hidden=false;f.hidden=true;loader.textContent=err.message==='editor-permission'?'صلاحية فتح المحرر غير متاحة.':'تعذّر فتح نموذج المشروع. ملفك المحفوظ ما اتغيرش.';status(err.message==='model-invalid'?'الهندسة المحفوظة مش مقروءة. المصدر محفوظ من غير تغيير.':'تعذّر فتح المحرر. جرّب ترجع لقائمة المشاريع أو أعد المحاولة.');}}
  finally{if(run===epoch){busy=false;controls();}}
 }
 let cancelLibraryTrash=null;
 function confirmLibraryTrash(d,row){
  return new Promise(resolve=>{
   const box=e('div','',{role:'group','aria-label':'تأكيد نقل المشروع للمهملات'});
   const message=e('p','تنقل مشروع «'+d.title+'» للمهملات؟ تقدر تستعيده من المكتبة.');
   const finish=ok=>{box.remove();cancelLibraryTrash=null;resolve(ok);};
   const yes=b('أكد النقل للمهملات',()=>finish(true)),no=b('إلغاء',()=>{finish(false);queueMicrotask(()=>row.focus());});
   box.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();no.click();}});
   cancelLibraryTrash=()=>finish(false);box.append(message,yes,no);row.after(box);no.focus();
  });
 }
 async function trashSavedDraft(d,row){
  if(libraryTrashPending||route!==ownerRoute||!hasProjectTrash||qaMode||!row.isConnected)return;
  if(frame||busy){status('اقفل المحرر الأول من غير ما تفقد تعديلاتك، وبعدين ارجع للمكتبة.');return;}
  const run=epoch,base=ownerRoute+'/drafts/'+d.id;
  const valid=()=>run===epoch&&route===ownerRoute&&hasProjectTrash&&!qaMode&&!top().hidden&&row.isConnected&&!frame&&!busy;
  if(!valid())return;
  libraryTrashPending=true;row.disabled=true;
  try{
   const checked=async()=>{
    const v=await json(base+'/lifecycle');
    if(!valid())throw Error('closed');
    if(v?.id!==d.id||v?.state!=='active'||!Number.isSafeInteger(v?.rev)||v.rev!==d.rev||!Number.isSafeInteger(v?.generation)||v.generation<0||typeof v?.version!=='string'||!v.version)throw Error('changed');
    if(v.eligible!==true||d.slug!==null||d.state!=='draft')throw Error('unsupported');
    if(v.writable!==true||shareMode!=='managed'||!canRender)throw Error('protected');
    const [share,render]=await Promise.all([json(base+'/share-status'),json('/api/private-renders/projects/stp-'+d.id)]);
    if(!valid())throw Error('closed');
    if(share?.active!==null||render?.project?.id!=='stp-'+d.id||render.project.hasRenders!==false)throw Error('protected');
    return v;
   };
   const v=await checked();
   if(!await confirmLibraryTrash(d,row))return;
   const latest=await checked();
   if(!valid()||v.version!==latest.version||v.generation!==latest.generation)throw Error('changed');
   const receipt=await write(base+'/trash',{confirmed:true,generation:latest.generation,version:latest.version});
   if(!valid())return;
   if(receipt?.id!==d.id||receipt.state!=='trash'||receipt.generation!==latest.generation+1)throw Error('changed');
   await list(true);if(run===epoch)status('اتنقل المشروع للمهملات.');
  }catch(err){if(run===epoch&&row.isConnected&&err?.message!=='closed')status(err?.message==='unsupported'?'المسودة دي مش مؤهلة للنقل للمهملات. ما اتغيّرتش.':err?.message==='protected'?'المشروع محمي أو حالة الروابط والرندرات مش مؤكدة. ما اتنقلش للمهملات.':'ما اتأكدناش من العملية. حدّث المكتبة قبل ما تحاول تاني.');}
  finally{libraryTrashPending=false;if(row.isConnected)row.disabled=false;}
 }
 const labels={open:'مفتوح',locked:'مقفول',unknown:'حالة الرابط غير متاحة',published:'رابط قديم ثابت',publishing:'محاولة نشر قديمة معلّقة',draft:'مسودة خاصة'};
 async function list(preserve=false){
  const run=epoch,data=await json(route);if(run!==epoch)return null;cancelLibraryTrash?.();hasProjectTrash=data.projectTrash===true;editorOrigin=checkedOrigin(data.editorOrigin);shareMode=!privateOnly&&data.shareMode==='managed'?'managed':'disabled';top().hidden=false;
  const dest=get('step-list');dest.replaceChildren();const item=text=>{const li=e('li',text);dest.append(li);return li;};
  if(!Array.isArray(data.drafts))throw Error('unverified list');
  if(!data.drafts.length)item('لسه مفيش مشروعات STEP محفوظة. افتح المحرر وحوّل ملفك، وبعدها اختر «احفظ مسودة».');
  for(const d of data.drafts){
   if(!idPattern.test(d.id))continue;const li=item(d.title+' · '+(labels[d.state]||'مسودة خاصة')+' ');const url=oldUrl(d);if(url)li.append(link(url,'افتح الرابط القديم'));if(d.sourceAvailable===false){li.append(e('span','الأصل غير متاح لهذه العضوية. السجل لم يتغيّر.'));continue;}li.append(b('افتح للتعديل',()=>void openDraft(d)));
   if(canRender)li.append(b('إنشاء ريندر خاص',()=>openPrivateRender?.('stp-'+d.id)));
   if(route===ownerRoute&&hasProjectTrash&&!qaMode){const trash=b('حذف المشروع',()=>void trashSavedDraft(d,trash));trash.setAttribute('aria-label','حذف المشروع: '+d.title+' (نقل للمهملات)');li.append(trash);}
  }
  for(const x of data.rooms||[]){const li=item(x.label+' · '+(labels[x.state]||labels.unknown)+' ');li.append(b('أرفق STEP للتعديل',()=>void editor(null,x.label)));}
  if(!Array.isArray(data.rooms))item('حالة الروابط القديمة مش متاحة حاليًا.');
  if(!preserve)status('مكتبة STEP الخاصة. اختار مشروع أو افتح المحرر.');controls();return data;
 }
 async function openDraft(d){
  if(!d?.id||!idPattern.test(d.id)||busy)return;const run=epoch;busy=true;controls();status('جاري قراءة المسودة…');
  try{const data=await json(route+'/drafts/'+d.id);if(run===epoch)await editor({...data,phase:d.state});}
  catch(err){if(run===epoch)status(err?.status===404?'المسودة مش متاحة لحسابك. المحرر الحالي ما اتغيرش.':'تعذّر قراءة الملف المحفوظ دلوقتي. المحرر الحالي ما اتغيرش.');}
  finally{if(run===epoch){busy=false;controls();}}
 }
 async function save(){
  const run=epoch,active=current,x=await command('snapshot');if(run!==epoch)throw Error('closed');
  if(!(x?.buffer instanceof ArrayBuffer)||!x.buffer.byteLength)throw Error('import-required');
  if(x.buffer.byteLength>11*1024*1024)throw Error('source-too-large');
  const record={name:x.name,source:encode(x.buffer),...(x.converted instanceof ArrayBuffer?{converted:encode(x.converted)}:{}),state:x.state,flags:x.flags};
  const path=route+'/drafts';const saved=active?await write(path+'/'+active.id,{...record,rev:active.rev,...(hasProjectTrash?{archiveGeneration:active.generation}:{})}):await write(path,record);
  if(!idPattern.test(saved?.id)||!Number.isSafeInteger(saved.rev))throw Error('unverified-save');
  if(run===epoch){track(saved);savedSnapshot=fingerprint(x);}return saved;
 }
 async function operate(task){
  if(!frame||!loaded||busy)return;const run=epoch;busy=true;controls();
  try{await task(run);}catch(err){if(run===epoch)status(explainError(err));}
  finally{if(run===epoch){busy=false;controls();}}
 }
 function explainError(err){
  const labels={
   'import-required':'حمّل ملف STEP في المحرر الأول.',
   'project-name-required':'اكتب اسم المشروع جنب الملف قبل نشر الرابط.',
   'source-too-large':'ملف STEP أكبر من 11 MiB.',
   'model-too-large':'الهندسة المحوّلة أكبر من حد الحفظ. جرّب نموذج أخف أو نزّل ملف STEP الأصلي.',
   'editor-unavailable':'المحرر ما قدرش يجهّز النموذج. راجع التحويل أولًا.',
   'editor-slow':'تجهيز النموذج أخد أطول من المتوقع. جرّب تاني بعد ما التحميل يخلص.',
   'step_share_changed':'حالة الرابط اتغيرت. افتح أحدث حالة للمشروع.',
   'step_save_model_first':'احفظ الموديل من المحرر الجديد قبل المشاركة.',
   'step_recipient_unavailable':'ما قدرناش نأكد الحساب المستلم أو عضويته. راجع البريد مع مسؤول محور.',
   'step_share_already_active':'في رابط شغال بالفعل. راجع حالته قبل الاستبدال.',
   'step_share_unavailable':'الرابط أو المعاينة مش متاحة دلوقتي.'
  };
  if(labels[err?.code]||labels[err?.message])return labels[err.code]||labels[err.message];
  if(err?.status===409)return 'المسودة اتغيرت أو المعاينة انتهت. افتح أحدث نسخة قبل المحاولة.';
  if(err?.status===413)return 'حجم مصدر STEP أو الموديل أكبر من الحد المتاح.';
  if(err?.status===401||err?.status===403)return 'تأكد إن الحساب لسه مسجل ومصرّح له بالعملية.';
  if(err?.status===429)return 'خدمة STEP مشغولة مؤقتًا. جرّب بعد شوية.';
  return 'العملية ما اتأكدتش. ما نعدّلناش المشروع المفتوح.';
 }
 const activePath=()=>current?route+'/drafts/'+current.id:'';
 function shareCard(validate,active=null){
  clearReview();review().hidden=false;const box=e('div','',{class:'step-share-compose'});review().append(box);
  if(current?.old){const p=e('p','الرابط القديم ثابت على GitHub Pages. الإلغاء هنا يخص الروابط الجديدة فقط.');p.append(' ',link(current.old,'افتح الرابط القديم'));box.append(p);}
  if(active){
   box.append(e('p',`في رابط ${active.audience==='public'?'عام':'خاص'} شغال لحد ${new Date(active.expires).toLocaleString('ar')}.`));
   const revoke=b('أوقف الرابط',async()=>{revoke.disabled=true;try{await write(validate+'/share-revoke',{});if(validate===activePath()){status('تم إلغاء الرابط. أي فتح جديد هيتمنع.');shareCard(validate);}}catch(err){if(validate===activePath())status(explainError(err));}finally{revoke.disabled=false;}});box.append(revoke);
  }
  const form=e('form','',{class:'step-share-compose'}),mode=e('select','',{'aria-label':'نوع المشاركة'});for(const [value,text] of [['','اختار نوع المشاركة'],['private','خاص لحساب محور محدد'],['public','عام: أي شخص معاه الرابط']])mode.append(e('option',text,{value}));
  const time=e('select','',{'aria-label':'صلاحية الرابط'});for(const [value,text] of [['','اختار مدة الرابط'],['60','ساعة'],['1440','يوم'],['10080','أسبوع']])time.append(e('option',text,{value}));
  const to=e('input','',{type:'email',placeholder:'البريد المسجل للمستلم',autocomplete:'off','aria-label':'بريد المستلم',hidden:''});
  const warning=e('p','الملف الأصلي وقائمة القص مش بيتشاركوا. العرض للقراءة فقط.');
  mode.onchange=()=>{to.hidden=mode.value!=='private';warning.textContent=mode.value==='public'?'أي شخص معاه الرابط يشوف الموديل من غير حساب. الملف الأصلي وقائمة القص مش بيتشاركوا.':'الرابط مش هيشتغل إلا من حساب محور المصرّح. الملف الأصلي وقائمة القص مش بيتشاركوا.';};
  const next=e('button','جهّز المعاينة',{type:'submit'}),row=e('div','',{class:'step-share-choice'});row.append(mode,time,to,next);form.append(row,warning);box.append(form);
  form.onsubmit=ev=>{ev.preventDefault();if(!mode.value||!time.value||mode.value==='private'&&!to.value.trim()){status('اختار نوع المشاركة ومدتها، واكتب البريد لو الرابط خاص.');return;}
   const selection={audience:mode.value,minutes:Number(time.value),recipient:mode.value==='private'?to.value.trim():''};
   void operate(async run=>{
    next.disabled=true;slot().inert=true;status('جاري حفظ المشروع وتجهيز معاينة خاصة…');
    try{
     const snap=await save();if(run!==epoch)return;const route=activePath();
     const bundle=await command('publish-bundle');if(run!==epoch)return;const model=bundle?.files?.find(x=>x.name==='model.glb');if(!model?.data?.byteLength)throw Error('editor-unavailable');
     const doors=bundle.files.find(x=>x.name==='doors.json')?.data;const snapshot=window.StepClientSnapshot.pack(new Uint8Array(model.data),doors?new Uint8Array(doors):null);
     const plan=await write(route+'/share-prepare',{rev:snap.rev,...selection,model:encode(snapshot)});if(run!==epoch)return;
     const response=await request(route+'/share-preview',body({ticket:plan.ticket}));const view=await response.blob();if(run!==epoch)return;
     if(plan.audience!==selection.audience||plan.minutes!==selection.minutes||!view.size)throw Error('unverified-preview');
     showPreview(route,plan,view,!!active);
    }finally{next.disabled=false;if(run===epoch)slot().inert=false;}
   });
  };
 }
 function showPreview(base,plan,blob,replace){
  clearReview();review().hidden=false;const box=e('div','',{class:'step-share-compose'});review().append(box);
  box.append(e('h3','معاينة قبل إنشاء الرابط'),e('p',plan.title+' · '+(plan.audience==='public'?'عام لأي شخص معاه الرابط':'خاص لـ '+plan.recipient)+' · '+(plan.minutes===60?'ساعة':plan.minutes===1440?'يوم':'أسبوع')));
  const model=e('div','',{class:'step-share-model-wrap'});box.append(model);
  if(replace)box.append(e('p','التأكيد يوقف الرابط السابق ويعمل واحد جديد.'));
  const actions=e('div','',{class:'step-share-choice'});let deciding=false;
  const cancel=b('إلغاء المعاينة',async()=>{if(deciding)return;deciding=true;yes.disabled=cancel.disabled=true;try{await write(base+'/share-cancel',{ticket:plan.ticket});}catch{}if(base===activePath())await readCurrentShare(true).catch(()=>shareCard(base));status('مفيش رابط جديد اتعمل.');});
  const yes=b(plan.audience==='public'?'أكد إنشاء رابط عام':'أكد إنشاء رابط خاص',async()=>{
   if(deciding)return;deciding=true;yes.disabled=cancel.disabled=true;
   try{const done=await write(base+'/share-commit',{ticket:plan.ticket,confirm:true,replace});if(base!==activePath())return;const href=shareUrl(done.url,done.audience);if(!href||done.audience!==plan.audience)throw Error('unverified publication');
    shareCard(base,done);const currentBox=review().firstElementChild;const value=e('input','',{type:'text',readonly:'','aria-label':'رابط العرض',dir:'ltr'});value.value=href;
    currentBox.prepend(e('h3','رابط العرض جاهز'),value,b('انسخ الرابط',async()=>{try{await navigator.clipboard.writeText(href);status('تم نسخ الرابط.');}catch{value.focus();value.select();}}),link(href,'افتح العرض'));
    status('تم إنشاء الرابط بالمدة والصلاحية اللي اخترتهم.');
   }catch(err){if(base===activePath()){status(explainError(err));await readCurrentShare(true).catch(()=>shareCard(base));}}
  });yes.disabled=true;actions.append(yes,cancel);box.append(actions);previewStop=window.MihwarStepShareViewer?.preview(model,blob,plan.title,ok=>{if(!deciding&&base===activePath())yes.disabled=!ok;});status('راجع العرض والصلاحية. مفيش رابط قبل التأكيد.');
 }
 async function readCurrentShare(show=true){const base=activePath();if(!base||shareMode!=='managed')return;
  const {active}=await json(base+'/share-status');if(base===activePath()&&(show||active||current?.old))shareCard(base,active);
 }
 async function manageGrant(canManage){
  const panel=get('step-engineer-access'),label=get('step-engineer-state'),toggle=get('step-engineer-toggle'),run=epoch;panel.hidden=!canManage;if(!canManage)return;
  function draw(data){if(typeof data?.engineer!=='string'||typeof data.enabled!=='boolean')throw Error();label.textContent=data.engineer+' · '+(data.enabled?'الصلاحية مفعّلة':'الصلاحية مقفولة');toggle.textContent=data.enabled?'أوقف صلاحية المهندس':'فعّل صلاحية المهندس';toggle.disabled=false;toggle.onclick=async()=>{toggle.disabled=true;try{const out=await write(grantRoute,{enabled:!data.enabled});if(run===epoch)draw(out);}catch{if(run===epoch)label.textContent='تعذّر تأكيد التغيير. افتح القسم تاني.';}};}
  toggle.disabled=true;label.textContent='جاري قراءة الصلاحية…';try{const x=await json(grantRoute);if(run===epoch)draw(x);}catch{if(run===epoch)label.textContent='حالة صلاحية المهندس مش متاحة.';}
 }
 async function showQA(){
  if(!qaMode||route!==ownerRoute)return;
  const run=epoch;const cfg=await json(qaRoute).catch(()=>null);
  if(run!==epoch||!cfg||!qaId.test(cfg.qaId))return;
  const prior=qaPanel();prior?.remove();
  const panel=e('section','',{id:'step-qa-controls',dir:'rtl','aria-label':'اختبار الحذف'});
  const h=e('h3','اختبار حذف مشروع جديد · للمالك فقط');
  const message=e('p','',{role:'status'});const actions=e('div','');panel.append(h,message,actions);
  get('step-list').before(panel);
  const mutate=async(kind)=>{
   const row=qaRow;if(!row||!qaId.test(row.id)||!cfg.qa)return;
   if(kind==='trash'&&!window.confirm('تنقل مشروع الاختبار ده لسلة المحذوفات؟ تقدر ترجّعه.'))return;
   for(const node of actions.querySelectorAll('button'))node.disabled=true;
   try{const rand=new Uint8Array(15);crypto.getRandomValues(rand);const op=[...rand].map(x=>x.toString(16).padStart(2,'0')).join('');
    await write(qaRoute+'/'+row.id+'/'+kind,kind==='recover'?{}:{op,rev:row.rev,generation:row.generation,serial:row.serial});
    if(!panel.isConnected)return;
    if(kind==='trash'&&qaEditor){qaEditor=false;unmount();}
    await showQA();
   }catch{if(panel.isConnected){message.textContent='ما اتأكدناش من العملية. اضغط تحديث حالة مشروع الاختبار قبل إعادة المحاولة.';actions.replaceChildren(b('تحديث حالة مشروع الاختبار',()=>void showQA()));}}
  };
  try{
   qaRow=await json(qaRoute+'/qa');if(!panel.isConnected||!qaId.test(qaRow.id)||qaRow.id!==cfg.qaId)return;
   if(qaRow.busy){message.textContent='في عملية بدأت ولم تكتمل.';actions.append(b('استكمل العملية المعلّقة',()=>void mutate('recover')));return;}
   if(!qaRow.ready){
    message.textContent='ده اختبار منفصل. هيفتح نموذج صندوق تجريبي فقط. ما تستخدمش مشروع أو ملف عميل.';
    if(cfg.qa)actions.append(b('افتح نموذج الاختبار',async()=>{
     if(!panel.isConnected||!cfg.qa)return;
     try{if(!qaBox){const u=new URL('./mihwar-qa-box.step',location.href);const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error();qaBox=await r.arrayBuffer();}if(panel.isConnected)await editor(null,'',{name:'mihwar-qa-box.step',buffer:qaBox.slice(0),title:qaLabel},true);}
     catch{if(panel.isConnected)message.textContent='نموذج الاختبار غير متاح.';}
    }));return;
   }
   message.textContent=qaLabel+' · '+(qaRow.archived?'في سلة المحذوفات':'مشروع اختبار خاص ومحفوظ');
   if(!qaRow.archived)actions.append(b('افتح مشروع الاختبار',async()=>{try{const row=qaRow,draft=await json(qaRoute+'/'+row.id+'/draft');if(panel.isConnected)await editor(draft,'',null,true);}catch{if(panel.isConnected)message.textContent='تعذّر فتح مشروع الاختبار.';}}));
   if(cfg.qa)actions.append(qaRow.archived?b('استرجع مشروع الاختبار',()=>void mutate('restore')):b('انقل إلى سلة المحذوفات',()=>void mutate('trash')));
  }catch{if(panel.isConnected)message.textContent='حالة الاختبار غير متاحة، مش هيتم أي تعديل.';}
 }
 const draw=b('لوحات STEP للمراجعة',()=>void operate(async run=>{
  if(!drawingOwner||qaEditor||route!==ownerRoute||slot().hidden)return;
  status('جاري تجهيز الإسقاط من نموذج STEP المفتوح. مفيش حفظ أو تعديل للملف.');
  try{const snap=await command('snapshot');if(run!==epoch||slot().hidden)return;if(!(snap?.converted instanceof ArrayBuffer))throw Error('أعد تحويل ملف STEP داخل المحرر الأول.');
   const mesh=await window.MihwarStepMesh.unpack(snap.converted);if(run!==epoch||slot().hidden)return;
   const source=window.MihwarShopInputs.stepInput(mesh,snap.state);shop??=window.MihwarShopUI.mount();
   closingPrint?.();closingPrint=null;
   shop.open({raw:source,builder:window.MihwarShopInputs.stepBuild,title:snap.state.title||snap.name||'STEP',scope:'step-'+run,mode:'step',saved:false,
    keepPrint:p=>{closingPrint=()=>{try{p.close();}catch{}};},authorize:()=>run===epoch&&drawingOwner&&!qaEditor&&route===ownerRoute&&!!frame&&loaded&&!slot().hidden});
   status('لوحات من شبكة الموديل للمراجعة، مش للتصنيع. افتحها من جديد بعد أي تعديل في المحرر.');
  }catch(error){if(run===epoch)status(error.message||'لوحات STEP غير متاحة.');}
 }));draw.id='step-drawings';draw.hidden=true;draw.disabled=true;get('step-save').after(draw);
 get('step-new').onclick=()=>void editor();
 get('step-save').onclick=()=>void operate(async run=>{if(qaEditor){if(qaRow?.ready)throw Error('unverified-save');const x=await command('snapshot');if(run!==epoch||!(x?.buffer instanceof ArrayBuffer)||!(x.converted instanceof ArrayBuffer))throw Error('unverified-save');const row=await write(qaRoute+'/qa/create',{name:x.name,source:encode(x.buffer),converted:encode(x.converted),state:{...x.state,title:qaLabel},flags:{}});if(run!==epoch||!qaId.test(row?.id)||row.ready!==true)throw Error('unverified-save');qaEditor=false;unmount();await showQA();status('اتحفظ نموذج اختبار الحذف.');return;}status('جاري حفظ STEP والموديل والإعدادات بشكل خاص…');await save();if(run!==epoch)return;await list(true).catch(()=>{});if(run===epoch)status('المسودة اتحفظت بشكل خاص.');});
 const launch=()=>void operate(async run=>{if(qaEditor)return;status('جاري حفظ آخر تعديلاتك قبل فتح استوديو الرندر…');const saved=await save();if(run===epoch)openPrivateRender?.('stp-'+saved.id);});
 for(const id of ['step-render','step-render-bottom'])if(get(id))get(id).onclick=launch;
 const share=(fromEntry=false)=>void operate(async run=>{
  if(qaEditor||privateOnly||shareMode!=='managed')return;
  if(fromEntry){const snapshot=await command('snapshot');if(run!==epoch||slot().hidden)return;if(!String(snapshot?.state?.title||'').trim())throw Error('project-name-required');}
  clearReview();status('جاري تجهيز إعدادات المشاركة…');
  if(current)await readCurrentShare(true);else shareCard(null);
  if(run!==epoch||slot().hidden)return;
  status('اختار نوع المشاركة ومدة الرابط. مفيش رابط قبل التأكيد.');
  review().scrollIntoView({block:'center'});review().querySelector('select')?.focus({preventScroll:true});
 });
 for(const id of ['step-prepare','step-prepare-bottom'])get(id).onclick=()=>share();
 return {close,presentEditor(on){if(!frame)return;if(!on){shop?.close();closingPrint?.();closingPrint=null;}slot().hidden=!on;footer().hidden=!on;controls();},async show({engineer=false,canManage=false,privateRender=false,privateDraft=false,qa=false}={}){drawingOwner=!engineer;qaMode=!engineer&&qa===true;privateOnly=privateDraft===true;canRender=privateRender;route=engineer?engineerRoute:ownerRoute;try{await list();await manageGrant(canManage);if(qaMode)await showQA();}catch{status('مشروعات STEP مش متاحة دلوقتي.');}},async openLocalStep(source){if(!(source?.buffer instanceof ArrayBuffer)||!source.buffer.byteLength||source.buffer.byteLength>11*1024*1024||typeof source.name!=='string'||!(/\.st(?:e)?p$/i.test(source.name)))throw Error('source');route=ownerRoute;privateOnly=false;await list();return editor(null,'',source);}};
};
