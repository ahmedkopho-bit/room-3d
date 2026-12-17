'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 const apiOrigin='https://mihwar-engineers-staging.onrender.com', get=x=>document.getElementById(x);
 let access=null,owner=false,shown=null,epoch=0,projectPage=null,draftPage=null,revisionCount=0;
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
 function reset(){access=null;owner=false;epoch++;projectPage=null;draftPage=null;clearPreview();get('file').value='';get('login').reset();get('heading').textContent='دخول المهندسين';get('signin').hidden=false;get('work').hidden=true;get('projects').replaceChildren();get('versions').replaceChildren();}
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
 get('render-preview').onerror=()=>{if(!shown)return;clearPreview();msg('تعذّر عرض الصورة.');};
 get('login').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;msg('جاري تسجيل الدخول…');
  const data=JSON.stringify({email:f.elements.email.value,password:f.elements.password.value});f.elements.password.value='';
  try{
   const ok=await (await request('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:data})).json();access=ok.token;
   const state=await json('/api/projects');owner=state.who.role==='owner';
   const all=owner?await json('/api/owner/projects'):null;projectPage=all?.next??null;addProjects(all?.items??state.projects);
   get('person').textContent=state.who.name+' · '+(owner?'مالك':'مهندس');
   get('heading').textContent=owner?'متابعة المالك':'مساحة المهندسين';get('workspace-title').textContent=owner?'كل المشروعات':'مشروعاتي';
   get('scope').textContent=owner?'عرض وتنزيل فقط. بعض النسخ القديمة ممكن ما يكونش ليك إذن تفتحها. التعديل والنشر مش متاحين هنا.':'بتشوف ملفاتك ورندراتك بس. المالك يقدر يراجعها.';
   get('more-projects').hidden=!projectPage;get('upload').hidden=owner||!selected();get('signin').hidden=true;get('work').hidden=false;
   msg(selected()?'':'لا توجد مشروعات متاحة.');await revisions();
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
