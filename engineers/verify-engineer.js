'use strict';
(()=>{
 if(window.top!==window.self){document.body.replaceChildren();return;}
 const say=s=>document.getElementById('verify-status').textContent=s, form=document.getElementById('verify-request'), confirm=document.getElementById('verify-confirm'), button=document.getElementById('verify-confirm-button');
 const email=document.getElementById('verify-email'),pass=document.getElementById('verify-password'),submit=document.getElementById('verify-submit');
 const wanted=new URLSearchParams(location.search);let token=null;
 if(location.search){history.replaceState(null,'',location.pathname);const userId=wanted.get('userId'),secret=wanted.get('secret');if(/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(userId||'')&&/^[A-Za-z0-9_-]{20,512}$/.test(secret||''))token={userId,secret};else say('رابط التأكيد ناقص. اطلب رابط جديد.');}
 async function send(path,data){const r=await fetch('https://mihwar-engineers-staging.onrender.com/api/verify-engineer/'+path,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20_000)});return r.status;}
 if(token){form.hidden=true;confirm.hidden=false;say('اضغط لتأكيد البريد. بعد التأكيد ارجع لصفحة الدخول.');}
 form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;const b=submit;b.disabled=true;say('جاري طلب رابط التأكيد…');const data={email:email.value,password:pass.value};pass.value='';try{const status=await send('start',data);say(status===200?'راجع بريد الحساب والرسائل غير الهامة. لو البريد متأكد بالفعل، تقدر تسجّل الدخول.':status===429?'استنى شوية قبل المحاولة مرة تانية.':'تعذّر إرسال التأكيد. اتأكد من إيميل حساب المهندس وكلمة المرور.');}catch{say('خدمة التأكيد مش متاحة دلوقتي. جرّب تاني.');}finally{b.disabled=false;}};
 button.onclick=async()=>{if(!token)return;button.disabled=true;say('جاري تأكيد البريد…');try{const status=await send('complete',token);if(status===200){token=null;confirm.hidden=true;say('البريد اتأكد. ارجع لدخول المهندسين وسجّل الدخول.');}else if(status===429)say('استنى شوية قبل المحاولة مرة تانية.');else{token=null;confirm.hidden=true;form.hidden=false;say('الرابط مش صالح أو انتهى. اطلب رابط جديد.');}}catch{say('ما قدرناش نأكد البريد دلوقتي. جرّب تاني.');}finally{button.disabled=false;}};
 for(const el of [email,pass,submit,button])el.disabled=false;
 document.getElementById('verify-readiness').hidden=true;
})();
