'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 let params,providerEntry,qaEntry;
 function readEntry(search){params=new URLSearchParams(search);const ownerEntry=params.get('mode')==='owner';providerEntry=ownerEntry&&params.get('section')==='provider';qaEntry=ownerEntry&&params.get('stepQa')==='1';}
 readEntry(location.search);
 const needsOwner=()=>providerEntry||qaEntry;
 const canonicalOwner=()=>params.get('mode')==='owner';
 function roleEntry(who){
  if(!['owner','engineer'].includes(who?.role))throw Error('Invalid signed-in response');
  if(needsOwner()&&who.role!=='owner')throw Object.assign(Error('Wrong account'),{status:403});
  const u=new URL(location.href);
  // Do not promote role-neutral bookmarks to owner-only deep links.
  if(!providerEntry&&u.searchParams.get('section')==='provider')u.searchParams.delete('section');
  if(!qaEntry&&u.searchParams.has('stepQa')){u.searchParams.delete('stepQa');u.searchParams.delete('qaRev');}
  if(who.role==='owner')u.searchParams.set('mode','owner');else u.searchParams.delete('mode');
  if(u.href!==location.href)history.replaceState(history.state,'',u);
  readEntry(u.search);
 }
 const apiOrigin='https://mihwar-engineers-staging.onrender.com', get=x=>document.getElementById(x);
 let privateRendersEnabled=false,privateRendersUI=null,engineLoad=null;
 let designBoot=false,access=null,owner=false,shown=null,epoch=0,projectPage=null,draftPage=null,revisionCount=0,stepEnabled=false,stepFull=false,stepSeq=0,activeTile=null;
 const stepShareReturn='mihwar.tab.step-share-return.v1';let stepShareClose=null;
 const stepShareKey=()=>new URLSearchParams(location.hash.slice(1)).get('stepShare');
 const signInTitle='تسجيل الدخول',signInDocTitle='محور | '+signInTitle;
 const marker='mihwar_owner_device_v1', cookiePath=location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/'), flowKey='mihwar.owner.handoff.v1';
 const tabKey='mihwar.tab.selector.v1',tabTransfer='mihwar.tab.handoff.v1',renderReturn='mihwar.tab.render-return.v1';
 function stored(k,value){try{if(value===undefined)return sessionStorage.getItem(k);if(value===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,value);}catch{}return null;}
 function keepRenderReturn(){const view=stepShareKey();if(valid(view))stored(stepShareReturn,view);const d=window.MihwarPrivateRenders?.readLink();if(d)stored(renderReturn,JSON.stringify(d));else stored(renderReturn,null);}
 const unpadded=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const random=()=>unpadded(crypto.getRandomValues(new Uint8Array(32))), valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
 const stay=get('stay-device');let deviceEnabled=false,activeDevice=false;
 const marked=()=>document.cookie.split(';').some(v=>v.trim()===marker+'=yes');
 const mark=enabled=>{try{document.cookie=`${marker}=${enabled?'yes':''}; Max-Age=${enabled?604800:0}; Path=${cookiePath}; Secure; SameSite=Lax`;}catch{}};
 function canRemember(){if(!stay||!window.crypto?.subtle)return false;try{void sessionStorage.length;return navigator.cookieEnabled;}catch{return false;}}
 async function handshake(){const stepQa=qaEntry;keepRenderReturn();const verifier=random(),state=random();const challenge=unpadded(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));sessionStorage.setItem(flowKey,JSON.stringify({state,verifier,created:Date.now(),provider:providerEntry===true,stepQa,release:/^[a-f0-9]{7,40}$/.test(params.get('release')||'')?params.get('release'):null}));return {state,challenge,...(stepQa?{stepQa:'1'}:{})};}
 function consumeFlow(){try{const x=JSON.parse(sessionStorage.getItem(flowKey)||'null');sessionStorage.removeItem(flowKey);return x;}catch{return null;}}
 const bridge=ticket=>{if(!valid(ticket))throw Error('missing handoff');location.replace(apiOrigin+'/remember/bridge#ticket='+ticket);};
 const names={step:'draft.step',layout:'draft.json',preview:'draft.glb',render:'render.png'};
 const labels={step:'STEP',layout:'JSON',preview:'GLB',render:'صورة رندر PNG'};
 const msg=s=>get('message').textContent=s, id=encodeURIComponent, selected=()=>get('projects').value;
 const request=async(path,{sessionToken=access,...opt}={})=>{
  const r=await fetch(apiOrigin+path,{...opt,cache:'no-store',credentials:'omit',redirect:'error',headers:{...(opt.headers||{}),...(sessionToken?{Authorization:'Bearer '+sessionToken}:{})}});
  if(!r.ok){const payload=await r.json().catch(()=>null);throw Object.assign(Error('unavailable'),{status:r.status,code:payload?.code});}return r;
 };
 const json=async path=>(await request(path)).json();
 let providerAdmin;try{providerAdmin=window.MihwarProviderHub?.({container:get('provider-admin'),request:async(path,opt)=>{
   if(!access||!owner)throw Object.assign(Error('Owner required'),{status:403});
   return (await request(path,{method:opt.method,...(opt.body?{body:JSON.stringify(opt.body),headers:{'Content-Type':'application/json'}}:{})})).json();
 }});}catch{get('provider-admin').replaceChildren();}
 let managedTools=null,managedRequired=false,pricingHandoff=false,ownerAdminReady=false;
 const adminEntry=get('provider-admin-tab'), adminHint=adminEntry.querySelector('small');
 function adminState(state){
   ownerAdminReady=state==='ready';adminEntry.hidden=state==='disabled';adminEntry.disabled=state==='checking';
   adminHint.textContent=state==='checking'?'جاري التحقق من الوصول…':state==='retry'?'تعذّر تحميل الإدارة · اضغط لإعادة المحاولة':'إدارة الأنظمة وصلاحيات المهندسين';
 }
 const toolIdsByTile={'tool-photo':'photo','tool-interior':'interior','tool-studio':'studio','tool-furniture':'furniture','tool-kitchen':'kitchen','tool-survey':'survey','renders-tab':'private-renders','step-tab':'step-edit','tool-musaeer':'musaeer'};
 function clearToolView(managed=false){managedRequired=managed;managedTools=null;pricingHandoff=false;Object.keys(toolIdsByTile).forEach(tile=>{get(tile).hidden=managed;});}
 async function syncToolControl(token,openRequested=providerEntry){
   if(owner)adminState('checking');
   if(!providerAdmin){if(owner){adminState('retry');if(openRequested)msg('لوحة المزوّد لم تتحمّل. أعد تحميل الصفحة.');}return;}
   const timeout=owner?new AbortController():null,timer=timeout?setTimeout(()=>timeout.abort(),12000):null;
   try{
    const data=await (timeout?(await request('/api/access/tools',{signal:timeout.signal})).json():json('/api/access/tools'));if(token!==access)return;
    if(owner){
     if(data.ownerAdmin!==true){adminState('disabled');if(openRequested)msg('لوحة المزوّد غير متاحة لهذا الحساب.');return;}
     pricingHandoff=data.pricingHandoff===true;
     providerAdmin.setCapabilities(data);adminState('ready');if(openRequested){msg('');openProviderControl();}
    }
    else if(data.managed===true){
     managedRequired=true;managedTools=data.tools||{};pricingHandoff=data.pricingHandoff===true;
     for(const [tile,k] of Object.entries(toolIdsByTile))get(tile).hidden=managedTools[k]!==true||(k==='musaeer'&&!pricingHandoff);
    }
   }catch{if(token===access&&owner){adminState('retry');if(openRequested)msg('ما قدرناش نتحقق من لوحة المزوّد. اضغط على لوحة المزوّد لإعادة المحاولة.');}}finally{if(timer!==null)clearTimeout(timer);}
 }
 async function canOpenTool(tile){
   if(!access)return false;
   const tool=toolIdsByTile[tile];if(owner||!managedRequired||!tool)return true;
   if(managedTools?.[tool]!==true){msg('الأداة دي مش متاحة للحساب ده.');return false;}
   const token=access;
   try{const verified=await json('/api/access/tools/'+tool);return token===access&&verified.enabled===true;}
   catch(e){if(token===access){if(e.status===403){get(tile).hidden=true;msg('صلاحية الأداة دي اتوقفت.');}else if(e.status===401)error(e,'');else msg('ما قدرناش نتأكد من صلاحية الأداة دلوقتي.');}return false;}
 }
 const LAYER_ORIGIN='https://mihwar-ai-layer.onrender.com';
 get('tool-ai-layer').addEventListener('click',()=>void openAiLayer());
 async function openAiLayer(){
  if(!access)return;
  const token=access;
  const w=window.open('about:blank','mihwar-ai-layer');
  if(!w){msg('المتصفح منع فتح المساعد. اسمح بالنوافذ المنبثقة وجرّب تاني.');return;}
  try{w.document.write('<p style="font-family:system-ui;padding:24px;direction:rtl">بنجهّز مساعد محور…</p>');w.document.close();}catch(_){}
  try{
   const r=await request('/api/layer/session-assertion',{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}});
   const a=await r.json();
   if(token!==access)throw Error('Session changed');
   if(!a||!a.sig)throw Error('No assertion');
   w.location.replace(LAYER_ORIGIN+'/#a='+encodeURIComponent(JSON.stringify({type:'mihwar-assertion',ok:true,assertion:a})));
  }catch(e){try{w.location.replace(LAYER_ORIGIN+'/');}catch(_){}}
 }
 get('tool-musaeer').addEventListener('click',e=>{
   if(!access){e.preventDefault();return;}
   if(owner&&!pricingHandoff)return;
   if(!owner&&!managedRequired)return;
   e.preventDefault();if(!pricingHandoff||(!owner&&managedTools?.musaeer!==true)){msg('المُسعِّر مش متاح للحساب ده.');return;}
   const token=access;
   window.MihwarPricingLaunch?.({report:msg,request:async(path,opt)=>{if(token!==access)throw Error('Session changed');return (await request(path,{method:opt.method,body:JSON.stringify(opt.body),headers:{'Content-Type':'application/json'}})).json();}});
 });
 function openProviderControl(track=true){
   if(!access||!owner||!providerAdmin||!ownerAdminReady)return;
   if(track)nav.record('provider-admin');switchView('provider-admin-tab');providerAdmin.show();
 }
 adminEntry.onclick=()=>{if(!access||!owner)return;if(!providerAdmin){location.reload();return;}if(ownerAdminReady)openProviderControl();else void syncToolControl(access,true);};

 const param=c=>c?'?after='+id(c):'';
 function clearPreview(){if(shown)URL.revokeObjectURL(shown);shown=null;get('render-preview').removeAttribute('src');get('preview-figure').hidden=true;get('preview-help').hidden=false;}
 function reset(){clearToolView();providerAdmin?.clear();adminState('disabled');stored(tabKey,null);access=null;privateRendersEnabled=false;privateRendersUI?.leave();privateRendersUI=null;clearPrivateStep();nav.stop();document.body.classList.add('gated');clearSectionFrames();startController?.reset();stepFlow?.close();document.body.classList.remove('section-open');if(designBoot){get('design-work').hidden=true;location.replace(location.href);return;}access=null;owner=false;stepEnabled=false;get('unified-tabs').hidden=true;switchView(null,true);epoch++;projectPage=null;draftPage=null;clearPreview();get('file').value='';get('login').reset();get('login').hidden=false;document.title=signInDocTitle;get('heading').textContent=signInTitle;get('signin').hidden=false;get('work').hidden=true;get('projects').replaceChildren();get('versions').replaceChildren();}
 function sessionError(e){
  if(!access||!(e.status===401||e.code==='account_disabled'))return false;
  if(furniture.active())furniture.disconnect(true);const recover=e.status===401&&activeDevice&&marked();stored(tabKey,null);
  if(recover){location.reload();return true;}
  activeDevice=false;mark(false);reset();msg(e.code==='account_disabled'?'الحساب موقوف أو عضويته اتلغت. راجع مسؤول محور.':'الجلسة انتهت. سجّل دخولك وهترجع لنفس المشروع أو الريندر.');return true;
 }
 function error(e,fallback){if(sessionError(e))return;if(e.code==='owner_confirmation_required')msg('تعذّر التحقق من عضوية المالك. ما اتغيرتش أي صلاحيات.');else if(e.code==='owner_file_unavailable')msg('الملف مش متاح لحساب المالك. لو نسخة قديمة من غير إذن، صلاحيتها ما اتغيرتش.');else if(e.status===403)msg('الحساب مش مسموح له بالعملية دي.');else msg(fallback);}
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
 const stepFlow=window.mihwarStepUI?.({get,request,json,onEditor:()=>nav.record('step:editor'),openPrivateRender:pid=>openPrivateRenders(pid,'')});
 function restoreScreen(key){
  if(key==='pilot-survey')return void openPilotSurvey(false);
  if(!access)return;
  if(key==='home'){home(false);return;}
  if(key==='provider-admin'){openProviderControl(false);return;}
  if(key==='render'){if(privateRendersEnabled)openPrivateRenders('','',undefined,false);else void openLegacyRenders(false);return;}
  if(key.startsWith('render:')){const [,p,r]=key.split(':');openPrivateRenders(p,r,undefined,false);return;}
  if(key==='step'||key==='step:editor'){openStep(key==='step:editor',false);return;}
  if(key.startsWith('doc:')){openSectionDocument(key.slice(4),undefined,false);return;}
  if(key.startsWith('foundation:')){const kind=key.slice(11);showDesign('tool-furniture','foundation',undefined,undefined,false);startController?.restore(kind);return;}
  const [tag,tool,kind]=key.split(':');if(tag!=='design')return;
  if(tool==='t5'){
   if(!designBoot||cabinetKind!==kind){foundation(false);return;}
   enterWorkshopScopes();switchView('tool-furniture');get('design-work').hidden=false;pane('t5');window.__t5show?.();return;
  }
  if(tool==='foundation')startController?.restore('');const tile=Object.keys(knownDesign).find(t=>knownDesign[t]===tool);if(tile)showDesign(tile,tool,undefined,undefined,false);
 }
 const tiles=Array.from(get('unified-tabs').querySelectorAll('button'));
 const menu=['unified-tabs','section-profile','section-menu-title','section-menu-caption'], sectionFrames=new Map(),root=new URL('../',location.href);
 const docs={kitchen:{tile:'tool-kitchen',url:'kitchen/index.html',label:'قسم المطابخ'},survey:{tile:'tool-survey',url:'survey/index.html?v=project-trash-review-1',label:'رفع المقاسات'},drilling:{tile:'tool-furniture',url:'furniture-drilling.html',label:'تخريم الدريسنج ومعاينة الورشة'},coffee:{tile:'tool-furniture',url:'furniture-drilling.html?view=coffee3D',label:'ركن القهوة 3D'},bedroom:{tile:'tool-furniture',url:'bedroom.html',label:'بلان توزيع غرفة النوم'},niche:{tile:'tool-furniture',url:'niche.html',label:'بلان توزيع النيش والبوفيه'}};
 function sizeKitchenFrame(){
  const f=sectionFrames.get('kitchen');if(!f||f.hidden||get('section-documents').hidden)return;
  const visibleHeight=window.visualViewport?.height||window.innerHeight, top=f.getBoundingClientRect().top+window.scrollY;
  f.style.minHeight='0';f.style.height=Math.max(270,Math.floor(visibleHeight-top-10))+'px';
 }
 window.addEventListener('resize',sizeKitchenFrame);window.visualViewport?.addEventListener('resize',sizeKitchenFrame);
 const allowed={
  kitchen:new Set(['kitchen/assembly.html','kitchen/index.html','kitchen/kitchen3.html','kitchen/kitchen3-compare.html','kitchen/ar-measure.html','kitchen/layout-catalog-ar.txt']),
  survey:new Set(['survey/index.html','room-plan.html','ar-measure.html']),
  furniture:new Set(['furniture-drilling.html','bedroom.html','niche.html','ar-measure.html','room-plan.html'])
 };
 const kitchenShortcutDocs={kitchenAssembly:'kitchen/assembly.html',kitchenReview:'kitchen/assembly.html?layout=review',kitchenCutlist:'kitchen/assembly.html?kitchen3=cutlist'+(params.get('review')==='b2'?'&review=b2':''),kitchenCompare:'kitchen/kitchen3-compare.html',kitchenAR:'kitchen/ar-measure.html?return=plan&cloud=1'};
 for(const [k,u] of Object.entries(kitchenShortcutDocs))docs[k]={tile:'tool-kitchen',url:u,label:'أدوات المطابخ'};
 const coffeeViews=new Set(['coffee','coffeeSides','coffee3D','coffeeSet']);
 const fixedCoffee=params.get('view');if(coffeeViews.has(fixedCoffee))docs.coffee={...docs.coffee,url:'furniture-drilling.html?view='+encodeURIComponent(fixedCoffee)};
 const routeKey=(u,slot)=>{
  const r=u.pathname.slice(root.pathname.length);
  if(r==='survey/index.html')return slot==='survey'?'survey':null;
  if(r==='room-plan.html')return slot==='survey'?(u.hash==='#survey-design'?'surveyFurniture':'surveyPlan'):['bedroom','niche'].includes(slot)&&(u.searchParams.get('device')==='1'||u.searchParams.get('measure')==='done')?'furniturePlan':null;
  if(r==='ar-measure.html')return slot==='survey'?'surveyAR':slot==='bedroom'||slot==='niche'?'furnitureAR':null;
  if(r==='bedroom.html'||r==='niche.html')return slot===r.slice(0,-5)?slot:null;
  if(r==='furniture-drilling.html'&&['coffee','drilling'].includes(slot))return coffeeViews.has(u.searchParams.get('view'))?'coffee':'drilling';
  if(Object.hasOwn(kitchenShortcutDocs,slot)){
   if(r==='kitchen/assembly.html')return u.searchParams.get('kitchen3')==='cutlist'?'kitchenCutlist':u.searchParams.get('layout')==='review'?'kitchenReview':'kitchenAssembly';
   if(r==='kitchen/kitchen3-compare.html')return 'kitchenCompare';
   if(r==='kitchen/ar-measure.html')return 'kitchenAR';
  }
  return null;
 };
 window.addEventListener('message',e=>{
  const d=e.data;if(e.origin!==root.origin||d?.type!=='mihwar-official-shortcut-ready'||!/^[-a-f0-9]{24}$/.test(d.token||''))return;
  const found=[...sectionFrames.entries()].find(([,f])=>!f.hidden&&f.contentWindow===e.source);if(!found||!access)return;
  const [slot,frame]=found;let u;try{u=new URL(frame.contentWindow.location.href);}catch{return;}
  if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname)||routeKey(u,slot)!==d.key)return;
  const token=access;
  void (async()=>{
   let allowed=false,document;try{const r=await request('/api/engineering/shortcut/access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({entry:d.key})});const res=await r.json();allowed=res.allowed===true&&res.entry===d.key;if(allowed){const doc=await request('/api/engineering/shortcut/document?entry='+encodeURIComponent(d.key));if(!doc.headers.get('content-type')?.startsWith('text/html'))throw Error();document=await doc.text();}}catch{allowed=false;}
   try{if(access===token&&frame.contentWindow===e.source&&frame.contentWindow.location.href===u.href){if(!allowed){delete frame.dataset.loading;if(!frame.hidden)get('section-documents').removeAttribute('aria-busy');}frame.contentWindow.postMessage({type:'mihwar-official-shortcut-result',key:d.key,token:d.token,allowed,document},root.origin);}}catch{}
  })();
 });
 async function openOfficialShortcut(){
  if(providerEntry||!access)return;
  const shortcut=params.get('shortcut');
  if(shortcut==='foundation')return foundation();
  if(shortcut==='fieldKitchen'&&owner){const clean=new URL(location.href);clean.searchParams.delete('shortcut');history.replaceState(history.state,'',clean);readEntry(clean.search);return openFieldKitchen();}
  if(shortcut==='legacyKitchen')return openSectionDocument('kitchen');
  if(Object.hasOwn(kitchenShortcutDocs,shortcut))return openSectionDocument(shortcut);
  if(['survey','surveyPlan','surveyAR','surveyFurniture'].includes(shortcut))return openSectionDocument('survey');
  if(['bedroom','niche','drilling','coffee'].includes(shortcut))return openSectionDocument(shortcut);
 }
 let pilotSurvey=null,pilotSurveyLeave=null;
 const pilotSurveyURL=new URL('engineers/field-projects.html?embedded=survey',root);
 function pilotSurveyOpen(){return !!pilotSurvey&&!pilotSurvey.hidden&&activeTile==='tool-survey';}
 async function leaveToHome(){if(pilotSurveyOpen()&&pilotSurveyLeave&&!await pilotSurveyLeave())return;home();}
 async function openPilotSurvey(track=true){
  if(!owner||!access||!await canOpenTool('tool-survey'))return;
  const signed=access;let permissions;
  try{try{permissions=await json('/api/new-projects/access');}catch(_){permissions=await json('/api/access/tools');}if(access!==signed)return;if(!(permissions?.survey===true||permissions?.ownerAdmin===true||permissions?.managedTools?.survey===true))throw Object.assign(Error('Survey unavailable'),{status:403});}
  catch(e){if(access===signed)error(e,'تعذّر فتح رفع المقاسات الجديدة.');return;}
  if(track)nav.record('pilot-survey');switchView('tool-survey');const panel=get('section-documents');panel.hidden=false;
  if(pilotSurvey){pilotSurvey.hidden=false;return;}
  const f=document.createElement('iframe');pilotSurvey=f;sectionFrames.set('pilot-survey',f);f.title='رفع المقاسات الجديدة';f.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads');f.referrerPolicy='no-referrer';
  const active=()=>{try{return owner&&access===signed&&pilotSurvey===f&&f.contentWindow.location.href===pilotSurveyURL.href;}catch{return false;}};
  f.addEventListener('load',()=>{
   if(!active())return;
   const allow=(path,method)=>method==='GET'&&(/^\/api\/engineering\/shortcut\/document\?entry=survey$/.test(path)||/^\/api\/survey\/projects(?:\/[0-9a-f]{32})?(?:\?(?:after=[0-9a-f]{32})?)?$/.test(path)||/^\/api\/new-projects\/survey\/document$/.test(path)||/^\/api\/new-projects\/survey\/projects(?:\/[0-9a-f]{32})?\?(?:after=[0-9a-f]{32}&)?format=2$/.test(path))||method==='POST'&&(/^\/api\/survey\/projects(?:\/[0-9a-f]{32}\/delete)?$/.test(path)||/^\/api\/new-projects\/survey\/projects(?:\/[0-9a-f]{32}\/delete)?\?format=2$/.test(path));
   f.contentWindow.MihwarEmbeddedFieldSurvey?.(Object.freeze({
    request:async(path,opt)=>{if(!active()||!allow(path,opt?.method))throw Object.assign(Error('Denied'),{status:403});try{const r=await request(path,opt);if(!active())throw Error('Closed');return r;}catch(e){if(active()&&e.status===401)sessionError(e);throw e;}},
    registerLeave:fn=>{if(active()&&typeof fn==='function')pilotSurveyLeave=fn;}
   }));
  });f.src=pilotSurveyURL.href;panel.append(f);
 }
 let surveyReturn=null,surveyMeasure=null,surveyDesign=null;
 const surveyAR=new URL('ar-measure.html?return=plan&survey=1&editor=1',root),surveyPlanner=new URL('room-plan.html#survey-design',root);
 function bindSurvey(f,doc,editor){
  const token=access,child=f.contentWindow,alive=href=>{try{return !!token&&access===token&&sectionFrames.get('survey')===f&&child.location.href===href;}catch{return false;}};
  const move=u=>{f.dataset.loading='';get('section-documents').setAttribute('aria-busy','true');f.src=u.href;};
  if(alive(editor.href)){
   const send=async(path,options)=>{if(!alive(editor.href))throw Object.assign(Error('Sign in again'),{status:401});const r=await request('/api/survey/projects'+path,options);if(!alive(editor.href))throw Object.assign(Error('Sign in again'),{status:401});return r.json();};
   const id=/^[0-9a-f]{32}$/;const detail=Object.freeze({projectTrash:window.MihwarProjectLifecycle,lifecycle:(path,payload)=>/^\/(?:trash(?:\?after=[0-9a-f]{32})?|[0-9a-f]{32}\/(?:lifecycle|trash|restore))$/.test(path)?send(path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:undefined):Promise.reject(Error('Invalid lifecycle request')),list:after=>send(id.test(after)?'?after='+after:''),get:k=>id.test(k)?send('/'+k):Promise.reject(Error('Invalid ID')),save:payload=>send('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),
    ar:ongoing=>{if(alive(editor.href)){surveyReturn=ongoing;move(surveyAR);}},furniture:async(ongoing,payload)=>{if(!alive(editor.href))return;try{await request('/api/engineering/shortcut/access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({entry:'surveyFurniture'})});if(alive(editor.href)){surveyReturn=ongoing;surveyDesign=payload;move(surveyPlanner);}}catch{if(alive(editor.href)){const n=doc.getElementById('saveStatus');if(n)n.textContent='توزيع الأثاث غير متاح للحساب ده. رفع المقاس لسه مفتوح.';}}},returnState:surveyReturn,measure:surveyMeasure});
   surveyReturn=surveyMeasure=null;child.dispatchEvent(new child.CustomEvent('mihwar-survey-bind',{detail}));return;
  }
  if(alive(surveyAR.href)){child.dispatchEvent(new child.CustomEvent('mihwar-survey-ar-bind',{detail:data=>{if(alive(surveyAR.href)){surveyMeasure=data;move(editor);}}}));return;}
  if(alive(surveyPlanner.href)&&surveyDesign){
   const model=doc.getElementById('rpStandalone'),heading=doc.getElementById('rpHeading');
   try{model.applySurveyReference(surveyDesign);heading.textContent='توزيع الأثاث على نسخة من رفع المقاس';doc.getElementById('kpSection').hidden=false;}catch(e){doc.getElementById('rpStatus').textContent='تعذّر فتح نسخة البلان للأثاث.';}finally{surveyDesign=null;}
   const back=doc.createElement('a');back.href=editor.href;back.className='btn';back.textContent='ارجع لرفع المقاس';heading.after(back);
  }
 }
 function clearSectionFrames(){pilotSurvey=pilotSurveyLeave=null;surveyReturn=surveyMeasure=surveyDesign=null;for(const f of sectionFrames.values())f.remove();sectionFrames.clear();get('section-documents').hidden=true;}
 function stepEditorOpen(){return !!get('step-frame-slot').querySelector('iframe');}
 function switchView(tile,keepDeep=false){
   if(tile!=='step-share-private'){if(stepShareClose&&!keepDeep&&valid(stepShareKey())){const u=new URL(location.href);u.hash='';history.replaceState(history.state,'',u);}stepShareClose?.();stepShareClose=null;get('step-share-private').hidden=true;}
   if(tile!=='renders-tab'){privateRendersUI?.leave();get('private-renders-work').hidden=true;if(!keepDeep)window.MihwarPrivateRenders?.writeLink(null);}
   if(tile!=='step-tab')get('step-private-library').hidden=true;
   if(tile!=='tool-furniture'&&furniture?.active()){furniture.checkpoint();furniture.leave();}
   get('furn-review').hidden=true;get('workspace-account-tag').textContent=tile==='tool-furniture'&&signedInName?signedInName:'دخول خاص';
   stepSeq++;activeTile=tile;clearPreview();
   if(!stepEditorOpen()){get('step-list').replaceChildren();get('step-status').textContent='';}
   for(const b of tiles)b.setAttribute('aria-pressed',String(b.id===tile));
   get('provider-admin').hidden=tile!=='provider-admin-tab';get('renders-work').hidden=tile!=='renders-tab';get('step-work').hidden=tile!=='step-tab';get('tool-notice').hidden=true;get('design-work').hidden=true;
   get('section-documents').hidden=true;for(const f of sectionFrames.values())f.hidden=true;
   get('section-bar').hidden=!tile;const display=tiles.find(b=>b.id===tile)?.querySelector('strong')?.textContent||'';get('section-title').textContent=display;
   for(const tag of menu)get(tag).hidden=!!tile||!access;const legacyEntries=get('legacy-project-entries'),legacyAccount=get('legacy-account-project-entries');if(legacyEntries)legacyEntries.hidden=!!tile||!access;if(legacyAccount)legacyAccount.hidden=!owner;document.body.classList.toggle('section-open',!!tile);document.body.classList.toggle('section-inline',['tool-photo','tool-interior','tool-studio','tool-furniture'].includes(tile));
   window.scrollTo(0,0);if(tile)get('section-title').focus({preventScroll:true});
 }
 function home(track=true){if(!access)return;if(track)nav.record('home');switchView(null);msg('');get('section-menu-title').focus({preventScroll:true});}
 get('section-home').onclick=()=>void leaveToHome();
 get('workspace-brand').onclick=(e)=>{if(access){e.preventDefault();void leaveToHome();}};
 const foundation=(track=true)=>showDesign('tool-furniture','foundation',undefined,undefined,track);
 for(const b of document.querySelectorAll('[data-mi-engineering]'))b.addEventListener('click',()=>{const x=b.dataset.miEngineering;if(x==='foundation')foundation();else if(x==='survey'||x==='kitchen')openSectionDocument(x);});
 let cabinetKind='',signedInName='';
 const startController=window.MihwarDesignStart?.({get,onSelect:kind=>nav.record('foundation:'+kind),start(start){if(!access)return;if(start.kind==='bedroom'||start.kind==='niche'){const saved=sectionFrames.get(start.kind);if(!furniture.mayReplace())return;furniture.checkpoint();if(saved){saved.remove();sectionFrames.delete(start.kind);}return openSectionDocument(start.kind,start);}if(!furniture.mayReplace())return;furniture.checkpoint();return showDesign('tool-furniture','t5',start.kind,start);},open(kind){if(kind==='bedroom'||kind==='niche')openSectionDocument(kind);},canResume(kind){return kind==='bedroom'||kind==='niche'?sectionFrames.has(kind):kind===cabinetKind&&get('t5out').style.display!=='none';},resume(kind){if(kind==='bedroom'||kind==='niche')openSectionDocument(kind);else if(kind===cabinetKind){enterWorkshopScopes();nav.record('design:t5:'+kind);switchView('tool-furniture');get('design-work').hidden=false;pane('t5');window.__t5show?.();}}});
 for(const a of document.querySelectorAll('#design-foundation [data-section-doc]'))a.onclick=e=>{e.preventDefault();if(['drilling','coffee'].includes(a.dataset.sectionDoc)){if(a.dataset.sectionDoc==='drilling'){furniture.chooseDrill();return;}get('furn-library-alert').textContent='معاينة عينة ركن القهوة متوقفة مؤقتًا.';get('furn-library-title').scrollIntoView();return;}openSectionDocument(a.dataset.sectionDoc);};
 let kitchenLaunching=false;
 async function openFieldKitchen(){
  if(kitchenLaunching||!access||!owner)return;
  kitchenLaunching=true;const token=access,tile=get('tool-kitchen');tile.setAttribute('aria-busy','true');msg('');
  try{
   const data=await (await request('/api/kitchen/handoff',{method:'POST'})).json();
   if(access!==token||activeTile)return;
   if(!/^[a-f0-9]{64}$/.test(data?.ticket||''))throw Error('Kitchen handoff unavailable');
   const u=new URL('kitchen/field-projects.html?cloud=1&from=menu',root);u.hash='kh='+data.ticket;location.assign(u.href);
  }catch(e){if(access===token&&!activeTile)error(e,'تعذّر فتح المطابخ الجديدة. حاول تاني.');}
  finally{kitchenLaunching=false;tile.removeAttribute('aria-busy');}
 }
 async function openKitchenStudio(){
  if(kitchenLaunching||!access)return;kitchenLaunching=true;const token=access,tile=get('tool-kitchen');tile.setAttribute('aria-busy','true');
  const u=new URL('kitchen/index.html?cloud=1',root);
  try{const data=await (await request('/api/kitchen/handoff',{method:'POST'})).json();if(access!==token)return;if(!/^[a-f0-9]{64}$/.test(data.ticket||''))throw Error('Kitchen handoff unavailable');u.hash='kh='+data.ticket;}
  catch(e){if(access!==token)return;if(e.status===401||e.status===403){error(e,'سجّل دخولك من جديد.');return;}u.search='?notice=cloud-unavailable';}
  finally{kitchenLaunching=false;tile.removeAttribute('aria-busy');}
  location.assign(u.href);
 }
 async function openSectionDocument(key,setup,track=true){const d=docs[key];if(!access||!d||!await canOpenTool(d.tile))return;if(key==='kitchen'&&track){void openKitchenStudio();return;}nav.record('doc:'+key);switchView(d.tile);const group=Object.hasOwn(kitchenShortcutDocs,key)?'kitchen':key==='kitchen'||key==='survey'?key:'furniture';get('section-title').textContent=d.label;document.body.classList.remove('section-inline');let f=sectionFrames.get(key),finishRoom;const roomTool=key==='bedroom'||key==='niche',roomRecord=setup?.record||null;const readyRoom=roomTool?new Promise(resolve=>{finishRoom=resolve;}):null;
  if(f&&group==='kitchen'&&track){const child=f.contentWindow;if(child?.MihwarKitchenProjects)child.MihwarKitchenProjects.goLibrary();else if(!('loading' in f.dataset))f.src=new URL(d.url,root).href;}
  if(roomTool)furniture.leave(key);if(!f){f=document.createElement('iframe');f.dataset.loading='';f.title=d.label;f.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads'+(['bedroom','niche'].includes(key)?' allow-forms':''));if(group==='survey'||group==='kitchen')f.setAttribute('allow','camera \'self\'; xr-spatial-tracking \'self\'');f.referrerPolicy='same-origin';const fixed=new URL(d.url,root);f.src=fixed.href;
   f.addEventListener('load',()=>{let doc;try{doc=f.contentDocument;if(!doc||!f.contentWindow.location.href.startsWith(root.href))return;}catch{return;}
    if(doc.querySelector('script[data-protected-document="1"]'))return; // Do not consume dimensions/state in the bookmark shell.
    delete f.dataset.loading;if(!f.hidden)get('section-documents').removeAttribute('aria-busy');
    if(roomTool&&f.contentWindow.location.href===fixed.href&&access){const room=doc.getElementById('rpStandalone');if(room){room.hidden=false;doc.getElementById('furn-plan-gate').hidden=true;}}
    if(group==='survey')bindSurvey(f,doc,fixed);
    if(setup&&roomTool&&f.contentWindow.location.href===fixed.href){
     const dims=setup.dims,fields=['t6w','t6l','t6h'].map(id=>doc.getElementById(id)),rootPlan=doc.getElementById('rpStandalone');let ready=false;
     if(fields.every(Boolean)&&rootPlan?.roomPlanSnapshot){
      try{if(setup.record){if(!rootPlan.furnitureRestore)throw Error('تعذّر تحميل توزيع الأثاث.');rootPlan.furnitureRestore(setup.record.draft);}else if(setup.survey){if(!rootPlan.applySurveyReference)throw Error('تعذّر فتح ملف رفع المقاس هنا.');rootPlan.applySurveyReference(setup.survey);}else{fields.forEach((field,i)=>{field.value=String(dims[i]);});fields[2].dispatchEvent(new Event('input',{bubbles:true}));}ready=!rootPlan.roomPlanSnapshot().room?.error;}
      catch(err){doc.getElementById('rpStatus').textContent=err.message;doc.getElementById('kpSection').hidden=true;}
     }
     if(ready){const box=doc.getElementById('kpSection'),title=doc.getElementById('kpCategoryTitle');if(box&&title){box.hidden=false;title.setAttribute('tabindex','-1');title.focus({preventScroll:true});box.scrollIntoView({block:'start'});}}
     if(!ready&&setup.record){finishRoom?.(false);return;}
     setup=null;
    }
    if(roomTool&&f.contentWindow.location.href===fixed.href){const rootPlan=doc.getElementById('rpStandalone');if(rootPlan){if(!rootPlan.dataset.furnitureEvents){rootPlan.dataset.furnitureEvents='1';for(const evt of ['input','change','click','pointerup','keydown'])rootPlan.addEventListener(evt,e=>{if(e.isTrusted)furniture.activity();queueMicrotask(furniture.checkpoint);});}finishRoom?.(true);}}
    function resolve(a){try{return new URL(a.getAttribute('href'),doc.baseURI);}catch{return null;}}
    doc.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented)return;const u=resolve(a);if(!u||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
      if(roomTool&&u.hash&&u.pathname===f.contentWindow.location.pathname&&u.search===f.contentWindow.location.search)return;
      const rel=u.pathname.slice(root.pathname.length);
      if((rel==='index.html'&&u.searchParams.get('hub')==='1'&&u.searchParams.get('tool')!=='5')||rel==='sections.html'){e.preventDefault();home();return;}
      if(rel==='furniture.html'){e.preventDefault();foundation();return;}
      if(rel==='index.html'&&u.searchParams.get('tool')==='5'){e.preventDefault();showDesign('tool-furniture','t5',u.searchParams.get('type')==='tv'?'tv':'wardrobe');return;}
      if(rel==='kitchen/layout-catalog-ar.txt'&&group==='kitchen'){e.preventDefault();window.open(u.href,'_blank','noopener,noreferrer');return;}
      if(group==='survey'&&![fixed.href,surveyAR.href,surveyPlanner.href].includes(u.href)){e.preventDefault();return;}
      if(!allowed[group].has(rel)){e.preventDefault();return;}
      if(!a.hasAttribute('download')){e.preventDefault();f.dataset.loading='';get('section-documents').setAttribute('aria-busy','true');f.src=u.href;}
    });
   });sectionFrames.set(key,f);get('section-documents').append(f);
  }get('section-documents').hidden=false;get('section-documents').setAttribute('aria-busy',String('loading' in f.dataset));f.hidden=false;if(group==='kitchen')requestAnimationFrame(sizeKitchenFrame);
  if(roomTool){lastFurnitureSurface='document';if(!('loading' in f.dataset))finishRoom?.(true);return readyRoom.then(ok=>{if(!ok||f.hidden||!access)return false;furniture.mount(key,roomRecord);return true;});}
 }
 if(new URL(location.href).searchParams.get('section')==='survey'){const observer=new MutationObserver(()=>{if(access&&!get('work').hidden){observer.disconnect();openSectionDocument('survey');}});observer.observe(get('work'),{attributeFilter:['hidden']});}
 for(const el of document.querySelectorAll('#design-work [data-mw-initial-none]'))el.style.display='none';
 let designRuntime;const loadDesign=()=>designRuntime??=new Promise((res,rej)=>{const js=document.createElement('script');js.src='design-tools-runtime.js?v=workshop-2';js.onload=res;js.onerror=()=>{designRuntime=null;rej(Error('design assets'));};document.head.append(js);});
 const knownDesign={'tool-photo':'t2','tool-interior':'t3','tool-studio':'t4','tool-furniture':'foundation'};
 const workshopCutNodes=[get('t5parts')?.closest('.card'),get('t5-review-csv'),get('t5-special-bom')],workshopNestNodes=[get('t5sum')];
 for(const n of workshopCutNodes)if(n)n.dataset.mwWorkshopScope='cut';for(const n of workshopNestNodes)if(n)n.dataset.mwWorkshopScope='nest';
 function setWorkshopScopes(cut,nest){const n=get('t5');n.classList.toggle('mw-workshop-cut-closed',!cut);n.classList.toggle('mw-workshop-nest-closed',!nest);}
 let workshopRequest=0;async function refreshWorkshopScopes(){const run=++workshopRequest,t=access;if(!t){setWorkshopScopes(false,false);return {};}
  if(owner||!managedRequired){setWorkshopScopes(true,true);return {cut:true,nest:true};}
  const check=async tool=>{try{return (await json('/api/access/tools/'+tool)).enabled===true;}catch{return false;}};
  const [cut,nest]=await Promise.all([check('cut-list'),check('nesting')]);if(run!==workshopRequest||t!==access)return {};
  setWorkshopScopes(cut,cut&&nest);return {cut,nest:cut&&nest};
 }
 function enterWorkshopScopes(){if(managedRequired&&!owner){setWorkshopScopes(false,false);void refreshWorkshopScopes();}else setWorkshopScopes(true,true);}
 const workshopClicks=new WeakSet();
 get('t5').addEventListener('click',e=>{const target=e.target.closest?.('button,a');const scope=target?.closest('[data-mw-workshop-scope]')?.dataset.mwWorkshopScope;
  if(!managedRequired||owner||!scope||workshopClicks.has(target))return;
  e.preventDefault();e.stopImmediatePropagation();void refreshWorkshopScopes().then(result=>{if(result[scope]===true){workshopClicks.add(target);try{target.click();}finally{workshopClicks.delete(target);}}});
 },true);

 const pane=(id)=>{for(const e of ['t2','t3','t4','t5'])get(e).hidden=e!==id;get('design-foundation').hidden=id!=='foundation';get('design-external').hidden=!['t2','t3'].includes(id);get('design-message').textContent='';};
 async function showDesign(tile,id,type,start,track=true){if(!await canOpenTool(tile))return;if(id==='t5')enterWorkshopScopes();if(track)nav.record('design:'+id+(type?':'+type:''));if(id==='foundation'){furniture.checkpoint();get('furn-project-bar').hidden=true;if(track)startController?.restore('');}switchView(tile);const run=stepSeq,t=access;get('design-work').hidden=false;pane(null);get('design-message').textContent='جاري فتح الأداة بنفس حساب محور…';
  try{const state=await json('/api/projects');if(run!==stepSeq||t!==access)return;if(!state?.who||state.who.role!==(owner?'owner':'engineer'))throw Object.assign(Error(),{status:403});
   if(id!=='foundation'&&!designBoot){await loadDesign();if(run!==stepSeq||t!==access)return;}pane(id);
   if(id!=='foundation'){
    if(typeof window.startMihwarDesignTools!=='function')throw Error('load');window.startMihwarDesignTools(id);
    if(!designBoot){get('t4eng').onclick=()=>get('t4file').click();designBoot=true;for(const k of ['t2','t3','t4','t5'])get(k+'back').onclick=()=>k==='t5'?foundation():home();}
   }
   if(id==='foundation'){startController?.refresh();void furniture.library();}
   if(id==='t5'){lastFurnitureSurface='cabinet';if(start||cabinetKind!==type){window.__t5Reset?.();window.MihwarFurnitureWorkshop?.setRates();}get('t5pub').textContent=owner?'افتح نسخة في محرر STEP':'نزّل STEP للمحرر';const sel=get('t5type');sel.disabled=false;sel.value=type;sel.dispatchEvent(new Event('change'));sel.disabled=true;get('t5h').min=type==='tv'?'250':'500';cabinetKind=type;if(start?.record){window.__t5Restore(start.record.draft);window.__t5show?.();}else{window.__t5show?.();}if(start&&!start.record){for(const [i,k] of ['t5w','t5h','t5d'].entries())get(k).value=String(start.dims[i]);get('t5cols').value=String(start.cols);get('t5gen').click();const dest=get('t5err').textContent?get('t5err'):get('t5generate-status');dest.setAttribute('tabindex','-1');dest.focus({preventScroll:true});dest.scrollIntoView({block:'nearest'});}furniture.mount(type,start?.record);void furniture.session().then(()=>{if(!get('t5').hidden){applyFurnitureMargin();window.MihwarFurnitureWorkshop?.prices(furniture.scope(),type);}});}
   return true;
  }catch(e){if(run!==stepSeq||t!==access)return false;pane(null);if(e.status===401||e.status===403)error(e,'');else get('design-message').textContent='الأداة ما اتفتحتش. حاول تاني من مساحة محور.';return false;}
 }
 let lastFurnitureSurface='cabinet';
 const furniture=window.MihwarFurnitureProjects({get,request,json,loggedIn:()=>!!access,showLibrary:()=>foundation(),expire:e=>{furniture.disconnect(true);error(e,'');},capture(kind,strict){if(kind==='wardrobe'||kind==='tv')return window.__t5Capture?.(strict);return sectionFrames.get(kind)?.contentDocument?.getElementById('rpStandalone')?.furnitureCapture?.();},async open(kind,record){if(kind==='wardrobe'||kind==='tv'){if(!await showDesign('tool-furniture','t5',kind,{record}))throw Error('open');}else{const f=sectionFrames.get(kind);if(f){f.remove();sectionFrames.delete(kind);}if(!await openSectionDocument(kind,{record}))throw Error('room');}},showReview(show=true){const isCabinet=lastFurnitureSurface==='cabinet';get('furn-review').hidden=!show;get('furn-project-bar').hidden=show;get('design-work').hidden=show||!isCabinet;get('section-documents').hidden=show||isCabinet;if(show){get('furn-review-title').focus({preventScroll:true});get('furn-review-title').scrollIntoView({block:'start'});}else {get('furn-hole-map').replaceChildren();get('furn-title').focus({preventScroll:true});}}});
 function applyFurnitureMargin(){const scope=furniture.scope();if(!scope)return;try{const saved=localStorage.getItem('mihwar-furniture-markup-v1:'+scope);if(saved!==null&&Number(saved)>=0&&Number(saved)<=100){const e=get('t5mk');e.value=saved;e.dispatchEvent(new Event('change'));}}catch{}}
 get('t5mk').addEventListener('change',()=>{const e=get('t5mk'),scope=furniture.scope();if(e.value===''||!e.validity.valid){try{e.value=(scope&&localStorage.getItem('mihwar-furniture-markup-v1:'+scope))||25;}catch{e.value=25;}get('furn-note').textContent='اكتب نسبة زيادة ربح من 0 إلى 100.';return;}if(scope)try{localStorage.setItem('mihwar-furniture-markup-v1:'+scope,e.value);}catch{get('furn-note').textContent='المتصفح ما قدرش يفتكر نسبة الربح.';}});
 for(const evt of ['input','change','click','pointerup','keydown'])get('t5').addEventListener(evt,()=>queueMicrotask(furniture.checkpoint));
 get('t5pub').onclick=async()=>{if(!access||!designBoot)return;if(!owner){get('t5step').click();return;}const t=access,sku=get('t5type').value,ref=window.mihwarCurrentCabinetStep?.();if(!ref?.blob){get('t5err').textContent='ولّد التصميم قبل فتح محرر STEP.';return;}const btn=get('t5pub');btn.disabled=true;
  try{const {stepWorkspace,who}=await json('/api/projects');if(t!==access||get('t5').hidden)return;if(who?.role!=='owner'||stepWorkspace!==true||!stepFlow?.openLocalStep){get('t5step').click();return;}const buffer=await ref.blob.arrayBuffer();if(t!==access||get('t5').hidden)return;if(stepEditorOpen()&&!window.confirm('فيه نموذج مفتوح في محرر STEP. فتح نموذج جديد هيستبدله. تكمل؟'))return;stepFlow.close();nav.record('step');switchView('step-tab');const run=stepSeq;try{await stepFlow.openLocalStep({name:ref.name,buffer,title:sku==='tv'?'وحدة تلفزيون (من قسم الأثاث)':'خزانة (من قسم الأثاث)'});}catch(e){if(t===access&&run===stepSeq)error(e,'تعذّر فتح نموذج الخزانة. تقدر تنزّل STEP وتفتحه يدويًا.');}
  }catch(e){if(t===access)error(e,'تعذّر التحقق من صلاحية محرر STEP.');}finally{btn.disabled=false;}};
 get('design-wardrobe').onclick=()=>showDesign('tool-furniture','t5','wardrobe');get('design-tv').onclick=()=>showDesign('tool-furniture','t5','tv');
 for(const tile of tiles.filter(b=>b.dataset.otherTool))tile.onclick=()=>{
   if(!access)return;
   if(tile.id==='tool-kitchen'||tile.id==='tool-survey'){
    const entry=tile.id==='tool-kitchen'?'kitchen':'survey';
    if(owner&&entry==='kitchen'){void openFieldKitchen();return;}
    if(owner){void openPilotSurvey();}else void openSectionDocument(entry);
    return;
   }
   if(Object.hasOwn(knownDesign,tile.id)){showDesign(tile.id,knownDesign[tile.id]);return;}
 };
 async function openLegacyRenders(track=true){if(!await canOpenTool('renders-tab'))return;
   if(!access)return;if(track)nav.record('render:legacy:');switchView('renders-tab');privateRendersUI?.leave();get('private-renders-work').hidden=true;get('legacy-renders-work').hidden=false;window.MihwarPrivateRenders?.writeLink(null);const my=stepSeq,token=access;get('projects').replaceChildren();get('versions').replaceChildren();get('upload').hidden=true;get('more-projects').hidden=true;
   try{
    const state=await json(owner?'/api/owner/projects':'/api/projects');if(my!==stepSeq||token!==access)return;
    projectPage=state.next??null;addProjects(state.items??state.projects);
    get('more-projects').hidden=!projectPage;get('upload').hidden=owner||!selected();msg(selected()?'':'لا توجد مشروعات متاحة.');await revisions();
   }catch(e){if(my===stepSeq&&token===access)error(e,'تعذّر تحميل مشروعات الرندرات.');}
 };
 const renderApi='/api/private-renders/projects';
 async function savePrivateStep({operation,title,name,file}){
  if(!/^.+\.st(?:e)?p$/i.test(name)||name.length>120||file.size>11*1024*1024||!file.size)throw Object.assign(Error('source_invalid'),{code:'source_invalid'});
  let source='';const bytes=new Uint8Array(await file.arrayBuffer());for(let p=0;p<bytes.length;p+=0x6000)source+=btoa(String.fromCharCode(...bytes.subarray(p,p+0x6000)));
  return (await request(renderApi+'/src-'+operation,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,name,source})})).json();
 }
 function loadRenderEngine(){
  if(window.MihwarPrivateRenderEngine)return Promise.resolve();if(engineLoad)return engineLoad;
  engineLoad=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='private-render-engine.bundle.js?v=step-bridge-2';script.onload=()=>window.MihwarPrivateRenderEngine?resolve():reject(Error('engine unavailable'));script.onerror=()=>{script.remove();reject(Error('engine unavailable'));};document.head.append(script);}).catch(e=>{engineLoad=null;throw e;});return engineLoad;
 }
 async function openPrivateRenders(pid='',rid='',message='',track=true){
  if(!await canOpenTool('renders-tab'))return;if(pid==='legacy')return openLegacyRenders(false);
  if((!privateRendersEnabled&&!!pid)||!window.MihwarPrivateRenders){
   switchView('renders-tab');const pane=get('private-renders-work'),retry=document.createElement('button');pane.hidden=false;get('legacy-renders-work').hidden=true;
   retry.type='button';retry.textContent='إعادة المحاولة';retry.onclick=()=>location.reload();pane.replaceChildren(document.createTextNode('استوديو الرندرات مش متاح الآن. مشروعك واللينك محفوظين. '),retry);return;
  }
  if(!privateRendersEnabled){if(track)nav.record('render');return openLegacyRenders(false);}
  if(track)nav.record(pid?'render:'+pid+':'+(rid||''):'render');const target={project:pid,render:rid};window.MihwarPrivateRenders.writeLink(target);
  switchView('renders-tab');const token=access,run=stepSeq,host=get('private-renders-work');host.hidden=false;get('legacy-renders-work').hidden=true;msg('');
  if(!privateRendersUI||!window.MihwarPrivateRenderEngine&&pid){host.textContent='جاري تجهيز استوديو الرندر…';
   try{if(pid)await loadRenderEngine();}catch{if(token===access&&run===stepSeq){host.replaceChildren(document.createTextNode('تعذّر تحميل محرك الرندر. '));const retry=document.createElement('button');retry.textContent='إعادة المحاولة';retry.onclick=()=>openPrivateRenders(pid,rid,message,false);host.append(retry);}return;}
  }
  if(token!==access||run!==stepSeq)return;
  privateRendersUI??=window.MihwarPrivateRenders.mount({host,request,go:openPrivateRenders,goStep:()=>openStep(false),sessionError,stepUpload:savePrivateStep,onLegacy:()=>openLegacyRenders(),onLogout:()=>get('logout').click()});
  await privateRendersUI.open({...target,isOwner:owner,message});
 }
 get('renders-tab').onclick=()=>openPrivateRenders();
 const privateStatus=(text,state)=>{const e=get('step-private-note');e.textContent=text;if(state)e.dataset.state=state;else delete e.dataset.state;return e;};
 async function loadPrivateStep(continuation=''){
  const parent=get('step-private-library'),list=get('step-private-recent'),run=stepSeq,token=access;parent.hidden=!privateRendersEnabled;if(parent.hidden)return;list.replaceChildren();privateStatus('جاري تحميل مشروعات STEP الخاصة…','busy');
  try{const data=await json(renderApi);if(run!==stepSeq||token!==access)return;
   for(const p of data.items){const row=document.createElement('li'),title=document.createElement('strong'),action=document.createElement('button');row.className='pr-row';title.textContent=p.title+(p.ownerName?' · '+p.ownerName:'');action.type='button';action.textContent=p.canWrite?'إنشاء ريندر خاص':'راجع الرندرات';action.className='pr-primary';action.onclick=()=>openPrivateRenders(p.id,'');row.append(title,action);list.append(row);if(continuation===p.id)action.focus();}
   privateStatus(continuation?'تم حفظ ملف STEP. افتح استوديو الرندر من زر إنشاء ريندر خاص.':data.items.length?'':'مفيش مشروع STEP جاهز للرندر. ارفع STEP أو افتح مشروعًا محفوظًا.',continuation?'success':'');
  }catch(e){if(run===stepSeq&&token===access&&!sessionError(e)){const row=privateStatus('تعذّر تحميل مشروعات STEP الخاصة.','error'),retry=document.createElement('button');retry.type='button';retry.textContent='إعادة المحاولة';retry.onclick=()=>loadPrivateStep(continuation);row.append(' ',retry);}}
 }
 get('step-private-saved').onclick=()=>openPrivateRenders();
 const privateFile=get('step-private-file'),privateTitle=get('step-private-name'),privateForm=get('step-private-upload-form');let uploadDraft=null;
 function clearPrivateStep(){uploadDraft=null;privateForm.reset();get('step-private-upload').open=false;get('step-private-recent').replaceChildren();get('step-private-note').replaceChildren();}

 privateFile.onchange=()=>{const f=privateFile.files[0];uploadDraft=null;if(f&&!privateTitle.value.trim())privateTitle.value=f.name.replace(/\.(?:stp|step)$/i,'').slice(0,100);};
 privateForm.onsubmit=async e=>{
  e.preventDefault();if(!access||!privateRendersEnabled)return;const b=privateForm.querySelector('button'),file=privateFile.files[0],title=privateTitle.value.trim(),token=access,run=stepSeq;if(!file||!title||b.disabled)return;
  if(!uploadDraft||uploadDraft.title!==title)uploadDraft={operation:crypto.randomUUID(),title};b.disabled=true;privateStatus('جاري رفع وحفظ ملف STEP الخاص…','busy');
  try{const p=await savePrivateStep({...uploadDraft,file,name:file.name});if(token!==access||run!==stepSeq)return;privateForm.reset();uploadDraft=null;get('step-private-upload').open=false;void loadPrivateStep(p.id);}
  catch(e){if(run===stepSeq&&token===access&&!sessionError(e))privateStatus(e.code==='source_invalid'?'اختار ملف STEP صحيح لحد 11 ميجابايت.':e.code==='render_source_quota'?'الحساب وصل لحد 50 مشروع STEP مرفوع.':'ما اتأكدناش من الحفظ. ممكن تعيد محاولة نفس الملف.','error');}finally{b.disabled=false;}
 };
 get('step-tab').onclick=()=>openStep(stepEditorOpen());
 async function openStep(showEditor=false,track=true){if(!await canOpenTool('step-tab'))return;
   if(!access)return;const resuming=stepEditorOpen();if(track)nav.record('step');switchView('step-tab');const my=stepSeq,token=access;if(resuming)get('step-tools').hidden=true;else get('step-status').textContent='جاري فتح المشروعات…';
   try{
    const state=await json('/api/projects');if(my!==stepSeq||token!==access)return;
    privateRendersEnabled=privateRendersEnabled||state.privateRenders===true;void loadPrivateStep();
    stepEnabled=state.stepOverview===true;stepFull=stepEnabled&&state.stepWorkspace===true;
    if(resuming&&stepFull){get('step-tools').hidden=false;stepFlow.presentEditor(showEditor);if(showEditor&&track)nav.record('step:editor');return;}
    if(resuming)stepFlow?.close();
    if(!stepEnabled){if(privateRendersEnabled){get('step-status').textContent='تقدر تحفظ وتشغّل رندر لمشروع خاص. نشر رابط عميل وإعدادات المحرر المتقدم مش مفعّلين للحساب ده.';return;}get('step-status').textContent=owner?'الأداة مش مفعّلة للحساب ده في المعاينة.':'الأيقونة ظاهرة، لكن التعديل والنشر بـ STEP مش مفعّلين لحسابك في المعاينة.';return;}
    if(stepFull&&stepFlow){await stepFlow.show({engineer:!owner,canManage:owner&&state.stepManageEngineer===true,privateRender:privateRendersEnabled,privateDraft:state.stepPrivateOnly===true,qa:owner&&params.get('stepQa')==='1'});return;}
    const x=await json('/api/owner/step/overview');if(my!==stepSeq||token!==access)return;
    get('step-status').textContent=x.mode==='fixture'?'معاينة محلية ببيانات تجريبية. مش متصلة بالموقع القديم.':x.projects.length?'':'مفيش مشروعات متاحة.';
    const statuses={open:'مفتوح',locked:'مقفول',unknown:'الحالة مش متاحة'};
    for(const p of x.projects){const row=document.createElement('li');row.textContent=p.label+' · '+(statuses[p.state]||statuses.unknown);get('step-list').append(row);}
   }catch(e){if(my===stepSeq&&token===access)error(e,'مشروعات STEP مش متاحة دلوقتي.');}
 };
 get('render-preview').onerror=()=>{if(!shown)return;clearPreview();msg('تعذّر عرض الصورة.');};
 function openStepShare(key){
  if(!valid(key)||!window.MihwarStepShareViewer)return;
  switchView('step-share-private',true);get('step-share-private').hidden=false;get('section-title').textContent='عرض STEP خاص';
  stepShareClose?.();stepShareClose=window.MihwarStepShareViewer.mount({host:get('step-share-private-host'),key,mode:'private',request});
  get('step-share-home').onclick=()=>{const u=new URL(location.href);if(u.hash.startsWith('#stepShare=')){u.hash='';history.replaceState(history.state,'',u);}stored(stepShareReturn,null);home();};
 }
 function showAccount(ok){
   if(typeof ok.token!=='string'||!ok.token)throw Error('Invalid signed-in response');roleEntry(ok.who);
   const wanted=window.MihwarPrivateRenders?.readLink();const share=stepShareKey()||stored(stepShareReturn);stored(stepShareReturn,null);access=ok.token;privateRendersEnabled=ok.privateRenders===true;owner=ok.who.role==='owner';adminState(owner?'checking':'disabled');clearToolView(ok.who.managedTools===true);signedInName=ok.who.name||'';get('person').textContent=ok.who.name+' · '+(owner?'مالك':'مهندس');
   get('owner-intro').hidden=!owner;get('heading').textContent=owner?'مساحة المالك':'مساحة المهندسين';document.title='محور | '+get('heading').textContent;get('workspace-title').textContent='حسابك';
   get('scope').textContent=owner?'الرندرات الخاصة للعرض والتنزيل. التعديل والنشر في تبويب STEP منفصل.':'بتشوف ملفاتك ورندراتك بس. المالك يقدر يراجعها.';
   get('more-projects').hidden=true;get('upload').hidden=true;nav.start('home');switchView(null,true);
   get('unified-tabs').hidden=false;get('signin').hidden=true;get('work').hidden=false;document.body.classList.remove('gated');msg('');void furniture.signedIn(ok.who);const shortcutSession=access;void syncToolControl(shortcutSession).then(()=>{if(access===shortcutSession)return openOfficialShortcut();});if(valid(share)&&!providerEntry&&!params.has('shortcut')){const u=new URL(location.href);u.hash='stepShare='+share;history.replaceState(history.state,'',u);openStepShare(share);}else if(owner&&qaEntry&&!providerEntry&&!params.has('shortcut'))void openStep(false);else if(wanted&&!providerEntry&&!params.has('shortcut'))void openPrivateRenders(wanted.project,wanted.render);
 }
 const authPost=async(path,data)=>(await request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json();
 const loginForm=get('login'),loginEmail=get('login-email'),loginPassword=get('login-password'),loginStay=get('login-stay'),loginSubmit=get('login-submit');
 loginForm.onsubmit=async e=>{
   e.preventDefault();if(loginSubmit.disabled)return;const b=loginSubmit;b.disabled=true;clearTab();get('resume-tab').hidden=true;get('resume-retry').hidden=true;msg('جاري تسجيل الدخول…');
   const data={email:loginEmail.value,password:loginPassword.value},wanted=deviceEnabled&&loginStay.checked===true;loginPassword.value='';
   try{
    const ok=await authPost('/api/login',data);
    if(needsOwner()&&ok.who?.role!=='owner'){
      if(typeof ok.token==='string'&&ok.token)try{await request('/api/logout',{method:'POST',sessionToken:ok.token});}catch{}
      reset();msg('الحساب ده ما يقدرش يفتح القسم المطلوب. افتح صفحة الدخول الرئيسية أو سجّل بالحساب المصرّح له.');return;
    }
    if(typeof ok.token!=='string'||!ok.token)throw Error('Invalid signed-in response');roleEntry(ok.who);
    if(wanted&&ok.who.role==='owner'){
     access=ok.token;
     try{const {ticket}=await authPost('/api/remember/enable',await handshake());mark(true);if(!marked())throw Error('Device marker unavailable');msg('جاري حفظ الدخول على الجهاز…');bridge(ticket);return;}
     catch{consumeFlow();mark(false);showAccount(ok);msg('سجّلنا الدخول، لكن تعذّر حفظه على الجهاز.');return;}
    }
    if(ok.tabResume&&canTab()){
     access=ok.token;try{if(await enrollTab())return;}catch{clearTab();showAccount(ok);msg('تم تسجيل الدخول، لكن المتصفح ما قدرش يجهّز استعادته بعد التحديث.');return;}
    }
    showAccount(ok);
   }catch(e){reset();loginEmail.value=data.email;loginPassword.value='';msg(e.code==='account_disabled'?'الحساب موقوف أو عضويته اتلغت. راجع مسؤول محور.':e.code==='verification_required'?'لازم تأكد بريدك الإلكتروني الأول.':e.status===401?'البريد أو كلمة السر غير صحيحة.':e.status===429?'محاولات دخول كثيرة. استنى شوية وحاول تاني.':'تعذّر الاتصال بخدمة الدخول. حاول مرة تانية.');}finally{b.disabled=false;}
 };
 // Credentials have no form names; without this ready handler, no native request carries them.
 for(const control of [loginEmail,loginPassword,loginStay,loginSubmit])control.disabled=false;
 get('login-readiness').hidden=true;
 let resumeBusy=false;
 async function bootDevice(){
  if(!canRemember())return;
  try{
   let h=new URLSearchParams(location.hash.slice(1));const outcome=h.get('mihwar_device');
   if(outcome){const u=new URL(location.href);u.hash='';history.replaceState(null,'',u);const back=stored(renderReturn);stored(renderReturn,null);if(back)try{window.MihwarPrivateRenders?.writeLink(JSON.parse(back));}catch{}const f=consumeFlow();
    if(outcome==='closed'||outcome==='close-retry'){mark(false);msg(outcome==='closed'?'تم تسجيل الخروج.':'تم الخروج على الجهاز، لكن تعذّر تأكيد إلغاء الجلسة عند الخدمة.');}
    else if(outcome==='ready'&&f?.state===h.get('state')&&valid(h.get('code'))&&valid(f.verifier)&&Date.now()-f.created<120_000){
     msg('جاري استعادة الدخول المحفوظ…');
     try{const ok=await authPost('/api/remember/redeem',{code:h.get('code'),verifier:f.verifier});if(ok.who?.role!=='owner')throw Error();
      if(f.provider===true){u.searchParams.set('mode','owner');u.searchParams.set('section','provider');if(/^[a-f0-9]{7,40}$/.test(f.release||''))u.searchParams.set('release',f.release);providerEntry=true;}
      if(f.stepQa===true)u.searchParams.set('stepQa','1');
      if(f.provider===true||f.stepQa===true){history.replaceState(history.state,'',u);readEntry(u.search);}
      activeDevice=true;showAccount(ok);}
     catch(e){if(e.status===401||e.status===403)mark(false);msg('تعذّر استعادة الدخول. سجّل دخولك من جديد.');}
    }else if((outcome==='missing'&&f?.state===h.get('state'))||outcome==='retry'){if(outcome==='missing')mark(false);msg('الدخول المحفوظ غير متاح الآن. سجّل دخولك من جديد.');}
   }
   deviceEnabled=(await json('/api/remember/info')).enabled===true;stay.hidden=!deviceEnabled;
   if(deviceEnabled&&!outcome&&!access&&!loginSubmit.disabled&&marked()){
    resumeBusy=true;loginForm.hidden=true;get('login').querySelector('button').disabled=true;msg('جاري استعادة الدخول المحفوظ…');
    const args=new URLSearchParams(await handshake());location.replace(apiOrigin+'/remember/resume?'+args.toString());
   }
  }catch{if(resumeBusy){resumeBusy=false;get('login').querySelector('button').disabled=false;msg('تعذّر استعادة الدخول. سجّل دخولك من جديد.');}}
 }
 get('more-projects').onclick=async e=>{const b=e.currentTarget,token=access;b.disabled=true;try{const next=await json('/api/owner/projects'+param(projectPage));if(token!==access)return;addProjects(next.items);projectPage=next.next;b.hidden=!projectPage;}catch(err){if(token===access)error(err,'تعذّر تحميل باقي المشروعات.');}finally{b.disabled=false;}};
 get('more-versions').onclick=async e=>{const b=e.currentTarget,seq=epoch;b.disabled=true;try{await revisions(true);}catch(err){if(seq===epoch)error(err,'تعذّر تحميل باقي الملفات.');}finally{b.disabled=false;}};
 get('projects').onchange=()=>revisions().catch(e=>error(e,'تعذّر فتح المسودة.'));
 get('logout').onclick=async e=>{
  const b=e.currentTarget;b.disabled=true;furniture.disconnect(false);mark(false);keepRenderReturn();clearTab();let warning=false;
  try{const out=await authPost('/api/logout',{});if(out.ticket){bridge(out.ticket);return;}warning=out.ok===false;}
  catch{warning=true;}
  activeDevice=false;stored(stepShareReturn,null);if(valid(stepShareKey())){const u=new URL(location.href);u.hash='';history.replaceState(history.state,'',u);}reset();b.disabled=false;msg(warning?'تم الخروج على الجهاز، لكن تعذّر تأكيد إلغاء الجلسة عند الخدمة.':'تم تسجيل الخروج.');
 };
 get('upload').onsubmit=async e=>{
  e.preventDefault();const f=get('file').files[0],b=e.currentTarget.querySelector('button'),project=selected(),token=access;
  if(!f||!project||owner)return;b.disabled=true;msg('جاري حفظ النسخة الخاصة…');
  try{await request('/api/projects/'+id(project)+'/upload?kind='+id(get('kind').value),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:f});if(token!==access)return;get('file').value='';msg('اتحفظت نسخة خاصة.');if(project===selected())await revisions();}
  catch(err){if(token===access)error(err,err.status===415?'استخدم PNG عادي (RGB أو RGBA، ‏8 بت)، بحد أقصى 12 ميجابايت.':err.status===413?'حجم الملف أكبر من المسموح.':'الحفظ ما تمّش.');}finally{b.disabled=false;}
 };
 function clearTab(){stored(tabKey,null);stored(tabTransfer,null);}
 function canTab(){return !!window.crypto?.subtle&&navigator.cookieEnabled;}
 function tabText(text,{retry=false}={}){const note=get('resume-tab');note.hidden=!text;note.textContent=text;get('resume-retry').hidden=!retry;}
 async function tabHandshake(slot){
  if(valid(stepShareKey()))stored(stepShareReturn,stepShareKey());
  const verifier=random(),state=random(),challenge=unpadded(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const here=new URL(location.href);here.hash='';const route=here.search.length<=400?here.search:'';
  stored(tabTransfer,JSON.stringify({state,verifier,slot,created:Date.now(),route}));
  if(!stored(tabTransfer))throw Error('tab context unavailable');return {slot,state,challenge,owner:canonicalOwner()};
 }
 async function enrollTab(){
  const slot=random();stored(tabKey,slot);if(stored(tabKey)!==slot)return false;
  const {ticket}=await authPost('/api/tab/enroll',await tabHandshake(slot));if(!valid(ticket))throw Error('tab handoff unavailable');
  tabText('جاري تجهيز الجلسة الآمنة…');location.replace(apiOrigin+'/tab/bridge#'+new URLSearchParams({ticket,owner:canonicalOwner()?'1':'0'}));return true;
 }
 async function resumeTab(){
  const slot=stored(tabKey);if(!canTab()||!valid(slot))return false;loginForm.hidden=true;tabText('جاري استعادة الجلسة…');loginSubmit.disabled=true;
  try{const p=await tabHandshake(slot);location.replace(apiOrigin+'/tab/resume?'+new URLSearchParams({...p,owner:p.owner?'1':'0'}));return true;}
  catch{loginSubmit.disabled=false;loginForm.hidden=false;tabText('تعذّر التحقق من الجلسة. أعد المحاولة أو سجّل الدخول من جديد.',{retry:true});return true;}
 }
 async function finishTab(h){
  const url=new URL(location.href);url.hash='';let f=null;try{f=JSON.parse(stored(tabTransfer)||'null');}catch{}stored(tabTransfer,null);
  const outcome=h.get('mihwar_tab'),good=f&&valid(f.slot)&&f.slot===stored(tabKey)&&Date.now()-f.created<120_000;
  if(good&&typeof f.route==='string'&&(!f.route||/^\?[^#]{0,399}$/.test(f.route)))url.search=f.route;
  history.replaceState(history.state,'',url);
  if(outcome==='retry'){tabText('تعذّر استعادة الجلسة. أعد المحاولة أو سجّل الدخول من جديد.',{retry:!!good});return;}
  if(!good||f.state!==h.get('state')){clearTab();tabText('تعذّر تأكيد الجلسة. سجّل دخولك من جديد.');return;}
  // The first-party return carries a fragment; recover the verified original route before choosing a view.
  readEntry(url.search);
  if(outcome==='missing'){clearTab();tabText('الجلسة انتهت. سجّل دخولك للرجوع لنفس المكان.');return;}
  if(outcome!=='ready'||!valid(h.get('code'))||!valid(f.verifier)){clearTab();tabText('تعذّر تأكيد الجلسة. سجّل دخولك من جديد.');return;}
  loginSubmit.disabled=true;tabText('جاري تأكيد الجلسة…');
  try{const ok=await authPost('/api/tab/redeem',{code:h.get('code'),verifier:f.verifier,slot:f.slot});if(needsOwner()&&ok.who?.role!=='owner')throw Object.assign(Error('Wrong account'),{status:403});activeDevice=ok.remembered===true;tabText('');showAccount(ok);}
  catch(e){if(e.status===401||e.status===403){clearTab();tabText(e.code==='account_disabled'?'الحساب موقوف أو عضويته اتلغت.':'الجلسة انتهت. سجّل دخولك للرجوع لنفس المكان.');}else tabText('تعذّر التحقق من الجلسة. أعد المحاولة أو سجّل الدخول من جديد.',{retry:true});}
  finally{loginSubmit.disabled=false;}
 }
 get('resume-retry').onclick=()=>{void resumeTab();};
 void (async()=>{const h=new URLSearchParams(location.hash.slice(1));
  if(h.has('mihwar_tab')){await finishTab(h);if(!access&&h.get('mihwar_tab')==='missing'&&marked())await bootDevice();if(!access&&!resumeBusy)loginForm.hidden=false;return;}
  if(h.has('mihwar_device')||!await resumeTab()){await bootDevice();if(!access&&!resumeBusy)loginForm.hidden=false;}
 })();
})();
