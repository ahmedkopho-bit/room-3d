'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 const ENDPOINT='https://fra.cloud.appwrite.io/v1';
 const PROJECT='6b2190220007a6803241';
 const RETURN_URL='https://ahmedkopho-bit.github.io/room-3d/engineers/verify.html';
 const COOKIE_NAME='a_session_'+PROJECT;
 const get=x=>document.getElementById(x);
 const msg=s=>get('message').textContent=s;
 let jar=null,sessionSecret=null,stage='';
 function capture(r,content){
  const h=r.headers.get('x-fallback-cookies');
  if(h){try{jar=JSON.parse(h);}catch{jar=null;}}
  if(!jar&&content&&typeof content.secret==='string')jar={[COOKIE_NAME]:content.secret};
  if(jar&&typeof jar[COOKIE_NAME]==='string')sessionSecret=jar[COOKIE_NAME];
 }
 const call=async(path,opt={},authed=false)=>{
  const headers={'X-Appwrite-Project':PROJECT,'Content-Type':'application/json',...(opt.headers||{})};
  if(authed&&jar)headers['X-Fallback-Cookies']=JSON.stringify(jar);
  const r=await fetch(ENDPOINT+path,{...opt,cache:'no-store',credentials:'omit',redirect:'error',headers});
  let data=null;try{data=await r.json();}catch{}
  if(!r.ok)throw Object.assign(Error('request failed'),{status:r.status,type:data&&data.type});
  return {r,data};
 };
 async function logout(){if(!jar)return;try{await call('/account/sessions/current',{method:'DELETE'},true);}catch{}jar=null;sessionSecret=null;}
 function done(title,body){get('signin').hidden=true;get('done').hidden=false;get('done-title').textContent=title;get('done-body').textContent=body;msg('');}
 const params=new URLSearchParams(location.search);
 const code={userId:params.get('userId'),secret:params.get('secret')};
 if(code.userId&&code.secret){
  get('signin').hidden=true;msg('جاري تأكيد البريد…');
  call('/account/verifications/email',{method:'PUT',body:JSON.stringify({userId:code.userId,secret:code.secret})})
   .then(()=>done('تم تأكيد بريدك بنجاح','بريدك بقى مؤكد. تقدر دلوقتي تسجّل الدخول لمساحة المهندسين من البوابة.'))
   .catch(()=>{get('signin').hidden=false;get('done').hidden=false;get('done-title').textContent='الرابط غير صالح';get('done-body').textContent='رابط التأكيد غير صالح أو انتهت صلاحيته. سجّل دخولك بالنموذج واطلب رابطًا جديدًا.';msg('');});
  return;
 }
 get('verify-start').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.currentTarget,button=f.querySelector('button');button.disabled=true;msg('جاري المراجعة…');
  let payload=JSON.stringify({email:f.elements.email.value.trim(),password:f.elements.password.value});f.elements.password.value='';
  try{
   stage='signin';const login=await call('/account/sessions/email',{method:'POST',body:payload});payload=null;capture(login.r,login.data);
   if(!sessionSecret)throw Object.assign(Error('no session'),{status:401});
   stage='account';const me=await call('/account',{},true);
   if(me.data&&me.data.emailVerification===true){await logout();done('بريدك مؤكد بالفعل','الحساب ده بريده مؤكد. سجّل الدخول لمساحة المهندسين من البوابة مباشرة.');return;}
   stage='send';await call('/account/verifications/email',{method:'POST',body:JSON.stringify({url:RETURN_URL})},true);
   await logout();
   done('اتبعت رابط التأكيد','افتح رسالة Appwrite على بريدك واضغط رابط التأكيد. بعدها ارجع سجّل الدخول من بوابة المهندسين.');
  }catch(err){
   await logout();
   const tag=' (المرحلة: '+({signin:'الدخول',account:'مراجعة الحساب',send:'إرسال الرابط'}[stage]||'التحقق')+' · الرمز: '+(err.status||'شبكة')+')';
   if(err.status===401)msg('بيانات الدخول غير صحيحة أو الحساب غير موجود.'+tag);
   else if(err.type==='user_email_already_verified')done('بريدك مؤكد بالفعل','الحساب ده بريده مؤكد. سجّل الدخول لمساحة المهندسين من البوابة مباشرة.');
   else if(err.status===429)msg('محاولات كتير. جرّب بعد ساعة.'+tag);
   else msg('تعذّر إرسال رابط التأكيد. تأكد من الاتصال وجرّب تاني.'+tag);
  }finally{payload=null;button.disabled=false;stage='';}
 });
})();
