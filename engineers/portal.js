'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 const entryParams=new URLSearchParams(location.search),ownerEntry=entryParams.get('mode')==='owner';
 const providerEntry=ownerEntry&&entryParams.get('section')==='provider';
 const engineeringEntry=entryParams.get('tool');
 const apiOrigin='https://mihwar-engineers-staging.onrender.com', get=x=>document.getElementById(x);
 let designBoot=false,access=null,owner=false,shown=null,epoch=0,projectPage=null,draftPage=null,revisionCount=0,stepEnabled=false,stepFull=false,stepSeq=0,activeTile=null;
 const signInTitle=ownerEntry?'دخول المالك':'دخول المهندسين';
 const marker='mihwar_owner_device_v1', cookiePath=location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/'), flowKey='mihwar.owner.handoff.v1', canonical=new URL(location.pathname+location.search,location.origin);
 const unpadded=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const random=()=>unpadded(crypto.getRandomValues(new Uint8Array(32))), valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
 const stay=get('stay-device');let deviceEnabled=false,activeDevice=false;
 const marked=()=>document.cookie.split(';').some(v=>v.trim()===marker+'=yes');
 const mark=enabled=>{try{document.cookie=`${marker}=${enabled?'yes':''}; Max-Age=${enabled?604800:0}; Path=${cookiePath}; Secure; SameSite=Lax`;}catch{}};
 function canRemember(){if(!ownerEntry||!stay||!window.crypto?.subtle)return false;try{void sessionStorage.length;return navigator.cookieEnabled;}catch{return false;}}
 async function handshake(){const verifier=random(),state=random();const challenge=unpadded(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));sessionStorage.setItem(flowKey,JSON.stringify({state,verifier,created:Date.now()}));return {state,challenge};}
 function consumeFlow(){try{const x=JSON.parse(sessionStorage.getItem(flowKey)||'null');sessionStorage.removeItem(flowKey);return x;}catch{return null;}}
 const bridge=ticket=>{if(!valid(ticket))throw Error('missing handoff');location.replace(apiOrigin+'/remember/bridge#ticket='+ticket);};
 if(ownerEntry){document.title='محور | دخول المالك';get('heading').textContent=signInTitle;get('login-title').textContent='تسجيل الدخول — حساب المالك';get('role-entry').textContent='دخول المهندسين';get('role-entry').href='./';}
 const names={step:'draft.step',layout:'draft.json',preview:'draft.glb',render:'render.png'};
 const labels={step:'STEP',layout:'JSON',preview:'GLB',render:'صورة رندر PNG'};
 const msg=s=>get('message').textContent=s, id=encodeURIComponent, selected=()=>get('projects').value;
 const request=async(path,{sessionToken=access,...opt}={})=>{
  const r=await fetch(apiOrigin+path,{...opt,cache:'no-store',credentials:'omit',redirect:'error',headers:{...(opt.headers||{}),...(sessionToken?{Authorization:'Bearer '+sessionToken}:{})}});
  if(!r.ok){const payload=await r.json().catch(()=>null);throw Object.assign(Error('unavailable'),{status:r.status,code:payload?.code});}return r;
 };
 const json=async path=>(await request(path)).json();
 const providerAdmin=window.MihwarProviderHub?.({container:get('provider-admin'),request:async(path,opt)=>{
   if(!access||!owner)throw Object.assign(Error('Owner required'),{status:403});
   return (await request(path,{method:opt.method,...(opt.body?{body:JSON.stringify(opt.body),headers:{'Content-Type':'application/json'}}:{})})).json();
 }});
 let managedTools=null,managedRequired=false,pricingHandoff=false,privateEngineering=false;
 const toolIdsByTile={'tool-photo':'photo','tool-interior':'interior','tool-studio':'studio','tool-furniture':'furniture','tool-kitchen':'kitchen','tool-survey':'survey','renders-tab':'private-renders','step-tab':'step-edit','tool-musaeer':'musaeer'};
 function clearToolView(managed=false){const direct=get('engineering-direct-entry');if(direct)direct.hidden=true;managedRequired=managed;managedTools=null;pricingHandoff=false;privateEngineering=false;Object.keys(toolIdsByTile).forEach(tile=>{get(tile).hidden=managed;});}
 async function syncToolControl(token){
   if(!providerAdmin)return;
   try{
    const data=await json('/api/access/tools');if(token!==access)return;
    privateEngineering=data.engineeringPrivate===true;
    if(owner){get('provider-admin-tab').hidden=data.ownerAdmin!==true;providerAdmin.setCapabilities(data);if(providerEntry&&data.ownerAdmin===true)openProviderControl();}
    else if(data.managed===true){
     managedRequired=true;managedTools=data.tools||{};pricingHandoff=data.pricingHandoff===true;
     for(const [tile,k] of Object.entries(toolIdsByTile))get(tile).hidden=managedTools[k]!==true||(k==='musaeer'&&!pricingHandoff);
    }
    if(privateEngineering&&Object.hasOwn(protectedEntryLabels,engineeringEntry))showProtectedEntrance(engineeringEntry);
   }catch{}
 }
 async function canOpenTool(tile){
   if(!access)return false;
   const tool=toolIdsByTile[tile];if(owner||!managedRequired||!tool)return true;
   if(managedTools?.[tool]!==true){msg('الأداة دي مش متاحة للحساب ده.');return false;}
   const token=access;
   try{const verified=await json('/api/access/tools/'+tool);return token===access&&verified.enabled===true;}
   catch(e){if(token===access){if(e.status===403){get(tile).hidden=true;msg('صلاحية الأداة دي اتوقفت.');}else if(e.status===401)error(e,'');else msg('ما قدرناش نتأكد من صلاحية الأداة دلوقتي.');}return false;}
 }
 get('tool-musaeer').addEventListener('click',e=>{
   if(!access){e.preventDefault();return;}
   if(owner||!managedRequired)return;
   e.preventDefault();if(!pricingHandoff||managedTools?.musaeer!==true){msg('المُسعِّر مش متاح للحساب ده.');return;}
   const token=access;
   window.MihwarPricingLaunch?.({report:msg,request:async(path,opt)=>{if(token!==access)throw Error('Session changed');return (await request(path,{method:opt.method,body:JSON.stringify(opt.body),headers:{'Content-Type':'application/json'}})).json();}});
 });
 function openProviderControl(track=true){
   if(!access||!owner||!providerAdmin||get('provider-admin-tab').hidden)return;
   if(track)nav.record('provider-admin');switchView('provider-admin-tab');providerAdmin.show();
 }
 get('provider-admin-tab').onclick=()=>openProviderControl();

 const param=c=>c?'?after='+id(c):'';
 function clearPreview(){if(shown)URL.revokeObjectURL(shown);shown=null;get('render-preview').removeAttribute('src');get('preview-figure').hidden=true;get('preview-help').hidden=false;}
 function reset(){clearToolView();clearEmailCode();providerAdmin?.clear();get('provider-admin-tab').hidden=true;nav.stop();document.body.classList.add('gated');clearSectionFrames();startController?.reset();stepFlow?.close();document.body.classList.remove('section-open');if(designBoot){get('design-work').hidden=true;location.replace(location.href);return;}access=null;owner=false;stepEnabled=false;get('unified-tabs').hidden=true;switchView(null);epoch++;projectPage=null;draftPage=null;clearPreview();get('file').value='';get('login').reset();get('heading').textContent=signInTitle;get('signin').hidden=false;get('work').hidden=true;get('projects').replaceChildren();get('versions').replaceChildren();}
 function error(e,fallback){if(e.status===401&&activeDevice&&marked()){access=null;location.replace(canonical.href);}else if(e.status===401||e.status===403){activeDevice=false;mark(false);reset();msg('الدخول غير متاح أو الصلاحية اتوقفت.');}else if(e.code==='owner_confirmation_required')msg('تعذّر التحقق من عضوية المالك. ما اتغيرتش أي صلاحيات.');else if(e.code==='owner_file_unavailable')msg('الملف مش متاح لحساب المالك. لو نسخة قديمة من غير إذن، صلاحيتها ما اتغيرتش.');else msg(fallback);}
 function addProjects(items){for(const p of items){const o=document.createElement('option');o.value=p.projectId;o.textContent=p.title+(owner?' · '+p.owner:'');get('projects').append(o);}}
 function downloadPath(project,file){return '/api'+(owner?'/owner':'')+'/download/'+id(project)+'/'+id(file);}
 async function view(project,item,preview){
  const seq=epoch,token=access;
  try{
   const r=await request(downloadPath(project,item.fileId)), bytes=await r.blob();if(epoch!==seq||access!==token)return;
   if(preview){clearPreview();shown=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));get('render-preview').src=shown;get('preview-figure').hidden=false;get('preview-help').hidden=true;get('preview-figure').scrollIntoView({block:'nearest'});}
   else{const u=URL.createObjectURL(bytes),a=document.createElement('a');a.href=u;a.download=names[item.kind]||'draft';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  }catch(e){if(epoch===seq&&access===token)error(e,'الملف مش متاح للحساب ده.');}
 }
 async function revisions(append=false){
  if(!append){epoch++;get('versions').replaceChildren();draftPage=null;revisionCount=0;clearPreview();get('more-versions').hidden=true;}
  const project=selected(),seq=epoch;if(!project)return;
  const path='/api'+(owner?'/owner':'')+'/projects/'+id(project)+'/revisions';
  const x=await json(path+param(draftPage));if(epoch!==seq)return;
  const rows=owner?x.items:x.revisions;draftPage=owner?x.next:null;
  for(const item of rows){
   const li=document.createElement('li'),label=document.createElement('span'),btn=(title,preview)=>{const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=()=>view(project,item,preview);return b;};
   label.textContent=(labels[item.kind]||'ملف')+' '+(++revisionCount)+' · '+(item.byteLength<1000?item.byteLength+' B':(item.byteLength/1e6).toFixed(2)+' MB');
   li.append(label);if(item.kind==='render')li.append(btn('معاينة',true));li.append(btn('تنزيل',false));get('versions').append(li);
  }
  if(!append&&!rows.length){const li=document.createElement('li');li.textContent='لسه مفيش ملفات للمشروع ده.';get('versions').append(li);}
  get('more-versions').hidden=!draftPage;
 }
 const nav=window.MihwarSectionHistory(restoreScreen);
 const stepFlow=window.mihwarStepUI?.({get,request,json,onEditor:()=>nav.record('step:editor')});
 function restoreScreen(key){
  if(!access)return;
  if(key==='home'){home(false);return;}
  if(key==='provider-admin'){openProviderControl(false);return;}
  if(key==='render'){get('renders-tab').onclick();return;}
  if(key==='step'||key==='step:editor'){openStep(key==='step:editor',false);return;}
  if(key.startsWith('doc:')){openSectionDocument(key.slice(4));return;}
  if(key.startsWith('foundation:')){const kind=key.slice(11);showDesign('tool-furniture','foundation',undefined,undefined,false);startController?.restore(kind);return;}
  const [tag,tool,kind]=key.split(':');if(tag!=='design')return;
  if(tool==='t5'){
   if(!designBoot||cabinetKind!==kind){foundation(false);return;}
   switchView('tool-furniture');get('design-work').hidden=false;pane('t5');window.__t5show?.();return;
  }
  if(tool==='foundation')startController?.restore('');const tile=Object.keys(knownDesign).find(t=>knownDesign[t]===tool);if(tile)showDesign(tile,tool,undefined,undefined,false);
 }
 const tiles=Array.from(get('unified-tabs').querySelectorAll('button'));
 const menu=['unified-tabs','section-profile','section-menu-title','section-menu-caption'], sectionFrames=new Map(),root=new URL('../',location.href);
 const docs={kitchen:{tile:'tool-kitchen',url:'kitchen/assembly.html?layout=review',label:'قسم المطابخ'},survey:{tile:'tool-survey',url:'room-plan.html?survey=1',label:'رفع المقاسات'},drilling:{tile:'tool-furniture',url:'furniture-drilling.html',label:'تخريم الدريسنج ومعاينة الورشة'},coffee:{tile:'tool-furniture',url:'furniture-drilling.html?view=coffee3D',label:'ركن القهوة 3D'},bedroom:{tile:'tool-furniture',url:'bedroom.html',label:'غرف النوم'},niche:{tile:'tool-furniture',url:'niche.html',label:'النيش والبوفيه'}};
 const protectedEntryLabels=Object.freeze({kitchen:'قسم المطابخ',kitchenPlan:'بلان المطابخ',kitchenCutlist:'قائمة تقطيع المطبخ',kitchenAR:'قياس المطبخ بالموبايل',kitchenCompare:'مقارنة قائمة القص',survey:'رفع المقاسات',surveyAR:'قياس الغرفة بالموبايل',foundation:'قسم الأساس',drilling:'تخريم قسم الأساس',coffee:'ركن القهوة 3D',coffeeReview:'ركن القهوة',coffeeSides:'جوانب ركن القهوة',coffeeSet:'ركن القهوة',bedroom:'غرف النوم',niche:'النيش والبوفيه'});
 function protectedLaunch(key,setup){
  if(!access||!privateEngineering||!Object.hasOwn(protectedEntryLabels,key))return;
  const popup=window.open('about:blank','_blank');if(!popup){msg('اسمح بفتح علامة تبويب جديدة عشان الأداة تفتح.');return;}
  const token=access;
  if(setup?.survey){
   let timer;const sent=e=>{if(e.source!==popup||e.origin!==apiOrigin||e.data?.type!=='mihwar-engineering-local-survey')return;clearTimeout(timer);removeEventListener('message',sent);if(token===access)popup.postMessage({type:'mihwar-engineering-survey-data',survey:setup.survey},apiOrigin);};
   addEventListener('message',sent);timer=setTimeout(()=>removeEventListener('message',sent),25000);
  }
  void (async()=>{try{const data=await authPost('/api/engineering/navigation',{entry:key,...(setup?.dims?{setup:{dims:setup.dims}}:{})});
   if(token!==access||popup.closed||typeof data.ticket!=='string'||!/^[a-f0-9]{64}$/.test(data.ticket))throw Error('Entry unavailable');
   popup.location.replace(apiOrigin+'/tool-entry/index.html#'+data.ticket+(setup?.survey?'.survey':''));msg('');
  }catch(e){try{popup.close();}catch{}if(token===access)msg(e.status===403?'صلاحية الأداة دي مش متاحة للحساب.':'الأداة ما اتفتحتش. جرّب تاني بعد تسجيل الدخول.');}})();
 }
 function showProtectedEntrance(key){
  const slot=get('engineering-direct-entry');if(!slot)return;
  slot.hidden=false;const button=slot.querySelector('button');button.textContent='افتح '+protectedEntryLabels[key];button.onclick=()=>protectedLaunch(key);
 }
 const allowed={
  kitchen:new Set(['kitchen/assembly.html','kitchen/index.html','kitchen/kitchen3.html','kitchen/ar-measure.html','kitchen/layout-catalog-ar.txt']),
  survey:new Set(['room-plan.html','ar-measure.html']),
  furniture:new Set(['furniture-drilling.html','bedroom.html','niche.html','ar-measure.html','room-plan.html'])
 };
 function clearSectionFrames(){for(const f of sectionFrames.values())f.remove();sectionFrames.clear();get('section-documents').hidden=true;}
 function stepEditorOpen(){return !!get('step-frame-slot').querySelector('iframe');}
 function switchView(tile){
   stepSeq++;activeTile=tile;clearPreview();
   if(!stepEditorOpen()){get('step-list').replaceChildren();get('step-status').textContent='';}
   for(const b of tiles)b.setAttribute('aria-pressed',String(b.id===tile));
   get('provider-admin').hidden=tile!=='provider-admin-tab';get('renders-work').hidden=tile!=='renders-tab';get('step-work').hidden=tile!=='step-tab';get('tool-notice').hidden=true;get('design-work').hidden=true;
   get('section-documents').hidden=true;for(const f of sectionFrames.values())f.hidden=true;
   get('section-bar').hidden=!tile;const display=tiles.find(b=>b.id===tile)?.querySelector('strong')?.textContent||'';get('section-title').textContent=display;
   for(const tag of menu)get(tag).hidden=!!tile||!access;document.body.classList.toggle('section-open',!!tile);document.body.classList.toggle('section-inline',['tool-photo','tool-interior','tool-studio','tool-furniture'].includes(tile));
   window.scrollTo(0,0);if(tile)get('section-title').focus({preventScroll:true});
 }
 function home(track=true){if(!access)return;if(track)nav.record('home');switchView(null);msg('');get('section-menu-title').focus({preventScroll:true});}
 get('section-home').onclick=()=>home();
 get('workspace-brand').onclick=(e)=>{if(access){e.preventDefault();home();}};
 const foundation=(track=true)=>showDesign('tool-furniture','foundation',undefined,undefined,track);
 for(const b of document.querySelectorAll('[data-mi-engineering]'))b.addEventListener('click',()=>{const x=b.dataset.miEngineering;if(x==='foundation')foundation();else if(x==='survey'||x==='kitchen')openSectionDocument(x);});
 let cabinetKind='';
 const startController=window.MihwarDesignStart?.({get,onSelect:kind=>nav.record('foundation:'+kind),start(start){if(!access)return;if(start.kind==='bedroom'||start.kind==='niche'){const saved=sectionFrames.get(start.kind);if(saved&&!window.confirm('فيه بلان مفتوح. بدء بلان جديد هيستبدله في الجلسة الحالية. تكمل؟'))return;if(saved){saved.remove();sectionFrames.delete(start.kind);}openSectionDocument(start.kind,start);return;}if(cabinetKind&&get('t5out').style.display!=='none'&&!window.confirm('فيه تصميم قطعة مفتوح. اتأكد إنك حفظته قبل بدء تصميم جديد. تكمل؟'))return;showDesign('tool-furniture','t5',start.kind,start);},open(kind){if(kind==='bedroom'||kind==='niche')openSectionDocument(kind);},canResume(kind){return kind==='bedroom'||kind==='niche'?sectionFrames.has(kind):kind===cabinetKind&&get('t5out').style.display!=='none';},resume(kind){if(kind==='bedroom'||kind==='niche')openSectionDocument(kind);else if(kind===cabinetKind){nav.record('design:t5:'+kind);switchView('tool-furniture');get('design-work').hidden=false;pane('t5');window.__t5show?.();}}});
 for(const a of document.querySelectorAll('#design-foundation [data-section-doc]'))a.onclick=e=>{e.preventDefault();openSectionDocument(a.dataset.sectionDoc);};
 async function openSectionDocument(key,setup){if(privateEngineering)return protectedLaunch(key,setup);const d=docs[key];if(!access||!d||!await canOpenTool(d.tile))return;nav.record('doc:'+key);switchView(d.tile);const group=key==='kitchen'||key==='survey'?key:'furniture';get('section-title').textContent=d.label;document.body.classList.remove('section-inline');let f=sectionFrames.get(key);
  if(!f){f=document.createElement('iframe');f.dataset.loading='';f.title=d.label;f.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads'+(['bedroom','niche'].includes(key)?' allow-forms':''));if(group==='survey'||group==='kitchen')f.setAttribute('allow','camera \'self\'; xr-spatial-tracking \'self\'');f.referrerPolicy='same-origin';const fixed=new URL(d.url,root);f.src=fixed.href;
   f.addEventListener('load',()=>{delete f.dataset.loading;if(!f.hidden)get('section-documents').removeAttribute('aria-busy');let doc;try{doc=f.contentDocument;if(!doc||!f.contentWindow.location.href.startsWith(root.href))return;}catch{return;}
    if(setup&&(key==='bedroom'||key==='niche')&&f.contentWindow.location.href===fixed.href){
     const dims=setup.dims,fields=['t6w','t6l','t6h'].map(id=>doc.getElementById(id)),rootPlan=doc.getElementById('rpStandalone');let ready=false;
     if(fields.every(Boolean)&&rootPlan?.roomPlanSnapshot){
      try{if(setup.survey){if(!rootPlan.applySurveyReference)throw Error('تعذّر فتح ملف رفع المقاس هنا.');rootPlan.applySurveyReference(setup.survey);}else{fields.forEach((field,i)=>{field.value=String(dims[i]);});fields[2].dispatchEvent(new Event('input',{bubbles:true}));}ready=!rootPlan.roomPlanSnapshot().room?.error;}
      catch(err){doc.getElementById('rpStatus').textContent=err.message;doc.getElementById('kpSection').hidden=true;}
     }
     if(ready){const box=doc.getElementById('kpSection'),title=doc.getElementById('kpCategoryTitle');if(box&&title){box.hidden=false;title.setAttribute('tabindex','-1');title.focus({preventScroll:true});box.scrollIntoView({block:'start'});}}
     setup=null;
    }
    function resolve(a){try{return new URL(a.getAttribute('href'),doc.baseURI);}catch{return null;}}
    doc.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented)return;const u=resolve(a);if(!u||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
      const rel=u.pathname.slice(root.pathname.length);
      if((rel==='index.html'&&u.searchParams.get('hub')==='1'&&u.searchParams.get('tool')!=='5')||rel==='sections.html'){e.preventDefault();home();return;}
      if(rel==='furniture.html'){e.preventDefault();foundation();return;}
      if(rel==='index.html'&&u.searchParams.get('tool')==='5'){e.preventDefault();showDesign('tool-furniture','t5',u.searchParams.get('type')==='tv'?'tv':'wardrobe');return;}
      if(rel==='kitchen/layout-catalog-ar.txt'&&group==='kitchen'){e.preventDefault();window.open(u.href,'_blank','noopener,noreferrer');return;}
      if(!allowed[group].has(rel)){e.preventDefault();return;}
      if(!a.hasAttribute('download')){e.preventDefault();f.dataset.loading='';get('section-documents').setAttribute('aria-busy','true');f.src=u.href;}
    });
   });sectionFrames.set(key,f);get('section-documents').append(f);
  }get('section-documents').hidden=false;get('section-documents').setAttribute('aria-busy',String('loading' in f.dataset));f.hidden=false;
 }
 for(const el of document.querySelectorAll('#design-work [data-mw-initial-none]'))el.style.display='none';
 let designRuntime;const loadDesign=()=>designRuntime??=new Promise((res,rej)=>{const js=document.createElement('script');js.src='design-tools-runtime.js?v=workbench-1';js.onload=res;js.onerror=()=>{designRuntime=null;rej(Error('design assets'));};document.head.append(js);});
 const knownDesign={'tool-photo':'t2','tool-interior':'t3','tool-studio':'t4','tool-furniture':'foundation'};
 const pane=(id)=>{for(const e of ['t2','t3','t4','t5'])get(e).hidden=e!==id;get('design-foundation').hidden=id!=='foundation';get('design-external').hidden=!['t2','t3'].includes(id);get('design-message').textContent='';};
 async function showDesign(tile,id,type,start,track=true){if(!await canOpenTool(tile))return;if(track)nav.record('design:'+id+(type?':'+type:''));if(id==='foundation'&&track)startController?.restore('');switchView(tile);const run=stepSeq,t=access;get('design-work').hidden=false;pane(null);get('design-message').textContent='جاري فتح الأداة بنفس حساب محور…';
  try{const state=await json('/api/projects');if(run!==stepSeq||t!==access)return;if(!state?.who||state.who.role!==(owner?'owner':'engineer'))throw Object.assign(Error(),{status:403});
   if(id!=='foundation'&&!designBoot){await loadDesign();if(run!==stepSeq||t!==access)return;}pane(id);
   if(id!=='foundation'){
    if(typeof window.startMihwarDesignTools!=='function')throw Error('load');window.startMihwarDesignTools(id);
    if(!designBoot){get('t4eng').onclick=()=>get('t4file').click();designBoot=true;for(const k of ['t2','t3','t4','t5'])get(k+'back').onclick=()=>k==='t5'?foundation():home();}
   }
   if(id==='foundation')startController?.refresh();
   if(id==='t5'){get('t5pub').textContent=owner?'افتح نسخة في محرر STEP':'نزّل STEP للمحرر';const sel=get('t5type');sel.disabled=false;sel.value=type;sel.dispatchEvent(new Event('change'));sel.disabled=type==='tv';cabinetKind=type;window.__t5show?.();if(start){for(const [i,k] of ['t5w','t5h','t5d'].entries())get(k).value=String(start.dims[i]);get('t5cols').value=String(start.cols);get('t5gen').click();const dest=get('t5err').textContent?get('t5err'):get('t5view');dest.setAttribute('tabindex','-1');dest.focus({preventScroll:true});dest.scrollIntoView({block:'nearest'});}}
  }catch(e){if(run!==stepSeq||t!==access)return;pane(null);if(e.status===401||e.status===403)error(e,'');else get('design-message').textContent='الأداة ما اتفتحتش. حاول تاني من مساحة محور.';}
 }
 get('t5pub').onclick=async()=>{if(!access||!designBoot)return;if(!owner){get('t5step').click();return;}const t=access,sku=get('t5type').value,ref=window.mihwarCurrentCabinetStep?.();if(!ref?.blob)return;const btn=get('t5pub');btn.disabled=true;
  try{const {stepWorkspace,who}=await json('/api/projects');if(t!==access||get('t5').hidden)return;if(who?.role!=='owner'||stepWorkspace!==true||!stepFlow?.openLocalStep){get('t5step').click();return;}const buffer=await ref.blob.arrayBuffer();if(t!==access||get('t5').hidden)return;if(stepEditorOpen()&&!window.confirm('فيه نموذج مفتوح في محرر STEP. فتح نموذج جديد هيستبدله. تكمل؟'))return;stepFlow.close();nav.record('step');switchView('step-tab');const run=stepSeq;try{await stepFlow.openLocalStep({name:ref.name,buffer,title:sku==='tv'?'وحدة تلفزيون (من قسم الأساس)':'خزانة (من قسم الأساس)'});}catch(e){if(t===access&&run===stepSeq)error(e,'تعذّر فتح نموذج الخزانة. تقدر تنزّل STEP وتفتحه يدويًا.');}
  }catch(e){if(t===access)error(e,'تعذّر التحقق من صلاحية محرر STEP.');}finally{btn.disabled=false;}};
 get('design-wardrobe').onclick=()=>showDesign('tool-furniture','t5','wardrobe');get('design-tv').onclick=()=>showDesign('tool-furniture','t5','tv');
 for(const tile of tiles.filter(b=>b.dataset.otherTool))tile.onclick=()=>{
   if(!access)return;
   if(tile.id==='tool-kitchen'||tile.id==='tool-survey'){openSectionDocument(tile.id==='tool-kitchen'?'kitchen':'survey');return;}
   if(Object.hasOwn(knownDesign,tile.id)){showDesign(tile.id,knownDesign[tile.id]);return;}
 };
 get('renders-tab').onclick=async()=>{
   if(!access)return;nav.record('render');switchView('renders-tab');const my=stepSeq,token=access;get('projects').replaceChildren();get('versions').replaceChildren();get('upload').hidden=true;get('more-projects').hidden=true;
   try{
    const state=await json(owner?'/api/owner/projects':'/api/projects');if(my!==stepSeq||token!==access)return;
    projectPage=state.next??null;addProjects(state.items??state.projects);
    get('more-projects').hidden=!projectPage;get('upload').hidden=owner||!selected();msg(selected()?'':'لا توجد مشروعات متاحة.');await revisions();
   }catch(e){if(my===stepSeq&&token===access)error(e,'تعذّر تحميل مشروعات الرندرات.');}
 };
 get('step-tab').onclick=()=>openStep(stepEditorOpen());
 async function openStep(showEditor=false,track=true){
   if(!access)return;const resuming=stepEditorOpen();if(track)nav.record('step');switchView('step-tab');const my=stepSeq,token=access;if(resuming)get('step-tools').hidden=true;else get('step-status').textContent='جاري فتح المشروعات…';
   try{
    const state=await json('/api/projects');if(my!==stepSeq||token!==access)return;
    stepEnabled=state.stepOverview===true;stepFull=stepEnabled&&state.stepWorkspace===true;
    if(resuming&&stepFull){get('step-tools').hidden=false;stepFlow.presentEditor(showEditor);if(showEditor&&track)nav.record('step:editor');return;}
    if(resuming)stepFlow?.close();
    if(!stepEnabled){get('step-status').textContent=owner?'الأداة مش مفعّلة للحساب ده في المعاينة.':'الأيقونة ظاهرة، لكن التعديل والنشر بـ STEP مش مفعّلين لحسابك في المعاينة.';return;}
    if(stepFull&&stepFlow){await stepFlow.show({engineer:!owner,canManage:owner&&state.stepManageEngineer===true,privateDraft:state.stepPrivateOnly===true});return;}
    const x=await json('/api/owner/step/overview');if(my!==stepSeq||token!==access)return;
    get('step-status').textContent=x.mode==='fixture'?'معاينة محلية ببيانات تجريبية. مش متصلة بالموقع القديم.':x.projects.length?'':'مفيش مشروعات متاحة.';
    const statuses={open:'مفتوح',locked:'مقفول',unknown:'الحالة مش متاحة'};
    for(const p of x.projects){const row=document.createElement('li');row.textContent=p.label+' · '+(statuses[p.state]||statuses.unknown);get('step-list').append(row);}
   }catch(e){if(my===stepSeq&&token===access)error(e,'مشروعات STEP مش متاحة دلوقتي.');}
 };
 get('render-preview').onerror=()=>{if(!shown)return;clearPreview();msg('تعذّر عرض الصورة.');};
 function showAccount(ok){
   if(typeof ok.token!=='string'||!ok.token||!['owner','engineer'].includes(ok.who?.role))throw Error('Invalid signed-in response');
   access=ok.token;owner=ok.who.role==='owner';get('provider-admin-tab').hidden=true;clearToolView(ok.who.managedTools===true);void syncToolControl(access);get('person').textContent=ok.who.name+' · '+(owner?'مالك':'مهندس');
   get('owner-intro').hidden=!ownerEntry;get('heading').textContent=ownerEntry?'مساحة المالك':signInTitle;get('workspace-title').textContent='حسابك';
   get('scope').textContent=owner?'الرندرات الخاصة للعرض والتنزيل. التعديل والنشر في تبويب STEP منفصل.':'بتشوف ملفاتك ورندراتك بس. المالك يقدر يراجعها.';
   get('more-projects').hidden=true;get('upload').hidden=true;nav.start('home');switchView(null);
   get('unified-tabs').hidden=false;get('signin').hidden=true;get('work').hidden=false;document.body.classList.remove('gated');msg('');
 }
 const authPost=async(path,data)=>(await request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json();
 const codeBox=get('engineer-code-entry'),codeToggle=get('engineer-code-toggle'),codeForm=get('engineer-code-form');
 const codeField=get('engineer-code-field'),codeBack=get('engineer-code-back');
 let codeChallenge=null,codeEmail='',codeGeneration=0;
 function clearEmailCode(close=true){
   codeGeneration++;codeChallenge=null;codeEmail='';codeForm.reset();codeForm.elements.email.readOnly=false;
   codeForm.elements.otp.required=false;codeField.hidden=true;codeBack.hidden=true;
   const submit=codeForm.querySelector('button[type=submit]');submit.textContent='إرسال الرمز';submit.disabled=false;
   if(close){codeForm.hidden=true;codeToggle.setAttribute('aria-expanded','false');}
 }
 codeToggle.onclick=()=>{const open=codeForm.hidden;codeForm.hidden=!open;codeToggle.setAttribute('aria-expanded',String(open));if(open)codeForm.elements.email.focus();};
 codeBack.onclick=()=>{clearEmailCode(false);msg('');codeForm.elements.email.focus();};
 codeForm.onsubmit=async e=>{
   e.preventDefault();if(ownerEntry||access)return;
   const submit=codeForm.querySelector('button[type=submit]'),generation=codeGeneration;submit.disabled=true;
   try{
    if(!codeChallenge){
     const email=codeForm.elements.email.value.trim().toLowerCase();msg('جاري طلب الرمز…');
     const result=await authPost('/api/login/email-code/start',{email});
     if(generation!==codeGeneration||access)return;
     if(typeof result.challenge!=='string'||!result.challenge)throw Error('Code unavailable');
     codeChallenge=result.challenge;codeEmail=email;codeForm.elements.email.readOnly=true;codeForm.elements.otp.required=true;
     codeField.hidden=false;codeBack.hidden=false;submit.textContent='دخول';msg('راجع الإيميل واكتب الرمز هنا.');codeForm.elements.otp.focus();
    }else{
     const code=codeForm.elements.otp.value.replace(/[٠-٩۰-۹]/g,x=>String(x.charCodeAt(0)-(x.charCodeAt(0)>=1776?1776:1632)));
     if(!/^\d{6}$/.test(code)){msg('اكتب الست أرقام اللي وصلوك.');return;}
     codeForm.elements.otp.value='';
     const ok=await authPost('/api/login/email-code/complete',{email:codeEmail,code,challenge:codeChallenge});
     if(generation!==codeGeneration||access){if(typeof ok.token==='string')await request('/api/logout',{method:'POST',sessionToken:ok.token}).catch(()=>{});return;}
     if(ok.who?.role!=='engineer')throw Error('Wrong account');clearEmailCode();showAccount(ok);
    }
   }catch(e){if(generation===codeGeneration)msg(codeChallenge?'الرمز مش صحيح أو انتهت صلاحيته. جرّب تاني.':'مش قادر أبعت رمز للبريد ده. تأكد إنه البريد اللي سجله المالك.');}
   finally{if(generation===codeGeneration)submit.disabled=false;}
 };
 if(!ownerEntry)void json('/api/login/email-code/info').then(data=>{codeBox.hidden=data.enabled!==true;}).catch(()=>{});

 get('login').onsubmit=async e=>{
   e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;msg('جاري تسجيل الدخول…');
   const data={email:f.elements.email.value,password:f.elements.password.value},wanted=deviceEnabled&&f.elements.stay?.checked===true;f.elements.password.value='';
   try{
    const ok=await authPost('/api/login',data);
    clearEmailCode();
    if(ownerEntry&&ok.who?.role!=='owner'){
      if(typeof ok.token==='string'&&ok.token)try{await request('/api/logout',{method:'POST',sessionToken:ok.token});}catch{}
      reset();msg('الحساب ده مش حساب المالك. استخدم دخول المهندسين.');return;
    }
    if(wanted&&ok.who.role==='owner'){
     access=ok.token;
     try{const {ticket}=await authPost('/api/remember/enable',await handshake());mark(true);if(!marked())throw Error('Device marker unavailable');msg('جاري حفظ الدخول على الجهاز…');bridge(ticket);return;}
     catch{consumeFlow();mark(false);showAccount(ok);msg('سجّلنا الدخول، لكن تعذّر حفظه على الجهاز.');return;}
    }
    showAccount(ok);
   }catch(e){reset();error(e,'تعذّر فتح مساحة العمل.');}finally{b.disabled=false;}
 };
 let resumeBusy=false;
 async function bootDevice(){
  if(!canRemember())return;
  try{
   let h=new URLSearchParams(location.hash.slice(1));const outcome=h.get('mihwar_device');
   if(outcome){history.replaceState(null,'',canonical.href);const f=consumeFlow();
    if(outcome==='closed'||outcome==='close-retry'){mark(false);msg(outcome==='closed'?'تم تسجيل الخروج.':'تم الخروج على الجهاز، لكن تعذّر تأكيد إلغاء الجلسة عند الخدمة.');}
    else if(outcome==='ready'&&f?.state===h.get('state')&&valid(h.get('code'))&&valid(f.verifier)&&Date.now()-f.created<120_000){
     msg('جاري استعادة الدخول المحفوظ…');
     try{const ok=await authPost('/api/remember/redeem',{code:h.get('code'),verifier:f.verifier});if(ok.who?.role!=='owner')throw Error();activeDevice=true;showAccount(ok);}
     catch(e){if(e.status===401||e.status===403)mark(false);msg('تعذّر استعادة الدخول. سجّل دخولك من جديد.');}
    }else if((outcome==='missing'&&f?.state===h.get('state'))||outcome==='retry'){if(outcome==='missing')mark(false);msg('الدخول المحفوظ غير متاح الآن. سجّل دخولك من جديد.');}
   }
   deviceEnabled=(await json('/api/remember/info')).enabled===true;stay.hidden=!deviceEnabled;
   if(deviceEnabled&&!outcome&&!access&&marked()){
    resumeBusy=true;get('login').querySelector('button').disabled=true;msg('جاري استعادة الدخول المحفوظ…');
    const args=new URLSearchParams(await handshake());location.replace(apiOrigin+'/remember/resume?'+args.toString());
   }
  }catch{if(resumeBusy){get('login').querySelector('button').disabled=false;msg('تعذّر استعادة الدخول. سجّل دخولك من جديد.');}}
 }
 get('more-projects').onclick=async e=>{const b=e.currentTarget,token=access;b.disabled=true;try{const next=await json('/api/owner/projects'+param(projectPage));if(token!==access)return;addProjects(next.items);projectPage=next.next;b.hidden=!projectPage;}catch(err){if(token===access)error(err,'تعذّر تحميل باقي المشروعات.');}finally{b.disabled=false;}};
 get('more-versions').onclick=async e=>{const b=e.currentTarget,seq=epoch;b.disabled=true;try{await revisions(true);}catch(err){if(seq===epoch)error(err,'تعذّر تحميل باقي الملفات.');}finally{b.disabled=false;}};
 get('projects').onchange=()=>revisions().catch(e=>error(e,'تعذّر فتح المسودة.'));
 get('logout').onclick=async e=>{
  const b=e.currentTarget;b.disabled=true;mark(false);const saved=activeDevice;let warning=false;
  try{const out=await authPost('/api/logout',{});if(out.ticket){bridge(out.ticket);return;}warning=out.ok===false;}
  catch{warning=saved;}
  activeDevice=false;reset();b.disabled=false;msg(warning?'تم الخروج على الجهاز، لكن تعذّر تأكيد إلغاء الجلسة عند الخدمة.':'تم تسجيل الخروج.');
 };
 get('upload').onsubmit=async e=>{
  e.preventDefault();const f=get('file').files[0],b=e.currentTarget.querySelector('button'),project=selected(),token=access;
  if(!f||!project||owner)return;b.disabled=true;msg('جاري حفظ النسخة الخاصة…');
  try{await request('/api/projects/'+id(project)+'/upload?kind='+id(get('kind').value),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:f});if(token!==access)return;get('file').value='';msg('اتحفظت نسخة خاصة.');if(project===selected())await revisions();}
  catch(err){if(token===access)error(err,err.status===415?'استخدم PNG عادي (RGB أو RGBA، ‏8 بت)، بحد أقصى 12 ميجابايت.':err.status===413?'حجم الملف أكبر من المسموح.':'الحفظ ما تمّش.');}finally{b.disabled=false;}
 };
 if(ownerEntry)void bootDevice();
})();
