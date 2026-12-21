'use strict';
(()=>{
 const note=document.getElementById('share-status'),retry=document.getElementById('share-retry'),image=document.getElementById('share-image');
 let url=null,active=null,run=0;
 const clean=()=>{if(url)URL.revokeObjectURL(url);url=null;image.hidden=true;image.removeAttribute('src');};
 const unavailable=()=>{clean();note.textContent='الرابط الخاص غير متاح. ممكن تكون مدته انتهت أو تمت إلغاء مشاركته.';retry.hidden=true;};
 async function open(){
  active?.abort();const id=++run;clean();retry.hidden=true;const key=location.hash.slice(1);if(!/^[A-Za-z0-9_-]{43}$/.test(key)){unavailable();return;}
  const thisFetch=new AbortController();active=thisFetch;note.textContent='جاري فتح الصورة الخاصة…';
  try{
   const r=await fetch('https://mihwar-engineers-staging.onrender.com/api/private-render-share/view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:thisFetch.signal});
   if(id!==run)return;if(r.status===404||r.status===403){unavailable();return;}
   if(!r.ok||r.headers.get('Content-Type')!=='image/png')throw Error();
   const blob=await r.blob();if(id!==run)return;url=URL.createObjectURL(blob);image.src=url;await image.decode();if(id!==run)return;image.hidden=false;note.textContent='الصورة دي فقط متاحة بالرابط.';
  }catch{if(id===run){clean();note.textContent='تعذّر تحميل الصورة. حاول مرة تانية.';retry.hidden=false;}}
  finally{if(active===thisFetch)active=null;}
 }
 retry.onclick=open;window.addEventListener('hashchange',open);window.addEventListener('pagehide',()=>{run++;active?.abort();clean();});window.addEventListener('pageshow',e=>{if(e.persisted)void open();});void open();
})();
