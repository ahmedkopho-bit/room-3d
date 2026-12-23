'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 const api='https://mihwar-engineers-staging.onrender.com';
 const reviewPath='/api/engineering/measured-review';
 const $=id=>document.getElementById(id);
 const control=['email','password','login-button'];
 const action=['surveys','open','refresh'];
 const ident=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
 const tokenOK=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 let session=null,epoch=0,workbench=null,loaded=null,choices=[];
 const text=s=>{$('status').textContent=s;};
 const disabled=(ids,value)=>{for(const id of ids)$(id).disabled=value;};
 function request(path,{token=session,method='GET',body}={}){
  return fetch(api+path,{method,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 }
 async function json(path,opt){
  const res=await request(path,opt);
  if(!res.ok||!res.headers.get('content-type')?.startsWith('application/json'))throw Object.assign(Error('unavailable'),{status:res.status});
  return res.json();
 }
 function reset(){
  epoch++;session=null;choices=[];
  workbench?.clear();$('surveys').replaceChildren();$('pin').textContent='';$('pin').hidden=true;
  $('review').hidden=true;$('login').hidden=false;$('password').value='';disabled(control,false);
 }
 function report(error){
  if(error.status===401||error.status===403){reset();text('المراجعة تحتاج تسجيل الدخول وصلاحيات رفع المقاسات والأثاث وقائمة القطع.');return;}
  text(error.status===409?'نسخة رفع المقاسات اتغيّرت. حدّث القائمة واختار النسخة الحالية.':'تعذّر فتح المراجعة. مشروعاتك المحفوظة ما اتغيّرتش.');
 }
 function applyAsset(source,kind){
  return new Promise((resolve,reject)=>{
   const script=kind==='script';const node=document.createElement(script?'script':'link');
   const url=URL.createObjectURL(new Blob([source],{type:script?'text/javascript':'text/css'}));
   const end=()=>URL.revokeObjectURL(url);
   node.onload=()=>{end();resolve();};node.onerror=()=>{end();node.remove();reject(Error('asset'));};
   if(script){node.async=false;node.src=url;}else{node.rel='stylesheet';node.href=url;}
   document.head.append(node);
  });
 }
 async function load(bundle){
  const valid=source=>typeof source==='string'&&source.length>0&&source.length<=65536;
  if(bundle?.id!=='measured-review-r13'||!Array.isArray(bundle.scripts)||bundle.scripts.length!==4||!bundle.scripts.every(valid)||!valid(bundle.style))throw Error('bundle');
  if(loaded)return loaded;
  loaded=(async()=>{
   await applyAsset(bundle.style,'style');
   for(const source of bundle.scripts)await applyAsset(source,'script');
   if(!window.MihwarSurveyModel||!window.MihwarParametricFurniture||!window.MihwarParametricFurnitureUI)throw Error('missing asset');
   workbench=window.MihwarParametricFurnitureUI.mount({host:$('editor'),
    // The reviewed UI cannot issue network requests, including its save, link and session calls.
    request:async()=>{throw Error('This entry has no editor write or project binding');},authorizeShop:async()=>false,
    back:()=>{workbench.clear();$('pin').textContent='';$('pin').hidden=true;}});
  })();
  return loaded;
 }
 async function list(run){
  const got=await json(reviewPath+'?view=list');if(run!==epoch)return;
  if(!Array.isArray(got?.surveys)||got.surveys.length>50||got.surveys.some(r=>!ident(r?.id)||!ident(r.version)||typeof r.title!=='string'||r.title.length>100))throw Error('invalid list');
  const selected=$('surveys').value;choices=got.surveys;
  $('surveys').replaceChildren(...choices.map(row=>new Option(row.title,row.id)));
  if(choices.some(row=>row.id===selected))$('surveys').value=selected;
  text(!choices.length?'مفيش رفع مقاسات محفوظ للحساب ده.':got.more?'متاح أحدث ٥٠ رفع مقاسات للمراجعة.':'اختار رفع مقاسات محفوظ.');
 }
 $('login').addEventListener('submit',async e=>{
  e.preventDefault();if($('login-button').disabled)return;
  const run=++epoch;const email=$('email').value,password=$('password').value;
  $('password').value='';disabled(control,true);text('جاري التحقق من الحساب والصلاحيات…');
  try{
   const signed=await json('/api/login',{token:null,method:'POST',body:{email,password}});
   if(run!==epoch)return;
   if(!tokenOK(signed?.token)||!['owner','engineer'].includes(signed.who?.role))throw Error('login');
   session=signed.token;
   const bundle=await json(reviewPath+'?view=bundle');if(run!==epoch)return;
   await load(bundle);if(run!==epoch)return;
   await list(run);if(run!==epoch)return;
   $('login').hidden=true;$('review').hidden=false;disabled(action,false);
  }catch(e){if(run!==epoch)return;const token=session;reset();report(e);if(token)void request('/api/logout',{token,method:'POST'}).catch(()=>{});}
 });
 $('open').addEventListener('click',async()=>{
  if(!session||!workbench||$('open').disabled)return;
  const selected=choices.find(r=>r.id===$('surveys').value);if(!selected)return;
  const run=epoch;disabled(action,true);
  try{
   const row=await json(reviewPath+'?'+new URLSearchParams({view:'survey',id:selected.id,version:selected.version}));if(run!==epoch)return;
   if(row.id!==selected.id||row.version!==selected.version||typeof row.title!=='string'||!row.draft?.mihwarEditor)throw Error('version binding');
   // Validate the complete document before the editor replaces its previous working model.
   window.MihwarParametricFurniture.read(window.MihwarParametricFurniture.empty(row.draft));
   if(workbench.open({room:row.draft,title:row.title})===true){
    for(const id of ['pf-save','pf-link']){const b=$(id);if(b){b.disabled=true;b.hidden=true;}}
    $('pin').textContent='النسخة المختارة: '+row.title+' · '+row.version+' · المعاينة مش محفوظة في الحساب.';$('pin').hidden=false;
    text('المعاينة مفتوحة. الحفظ ونشر روابط العملاء مش متاحين هنا.');
   }
  }catch(e){if(run===epoch)report(e);}finally{if(run===epoch)disabled(action,false);}
 });
 $('refresh').addEventListener('click',async()=>{
  if(!session||$('refresh').disabled)return;const run=epoch;disabled(action,true);
  try{await list(run);}catch(e){if(run===epoch)report(e);}finally{if(run===epoch)disabled(action,false);}
 });
 $('logout').addEventListener('click',()=>{
  if(workbench&&!workbench.leave())return;
  const token=session;reset();text('تم الخروج من المراجعة.');
  if(token)void request('/api/logout',{token,method:'POST'}).catch(()=>{});
 });
 addEventListener('pagehide',()=>reset());
 disabled(control,false);text('سجّل الدخول بنفس حساب محور.');
})();
