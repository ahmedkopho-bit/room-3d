'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 const apiOrigin='https://mihwar-engineers-staging.onrender.com';
 const get=x=>document.getElementById(x);
 let access=null;const msg=s=>get('message').textContent=s;
 const configured=/^https:\/\/mihwar-engineers-[a-z0-9-]+\.onrender\.com$/.test(apiOrigin);
 if(!configured){get('login').querySelector('button').disabled=true;msg('الخدمة غير مهيأة. الصفحة ليست جاهزة للنشر.');return;}
 const request=async(path,opt={})=>{
  const r=await fetch(apiOrigin+path,{...opt,cache:'no-store',credentials:'omit',redirect:'error',headers:{...(opt.headers||{}),...(access?{Authorization:'Bearer '+access}:{})}});
  if(!r.ok)throw Object.assign(Error('unavailable'),{status:r.status});return r;
 };
 const selected=()=>get('projects').value;
 function reset(){access=null;get('heading').textContent='دخول المهندسين';get('signin').hidden=false;get('work').hidden=true;get('projects').replaceChildren();get('versions').replaceChildren();}
 const error=(e,defaultMsg)=>{if(e.status===401||e.status===403){reset();msg('الدخول غير متاح أو الصلاحية اتوقفت.');}else msg(defaultMsg);};
 async function revisions(){
  get('versions').replaceChildren();if(!selected())return;
  const project=selected(),x=await (await request('/api/projects/'+encodeURIComponent(project)+'/revisions')).json();
  for(const [i,item] of x.revisions.entries()){
   const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent='نزّل نسخة '+(x.revisions.length-i);
   b.onclick=async()=>{try{const r=await request('/api/download/'+encodeURIComponent(project)+'/'+encodeURIComponent(item.fileId));const u=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=u;a.download=({step:'draft.step',layout:'draft.json',preview:'draft.glb'})[item.kind]||'draft';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){error(e,'الملف مش متاح للحساب ده.');}};
   li.append(b,document.createTextNode(' · '+(item.byteLength<1000?item.byteLength+' B':(item.byteLength/1e6).toFixed(2)+' MB')));get('versions').append(li);
  }
 }
 get('login').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.currentTarget,button=f.querySelector('button');button.disabled=true;msg('جاري تسجيل الدخول…');
  let data=JSON.stringify({email:f.elements.email.value,password:f.elements.password.value});f.elements.password.value='';
  try{const ok=await (await request('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:data})).json();access=ok.token;data=null;
   const state=await (await request('/api/projects')).json();get('person').textContent=state.who.name+' · '+(state.who.role==='owner'?'مالك':'مهندس');
   get('projects').replaceChildren();for(const p of state.projects){const o=document.createElement('option');o.value=p.projectId;o.textContent=p.title;get('projects').append(o);}
   get('upload').hidden=!state.projects.length;get('signin').hidden=true;get('work').hidden=false;get('heading').textContent='مساحة المهندسين';msg(state.projects.length?'':'لا توجد مشروعات مرتبطة بحسابك.');await revisions();
  }catch(e){error(e,'الدخول ما تمّش. تأكد من اتصال الخدمة.');}finally{data=null;button.disabled=false;}
 });
 get('projects').onchange=()=>revisions().catch(e=>error(e,'تعذّر فتح المسودة.'));
 get('logout').onclick=async()=>{try{await request('/api/logout',{method:'POST'});}catch{}finally{reset();msg('تم تسجيل الخروج.');}};
 get('upload').onsubmit=async e=>{e.preventDefault();const f=get('file').files[0],b=e.currentTarget.querySelector('button');if(!f||!selected())return;b.disabled=true;msg('جاري حفظ النسخة الخاصة…');
 try{await request('/api/projects/'+encodeURIComponent(selected())+'/upload?kind='+encodeURIComponent(get('kind').value),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:f});get('file').value='';msg('تم حفظ نسخة جديدة في المسودة.');await revisions();}
 catch(err){error(err,err.status===413?'حجم الملف غير مناسب للتجربة.':'الحفظ ما تمّش.');}finally{b.disabled=false;}};
})();
