'use strict';
(()=>{
 if(window.top!==window.self)return;
 const $=id=>document.getElementById(id),panel=$('recover'),sign=$('signin'),start=$('recover-send'),change=$('recover-change'),notice=$('recover-status'),login=$('login');
 if(!panel||!sign||!start||!change||!login)return;
 const loginEmail=$('login-email'),loginPassword=$('login-password'),emailInput=$('recover-email'),codeInput=$('recover-code'),passwordInput=$('recover-new-password'),confirmInput=$('recover-confirm-password');
 if(!loginEmail||!loginPassword||!emailInput||!codeInput||!passwordInput||!confirmInput)return;
 const endpoint='https://fra.cloud.appwrite.io/v1/account/recovery/otp',project='6b2190220007a6803241';
 let challenge=null,epoch=0,pending=false,requestedAt=0;
 const say=text=>{notice.textContent=text;}, idOK=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,35}$/.test(x),
 codeOf=s=>s.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(/[٠-٩]/.test(c)?0x660:0x6f0)));
 const rpc=async(method,body)=>{
  const r=await fetch(endpoint,{method,mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/json','Content-Type':'application/json','X-Appwrite-Project':project},body:JSON.stringify(body),signal:AbortSignal.timeout(14000)});
  const d=await r.json().catch(()=>null);return {ok:r.ok,code:r.status,type:d?.type,data:method==='POST'&&r.ok?d:null};
 };
 function inputs(on){pending=on;for(const b of panel.querySelectorAll('button[type=submit],#recover-resend'))b.disabled=on;}
 function requestView(){challenge=null;change.reset();change.hidden=true;start.hidden=false;$('recover-resend').hidden=true;emailInput.focus();}
 function close(){epoch++;inputs(false);challenge=null;start.reset();change.reset();panel.hidden=true;sign.hidden=false;loginPassword.value='';loginEmail.focus();}
 $('forgot-toggle').onclick=()=>{epoch++;inputs(false);sign.hidden=true;panel.hidden=false;say('');loginPassword.value='';emailInput.value=loginEmail.value.trim();requestView();};
 $('recover-back').onclick=close;
 $('recover-resend').onclick=()=>{if(Date.now()-requestedAt<45000){say('استنى شوية قبل طلب كود جديد، وراجع البريد غير الهام.');return;}epoch++;say('اكتب نفس الإيميل واطلب كود جديد. استخدم آخر كود يوصلك.');requestView();};
 start.onsubmit=async e=>{e.preventDefault();if(pending)return;const email=emailInput.value.trim();const seq=++epoch;if(!email)return;
  if(Date.now()-requestedAt<45000){say('استنى شوية قبل إرسال طلب تاني.');return;}
  inputs(true);say('جاري طلب كود الاسترجاع…');try{const r=await rpc('POST',{email});if(seq!==epoch)return;
   if(r.ok){const tokenId=r.data?.$id;if(!idOK(tokenId))throw Error('unknown-response');challenge={tokenId,email,until:Date.now()+15*60*1000};}
   else if(r.code===404&&['user_not_found','user_invalid_credentials'].includes(r.type)){challenge={tokenId:null,email,until:Date.now()+15*60*1000};}
   else {say(r.code===429?'طلبات كتير. جرّب تاني بعد شوية.':'خدمة إرسال الكود مش متاحة دلوقتي. جرّب بعد شوية.');return;}
   requestedAt=Date.now();start.hidden=true;change.hidden=false;$('recover-resend').hidden=false;say('لو الإيميل مرتبط بحساب، هيوصلك كود. راجع البريد غير الهام.');codeInput.focus();
  }catch{if(seq===epoch)say('ما قدرناش نطلب الكود دلوقتي. جرّب بعد شوية.');}
  finally{if(seq===epoch)inputs(false);}
 };
 change.onsubmit=async e=>{e.preventDefault();if(pending||!challenge)return;const seq=epoch,code=codeOf(codeInput.value),p=passwordInput.value,conf=confirmInput.value;
  if(!/^\d{6}$/.test(code)){say('اكتب الكود المكوّن من ٦ أرقام.');return;}
  if(p.length<8||p.length>256){say('استخدم كلمة مرور من ٨ أحرف على الأقل.');return;}
  if(p!==conf){say('كلمتا المرور مش متطابقتين.');return;}
  if(challenge.until<Date.now()){say('الكود انتهت صلاحيته. اطلب كود جديد.');return;}
  const bad='الكود غلط، انتهى، أو اتستخدم قبل كده. راجع آخر رسالة أو اطلب كود جديد.';
  if(!challenge.tokenId){say(bad);return;}
  inputs(true);say('جاري تعيين كلمة المرور…');try{const r=await rpc('PUT',{tokenId:challenge.tokenId,secret:code,password:p});if(seq!==epoch)return;
   if(!r.ok){say(r.code===429?'طلبات كتير. جرّب تاني بعد شوية.':r.type==='password_pwned'?'كلمة المرور دي ظهرت في تسريب. اختار كلمة جديدة وفريدة.':String(r.type||'').startsWith('password_')?'كلمة المرور مش مناسبة لسياسة الحساب أو استخدمتها قبل كده. اختار كلمة تانية.':r.code>=500?'ما قدرناش نكمّل بسبب مشكلة في الخدمة. جرّب بعد شوية.':bad);return;}
   const email=challenge.email;close();loginEmail.value=email;$('message').textContent='اتغيرت كلمة المرور. ادخل بكلمة المرور الجديدة.';loginPassword.focus();
  }catch{if(seq===epoch)say('ما قدرناش نأكد التغيير. جرّب تسجيل الدخول بالجديدة، أو اطلب كود جديد.');}
  finally{if(seq===epoch)inputs(false);}
 };
 for(const id of ['forgot-toggle','recover-email','recover-code','recover-new-password','recover-confirm-password','recover-send-submit','recover-change-submit'])$(id).disabled=false;
})();
