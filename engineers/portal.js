'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 const ownerEntry=new URLSearchParams(location.search).get('mode')==='owner';
 const apiOrigin='https://mihwar-engineers-staging.onrender.com', get=x=>document.getElementById(x);
 let designBoot=false,access=null,owner=false,shown=null,epoch=0,projectPage=null,draftPage=null,revisionCount=0,stepEnabled=false,stepFull=false,stepSeq=0,activeTile=null;
 const signInTitle=ownerEntry?'دخول المالك':'دخول المهندسين';
 if(ownerEntry){document.title='محور | دخول المالك';get('heading').textContent=signInTitle;get('login-title').textContent='تسجيل الدخول — حساب المالك';get('role-entry').textContent='دخول المهندسين';get('role-entry').href='./';}
 const names={step:'draft.step',layout:'draft.json',preview:'draft.glb',render:'render.png'};
 const labels={step:'STEP',layout:'JSON',preview:'GLB',render:'صورة رندر PNG'};
 const msg=s=>get('message').textContent=s, id=encodeURIComponent, selected=()=>get('projects').value;
 const request=async(path,opt={})=>{
  const r=await fetch(apiOrigin+path,{...opt,cache:'no-store',credentials:'omit',redirect:'error',headers:{...(opt.headers||{}),...(access?{Authorization:'Bearer '+access}:{})}});
  if(!r.ok){const payload=await r.json().catch(()=>null);throw Object.assign(Error('unavailable'),{status:r.status,code:payload?.code});}return r;
 };
 const json=async path=>(await request(path)).json();
 const param=c=>c?'?after='+id(c):'';
 function clearPreview(){if(shown)URL.revokeObjectURL(shown);shown=null;get('render-preview').removeAttribute('src');get('preview-figure').hidden=true;get('preview-help').hidden=false;}
 function reset(){document.body.classList.add('gated');if(designBoot){get('design-work').hidden=true;location.replace(location.href);return;}access=null;owner=false;stepEnabled=false;get('unified-tabs').hidden=true;switchView(null);epoch++;projectPage=null;draftPage=null;clearPreview();get('file').value='';get('login').reset();get('heading').textContent=signInTitle;get('signin').hidden=false;get('work').hidden=true;get('projects').replaceChildren();get('versions').replaceChildren();}
 function error(e,fallback){if(e.status===401||e.status===403){reset();msg('الدخول غير متاح أو الصلاحية اتوقفت.');}else if(e.code==='owner_confirmation_required')msg('تعذّر التحقق من عضوية المالك. ما اتغيرتش أي صلاحيات.');else if(e.code==='owner_file_unavailable')msg('الملف مش متاح لحساب المالك. لو نسخة قديمة من غير إذن، صلاحيتها ما اتغيرتش.');else msg(fallback);}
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
 const stepFlow=window.mihwarStepUI?.({get,request,json});
 const tiles=Array.from(get('unified-tabs').querySelectorAll('button'));
 function switchView(tile){
   stepFlow?.close();stepSeq++;activeTile=tile;clearPreview();
   get('step-list').replaceChildren();get('step-status').textContent='';
   for(const b of tiles)b.setAttribute('aria-pressed',String(b.id===tile));
   get('renders-work').hidden=tile!=='renders-tab';get('step-work').hidden=tile!=='step-tab';get('tool-notice').hidden=true;get('design-work').hidden=true;
 }
 for(const el of document.querySelectorAll('#design-work [data-mw-initial-none]'))el.style.display='none';
 let designRuntime;const loadDesign=()=>designRuntime??=new Promise((res,rej)=>{const js=document.createElement('script');js.src='design-tools-runtime.js?v=one-login-2';js.onload=res;js.onerror=()=>{designRuntime=null;rej(Error('design assets'));};document.head.append(js);});
 const knownDesign={'tool-photo':'t2','tool-interior':'t3','tool-studio':'t4','tool-furniture':'foundation'};
 const pane=(id)=>{for(const e of ['t2','t3','t4','t5'])get(e).hidden=e!==id;get('design-foundation').hidden=id!=='foundation';get('design-external').hidden=!['t2','t3'].includes(id);get('design-message').textContent='';};
 async function showDesign(tile,id,type){if(!access)return;switchView(tile);const run=stepSeq,t=access;get('design-work').hidden=false;pane(null);get('design-message').textContent='جاري فتح الأداة بنفس حساب محور…';
  try{const state=await json('/api/projects');if(run!==stepSeq||t!==access)return;if(!state?.who||state.who.role!==(owner?'owner':'engineer'))throw Object.assign(Error(),{status:403});
   if(id!=='foundation'&&!designBoot){await loadDesign();if(run!==stepSeq||t!==access)return;}pane(id);if(id!=='foundation'&&!designBoot){if(typeof window.startMihwarDesignTools!=='function')throw Error('load');window.startMihwarDesignTools();get('t4eng').onclick=()=>get('t4file').click();designBoot=true;for(const k of ['t2','t3','t4','t5'])get(k+'back').onclick=()=>k==='t5'?showDesign('tool-furniture','foundation'):switchView(null);}
   if(id==='t5'){get('t5pub').textContent=owner?'افتح نسخة في محرر STEP':'نزّل STEP للمحرر';const sel=get('t5type');sel.disabled=false;sel.value=type;sel.dispatchEvent(new Event('change'));sel.disabled=type==='tv';window.__t5show?.();}
  }catch(e){if(run!==stepSeq||t!==access)return;pane(null);if(e.status===401||e.status===403)error(e,'');else get('design-message').textContent='الأداة ما اتفتحتش. حاول تاني من مساحة محور.';}
 }
 get('t5pub').onclick=async()=>{if(!access||!designBoot)return;if(!owner){get('t5step').click();return;}const t=access,sku=get('t5type').value,ref=window.mihwarCurrentCabinetStep?.();if(!ref?.blob)return;const btn=get('t5pub');btn.disabled=true;
  try{const {stepWorkspace,who}=await json('/api/projects');if(t!==access||get('t5').hidden)return;if(who?.role!=='owner'||stepWorkspace!==true||!stepFlow?.openLocalStep){get('t5step').click();return;}const buffer=await ref.blob.arrayBuffer();if(t!==access||get('t5').hidden)return;switchView('step-tab');const run=stepSeq;try{await stepFlow.openLocalStep({name:ref.name,buffer,title:sku==='tv'?'وحدة تلفزيون (من قسم الأساس)':'خزانة (من قسم الأساس)'});}catch(e){if(t===access&&run===stepSeq)error(e,'تعذّر فتح نموذج الخزانة. تقدر تنزّل STEP وتفتحه يدويًا.');}
  }catch(e){if(t===access)error(e,'تعذّر التحقق من صلاحية محرر STEP.');}finally{btn.disabled=false;}};
 get('design-wardrobe').onclick=()=>showDesign('tool-furniture','t5','wardrobe');get('design-tv').onclick=()=>showDesign('tool-furniture','t5','tv');
 for(const tile of tiles.filter(b=>b.dataset.otherTool))tile.onclick=()=>{
   if(!access)return;
   const standalone={'tool-kitchen':'../kitchen/assembly.html?layout=review','tool-survey':'../room-plan.html?survey=1'};
   if(Object.hasOwn(standalone,tile.id)){window.open(new URL(standalone[tile.id],location.href).href,'_blank','noopener,noreferrer');return;}
   if(Object.hasOwn(knownDesign,tile.id)){showDesign(tile.id,knownDesign[tile.id]);return;}
 };
 get('renders-tab').onclick=async()=>{
   if(!access)return;switchView('renders-tab');const my=stepSeq,token=access;get('projects').replaceChildren();get('versions').replaceChildren();get('upload').hidden=true;get('more-projects').hidden=true;
   try{
    const state=await json(owner?'/api/owner/projects':'/api/projects');if(my!==stepSeq||token!==access)return;
    projectPage=state.next??null;addProjects(state.items??state.projects);
    get('more-projects').hidden=!projectPage;get('upload').hidden=owner||!selected();msg(selected()?'':'لا توجد مشروعات متاحة.');await revisions();
   }catch(e){if(my===stepSeq&&token===access)error(e,'تعذّر تحميل مشروعات الرندرات.');}
 };
 get('step-tab').onclick=async()=>{
   if(!access)return;switchView('step-tab');const my=stepSeq,token=access;get('step-status').textContent='جاري فتح المشروعات…';
   try{
    const state=await json('/api/projects');if(my!==stepSeq||token!==access)return;
    stepEnabled=state.stepOverview===true;stepFull=stepEnabled&&state.stepWorkspace===true;
    if(!stepEnabled){get('step-status').textContent=owner?'الأداة مش مفعّلة للحساب ده في المعاينة.':'الأيقونة ظاهرة، لكن التعديل والنشر بـ STEP مش مفعّلين لحسابك في المعاينة.';return;}
    if(stepFull&&stepFlow){await stepFlow.show();return;}
    const x=await json('/api/owner/step/overview');if(my!==stepSeq||token!==access)return;
    get('step-status').textContent=x.mode==='fixture'?'معاينة محلية ببيانات تجريبية. مش متصلة بالموقع القديم.':x.projects.length?'':'مفيش مشروعات متاحة.';
    const statuses={open:'مفتوح',locked:'مقفول',unknown:'الحالة مش متاحة'};
    for(const p of x.projects){const row=document.createElement('li');row.textContent=p.label+' · '+(statuses[p.state]||statuses.unknown);get('step-list').append(row);}
   }catch(e){if(my===stepSeq&&token===access)error(e,'مشروعات STEP مش متاحة دلوقتي.');}
 };
 get('render-preview').onerror=()=>{if(!shown)return;clearPreview();msg('تعذّر عرض الصورة.');};
 get('login').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;msg('جاري تسجيل الدخول…');
  const data=JSON.stringify({email:f.elements.email.value,password:f.elements.password.value});f.elements.password.value='';
  try{
   const ok=await (await request('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:data})).json();
   if(ownerEntry&&ok.who?.role!=='owner'){
     if(typeof ok.token==='string'&&ok.token)try{await request('/api/logout',{method:'POST',headers:{Authorization:'Bearer '+ok.token}});}catch{}
     reset();msg('الحساب ده مش حساب المالك. استخدم دخول المهندسين.');return;
   }
   access=ok.token;
   owner=ok.who.role==='owner';get('person').textContent=ok.who.name+' · '+(owner?'مالك':'مهندس');
   get('heading').textContent=ownerEntry?'مساحة المالك':'مساحة العمل';get('workspace-title').textContent='حسابك';
   get('scope').textContent=owner?'الرندرات الخاصة للعرض والتنزيل. التعديل والنشر في تبويب STEP منفصل.':'بتشوف ملفاتك ورندراتك بس. المالك يقدر يراجعها.';
   get('more-projects').hidden=true;get('upload').hidden=true;switchView(null);
   get('unified-tabs').hidden=false;get('signin').hidden=true;get('work').hidden=false;document.body.classList.remove('gated');msg('');
  }catch(e){reset();error(e,'تعذّر فتح مساحة العمل.');}finally{b.disabled=false;}
 };
 get('more-projects').onclick=async e=>{const b=e.currentTarget,token=access;b.disabled=true;try{const next=await json('/api/owner/projects'+param(projectPage));if(token!==access)return;addProjects(next.items);projectPage=next.next;b.hidden=!projectPage;}catch(err){if(token===access)error(err,'تعذّر تحميل باقي المشروعات.');}finally{b.disabled=false;}};
 get('more-versions').onclick=async e=>{const b=e.currentTarget,seq=epoch;b.disabled=true;try{await revisions(true);}catch(err){if(seq===epoch)error(err,'تعذّر تحميل باقي الملفات.');}finally{b.disabled=false;}};
 get('projects').onchange=()=>revisions().catch(e=>error(e,'تعذّر فتح المسودة.'));
 get('logout').onclick=async()=>{try{await request('/api/logout',{method:'POST'});}catch{}finally{reset();msg('تم تسجيل الخروج.');}};
 get('upload').onsubmit=async e=>{
  e.preventDefault();const f=get('file').files[0],b=e.currentTarget.querySelector('button'),project=selected(),token=access;
  if(!f||!project||owner)return;b.disabled=true;msg('جاري حفظ النسخة الخاصة…');
  try{await request('/api/projects/'+id(project)+'/upload?kind='+id(get('kind').value),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:f});if(token!==access)return;get('file').value='';msg('اتحفظت نسخة خاصة.');if(project===selected())await revisions();}
  catch(err){if(token===access)error(err,err.status===415?'استخدم PNG عادي (RGB أو RGBA، ‏8 بت)، بحد أقصى 12 ميجابايت.':err.status===413?'حجم الملف أكبر من المسموح.':'الحفظ ما تمّش.');}finally{b.disabled=false;}
 };
})();
