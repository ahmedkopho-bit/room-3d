(()=>{'use strict';
const kinds={wardrobe:'خزانة / دريسنج',tv:'وحدة تلفزيون',bedroom:'بلان غرفة النوم',niche:'بلان النيش والبوفيه'};
const validId=x=>typeof x==='string'&&/^[a-f\d]{32}$/.test(x);
const scopeOk=x=>typeof x==='string'&&/^[\w.-]{3,76}$/.test(x);
const date=x=>new Intl.DateTimeFormat('ar-SA',{calendar:'gregory',dateStyle:'medium',timeStyle:'short'}).format(new Date(x));
window.MihwarFurnitureProjects=({get,request,json,loggedIn,open,showLibrary,showReview,capture,expire})=>{
 let scope=null,enabled=false,workshopSchema=0,current=null,checked=0,lastActivity=0,sessionJob=null,who=null,editBaseline=null,lastCheckpointError=false,active=false,deadline=0,expiryTimer=null,reviewBase=null,reviewing=false;
 const checkpointKey=()=>scope&&'mihwar-furniture-recovery-v1:'+scope;
 const text=(target,value)=>{get(target).textContent=value;};
 const future=()=>{const p=new URLSearchParams(location.search);return {kind:p.get('furniture'),id:p.get('project'),review:p.get('view')==='drilling'};};
 function url(kind,id,review=false){const u=new URL(location.href);u.searchParams.delete('furniture');u.searchParams.delete('project');if(u.searchParams.get('view')==='drilling')u.searchParams.delete('view');if(kind)u.searchParams.set('furniture',kind);if(id)u.searchParams.set('project',id);if(review)u.searchParams.set('view','drilling');return u;}
 function setUrl(kind,id,review=false){history.replaceState(history.state,'',url(kind,id,review));}
 function readCheckpoint(){try{const x=JSON.parse(sessionStorage.getItem(checkpointKey()));return x&&Object.hasOwn(kinds,x.kind)&&x.scope===scope?x:null;}catch{return null;}}
 function checkpoint(){if(!active||!current||!scope)return;try{const draft=capture(current.kind);if(!draft)return;const title=get('furn-title').value;sessionStorage.setItem(checkpointKey(),JSON.stringify({...current,scope,title,draft,dirty:JSON.stringify([title,draft])!==editBaseline,updatedAt:new Date().toISOString()}));lastCheckpointError=false;}catch{if(!lastCheckpointError){lastCheckpointError=true;text('furn-note','المتصفح لم يحفظ نسخة الاسترجاع. احفظ المشروع أو نزّل ملفه قبل الإغلاق.');}}}
 function disconnect(expired){if(expired)checkpoint();else if(scope)try{sessionStorage.removeItem(checkpointKey());}catch{};clearTimeout(expiryTimer);deadline=0;reviewBase=null;reviewing=false;who=null;active=false;current=null;scope=null;enabled=false;workshopSchema=0;checked=0;get('furn-hole-map').replaceChildren();sessionJob=null;editBaseline=null;get('furn-project-bar').hidden=true;get('furn-review').hidden=true;}
 async function session(force=false){if(!loggedIn())return false;if(!force&&scope&&Date.now()-checked<5*60*1000)return enabled;if(sessionJob)return sessionJob;const account=who;
  sessionJob=request('/api/furniture/session',{method:'POST'}).then(r=>r.json()).then(x=>{if(who!==account||!loggedIn())return false;if(!scopeOk(x.scope)||!Number.isFinite(x.expiresAt))throw Error('session');scope=x.scope;enabled=x.projectsEnabled===true;hasProjectTrash=x.projectTrash===true;trash?.sync();workshopSchema=[1,2].includes(x.workshopSchema)?x.workshopSchema:0;checked=Date.now();deadline=x.expiresAt;clearTimeout(expiryTimer);expiryTimer=setTimeout(() => {if(who===account&&active&&Date.now()>=deadline)expire({status:401});},Math.max(0,deadline-checked));return enabled;}).catch(err=>{if(who===account){if(err.status===401||err.status===403){checkpoint();expire(err);}else text('furn-library-status','خدمة حفظ مشاريع الأثاث مش متاحة. تقدر تنزّل التصميم كملف من المصمم.');}return false;}).finally(()=>{if(who===account)sessionJob=null;});return sessionJob;
 }
 function activity(){if(!active||!loggedIn())return;lastActivity=Date.now();if(deadline&&lastActivity>=deadline){expire({status:401});return;}if(lastActivity-checked>=5*60*1000)void session();}
 for(const name of ['pointerup','keydown'])addEventListener(name,e=>{if(e.isTrusted)activity();},true);
 addEventListener('pagehide',checkpoint);
 addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint();else if(active&&deadline&&Date.now()>=deadline)expire({status:401});else if(active&&Date.now()-lastActivity<10*60*1000)void session();});
 let hasProjectTrash=false;const base='/api/furniture/projects',trash=window.MihwarProjectLifecycle?.mount({editor:get('furn-project-bar'),library:get('furn-project-list').parentElement,allowed:()=>hasProjectTrash&&loggedIn(),existing:()=>active&&current?.id?{id:current.id,version:current.version,title:get('furn-title').value,ready:!get('furn-save').disabled&&!dirty()}:null,read:p=>json(base+p),write:async(p,b)=>(await request(base+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})).json(),onTrash:async()=>{current=null;editBaseline='';setUrl(null);await showLibrary();},onRestore:async()=>library(),report:s=>text(get('furn-project-bar').hidden?'furn-library-alert':'furn-note',s)});
 async function library(){active=true;get('furn-project-bar').hidden=true;text('furn-account',who?.name||'');text('furn-library-status','جاري تحميل المشاريع…');const list=get('furn-project-list');list.replaceChildren();
  if(!await session()){if(loggedIn())text('furn-library-status','الحفظ بالحساب مش متاح هنا حاليًا. ملفاتك القديمة تفتح من المصمم.');return;}
  try{const x=await json('/api/furniture/projects');hasProjectTrash=x.projectTrash===true;trash?.sync();if(get('design-foundation').hidden)return;text('furn-library-status',x.items.length?'':'مفيش مشاريع محفوظة. اختر مصمم عشان تبدأ.');const local=readCheckpoint();if(local?.draft&&local.dirty){const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.textContent='كمّل مسودة التبويب · '+(local.title||kinds[local.kind]);button.onclick=async()=>{if(mayReplace())await open(local.kind,{...local,recovered:true});};li.append(button,document.createTextNode(' · غير محفوظ · '+date(local.updatedAt)));list.append(li);}for(const item of x.items){if(!validId(item.id)||!Object.hasOwn(kinds,item.kind))continue;const li=document.createElement('li'),a=document.createElement('a');a.href=url(item.kind,item.id);a.textContent=item.title+' · '+kinds[item.kind];a.onclick=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();void load(item.kind,item.id,false);};li.append(a,document.createTextNode(' · محفوظ · '+date(item.updatedAt)));list.append(li);}}
  catch(err){if(err.status===401||err.status===403)expire(err);else text('furn-library-status','تعذّر تحميل مشاريع الأثاث. حاول تاني.');}
 }
 function dirty(){if(!current||!current.id)return Boolean(current&&capture(current.kind));return JSON.stringify([get('furn-title').value,capture(current.kind)])!==editBaseline;}
 function mayReplace(){if(!dirty())return true;return window.confirm('فيه شغل غير محفوظ. تفتح تصميم تاني من غير حفظ التعديل؟');}
 function mount(kind,record=null){active=true;current={id:record?.id||null,version:record?.version||null,kind};get('furn-project-bar').hidden=false;get('furn-title').value=record?.title||'';queueMicrotask(()=>trash?.sync());get('furn-copy').disabled=!current.id;get('furn-drill').hidden=!['tv','wardrobe'].includes(kind);text('furn-note',record?.recovered?'اترجعت نسخة الشغل غير المحفوظة من نفس التبويب.':record?.id?'مشروع محفوظ بالحساب.':'مشروع جديد غير محفوظ.');setUrl(kind,current.id);reviewing=false;reviewBase=null;editBaseline=record?.recovered?null:JSON.stringify([get('furn-title').value,capture(kind)]);void session();}
 async function load(kind,id,review=false,initial=false){text('furn-library-alert','');if(!Object.hasOwn(kinds,kind)||!validId(id))return;if(!initial&&!mayReplace())return;if(!await session())return;
  try{const p=await json('/api/furniture/projects/'+id);if(p.kind!==kind)throw Error('kind');await open(kind,p);if(review)await displayReview(p.id,initial);}
  catch(err){if(err.status===401||err.status===403)expire(err);else {await showLibrary();text('furn-library-alert','المشروع مش متاح للحساب ده، أو الرابط غير صحيح.');}}
 }
 async function save(options={}){if(!current||!loggedIn())return null;const title=get('furn-title').value.trim(),draft=capture(current.kind,true);if(!title||!draft){text('furn-note','اكتب اسم المشروع وتأكد إن فيه تصميم صالح قبل الحفظ.');if(!title)get('furn-title').focus();return null;}
  if(!await session()){text('furn-note','الحفظ بالحساب مش متاح الآن. نزّل ملف التصميم عشان تحتفظ به.');return null;}
  if(draft.workshop&&workshopSchema<(draft.workshop.layout?.type==='dressing-l-reference-v1'?2:1)){text('furn-note','الحفظ بالحساب لا يدعم إعدادات الورشة على الإصدار ده. نزّل JSON كامل بدل ما تضيع الإعدادات.');return null;}
  const btn=get('furn-save'),before=current;btn.disabled=true;text('furn-note','جاري حفظ المشروع الخاص…');
  try{const r=await request('/api/furniture/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...before,title,draft,...(workshopSchema===2?{workshopSchema:2}:{})})}),saved=await r.json();if(current!==before||!validId(saved.id)||!validId(saved.version))return null;
   Object.assign(current,{id:saved.id,version:saved.version});get('furn-copy').disabled=false;setUrl(current.kind,saved.id);editBaseline=JSON.stringify([title,draft]);text('furn-note',options.drilling?'اتحفظت النسخة الحالية للمراجعة.':'اتحفظ المشروع في حسابك. ما اتنشرش للعميل.');checkpoint();return saved;
  }catch(err){if(err.status===401||err.status===403){checkpoint();expire(err);}else text('furn-note',err.status===409?'في نسخة أحدث من المشروع. نزّل تعديلاتك كملف قبل إعادة فتحه.':err.status===413?'المشروع أكبر من حجم الحفظ على الحساب. نزّل ملفه من المصمم.':'الحفظ ما تمّش. حاول تاني أو نزّل الملف.');return null;}
  finally{btn.disabled=false;trash?.sync();}
 }
 function showLocalReview(draft,title){
  if(!loggedIn()||!draft?.parts?.length)return;showReview();reviewing=true;text('furn-review-title','مراجعة التخريم · '+(title||'التصميم الحالي'));
  const rows=get('furn-drill-rows');rows.replaceChildren();draft.parts.forEach((p,i)=>{if(p.kind!=='door')return;const tr=rows.insertRow();const dims=[p.dx,p.dy,p.dz].sort((a,b)=>b-a).map(v=>Math.round(v*10)/10);for(const [j,v] of ['P'+(i+1),p.desc||p.name,dims.join(' × '),p.dy<=1000?2:p.dy<=1600?3:p.dy<=2200?4:5].entries()){const td=tr.insertCell();td.textContent=v;if(j===2)td.dir='ltr';}});
  text('furn-drill-feedback','دي معاينة من التصميم الحالي أو النسخة الخاصة المختارة. عدد المفصلات الظاهر تقديري؛ تحديد الخروم حسب كتالوج القطعة ووجه التشغيل المعتمد.');
  window.MihwarFurnitureWorkshop?.holeMap(get('furn-hole-map'),draft);
 }
 async function displayReview(projectId,fromHistory=false){if(!current||current.id!==projectId||!await session())return;
  try{const data=await json('/api/furniture/projects/'+projectId);if(data.id!==current?.id||data.version!==current.version||!['wardrobe','tv'].includes(data.kind))throw Error('version');showLocalReview(data.draft,data.title);if(!fromHistory&&!future().review){reviewBase=projectId;history.pushState(history.state,'',url(current.kind,projectId,true));}else setUrl(current.kind,projectId,true);}
  catch(err){if(err.status===401||err.status===403)expire(err);else text('furn-note','مراجعة التخريم مش متاحة للنسخة المختارة.');}
 }
 async function chooseDrill(){
  if(!loggedIn())return;
  if(current&&['wardrobe','tv'].includes(current.kind)){const live=capture(current.kind,true);if(live){showLocalReview(live,get('furn-title').value);return;}}
  const dst=get('furn-library-alert');dst.textContent='اختر تصميم محفوظ للتخريم.';
  if(!await session()){dst.textContent='مكتبة الحساب مش متاحة. افتح تصميم من المصمم وراجع التخريم من داخله.';return;}
  try{const {items}=await json('/api/furniture/projects');if(!loggedIn()||get('design-foundation').hidden)return;const choices=items.filter(i=>validId(i.id)&&['wardrobe','tv'].includes(i.kind));
   if(!choices.length){dst.textContent='مفيش دولاب أو وحدة تلفزيون محفوظة. افتح تصميم أو ابدأ واحد جديد، وبعدها اضغط مراجعة التخريم.';return;}
   for(const item of choices){const b=document.createElement('button');b.type='button';b.textContent='راجع: '+item.title;b.onclick=()=>void load(item.kind,item.id,true);dst.append(b);}
  }catch(err){if(err.status===401||err.status===403)expire(err);else dst.textContent='القائمة مش متاحة دلوقتي.';}
 }
 get('furn-save').onclick=()=>void save();
 get('furn-copy').onclick=async()=>{if(!current?.id)return;try{await navigator.clipboard.writeText(url(current.kind,current.id));text('furn-note','اتنسخ رابط خاص، يفتح بعد الدخول بحساب صاحب المشروع.');}catch{text('furn-note','انسخ الرابط من شريط العنوان.');}};
 get('furn-drill').onclick=()=>{if(!current||!loggedIn())return;const live=capture(current.kind,true);if(!live){text('furn-note','ولّد التصميم الحالي قبل معاينة التخريم.');return;}showLocalReview(live,get('furn-title').value);};
 get('furn-review-back').onclick=()=>{if(!current)return;if(reviewBase===current.id){history.back();return;}setUrl(current.kind,current.id);reviewing=false;showReview(false);};
 addEventListener('popstate',()=>{if(!active||!current?.id||future().id!==current.id)return;if(reviewing&&!future().review){reviewing=false;showReview(false);}else if(!reviewing&&future().review)void displayReview(current.id,true);});
 get('furn-title').addEventListener('input',checkpoint);
 async function signedIn(account){who=account;const requested=future();if(!Object.hasOwn(kinds,requested.kind)&&requested.kind!=='drilling')return;active=true;
  await session(true);if(!loggedIn())return;const local=scope&&readCheckpoint();
  if(local?.dirty&&local.kind===requested.kind&&(local.id||null)===(requested.id||null)&&!requested.review){await open(local.kind,{...local,recovered:true});return;}
  if(requested.kind==='drilling'){await showLibrary();await chooseDrill();return;}
  if(validId(requested.id)){await load(requested.kind,requested.id,requested.review,true);return;}
  await showLibrary();if(Object.hasOwn(kinds,requested.kind)){document.querySelector(`[data-foundation-start=${requested.kind}]`)?.click();get('foundation-create').click();}
 }
 document.addEventListener('input',()=>trash?.sync());
 function leave(kind=null){active=false;get('furn-project-bar').hidden=true;get('furn-review').hidden=true;reviewing=false;reviewBase=null;if(!kind)setUrl(null);}
 return {library,mount,chooseDrill,leave,session,load,activity,checkpoint,disconnect,signedIn,mayReplace,active:()=>active,scope:()=>scope};
};
})();
