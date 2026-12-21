'use strict';
window.MihwarPricingLaunch=function openPricing({request,report}){
 const origin='https://workshop-pricing-api-p5hb.onrender.com';
 const popup=window.open(origin+'/mihwar-connect.html','_blank');
 if(!popup){report('اسمح بفتح نافذة جديدة عشان المُسعِّر يفتح بنفس حساب محور.');return;}
 const opaque=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
 let live=true,started=false;
 function stop(){live=false;window.removeEventListener('message',receive);clearTimeout(timer);}
 async function receive(e){
  if(!live||e.origin!==origin||e.source!==popup||e.data?.type!=='mihwar-pricing-challenge'||!opaque(e.data.challenge)||started)return;
  started=true;
  try{
   const result=await request('/api/pricing/handoff',{method:'POST',body:{challenge:e.data.challenge}});
   if(!live||!opaque(result?.code))throw Error('Handoff not verified');
   popup.postMessage({type:'mihwar-pricing-code',code:result.code},origin);stop();
  }catch(error){
   if(live)popup.postMessage({type:'mihwar-pricing-cancel'},origin);
   report(error?.status===403?'المُسعِّر مش متاح للحساب ده.':'ما اتفتحش المُسعِّر بنفس الدخول. حاول تاني.');stop();
  }
 }
 const timer=setTimeout(()=>{stop();report('فتح المُسعِّر أخد وقت أطول من المعتاد. جرّب تاني.');},60000);
 window.addEventListener('message',receive);
};
