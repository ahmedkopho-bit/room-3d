'use strict';
window.MihwarStepShareViewer=(()=>{
 const api='https://mihwar-engineers-staging.onrender.com';const pattern=/^[A-Za-z0-9_-]{43}$/;
 let loader;
 const asset=()=>new URL('../model-viewer.min.js',location.href).href;
 function load(){
  if(customElements.get('model-viewer'))return Promise.resolve();
  if(!loader)loader=new Promise((resolve,reject)=>{const script=document.createElement('script');script.type='module';script.src=asset();script.onload=()=>{if(customElements.get('model-viewer'))resolve();else reject(Error('viewer missing'));};script.onerror=()=>reject(Error('viewer missing'));document.head.append(script);}).catch(e=>{loader=null;throw e;});
  return loader;
 }
 function directPreview(host,blob,alt,ready=()=>{}){
  const url=URL.createObjectURL(blob);let closed=false;const view=document.createElement('model-viewer');view.className='step-share-model';view.alt=alt;view.setAttribute('camera-controls','');view.setAttribute('touch-action','pan-y');view.setAttribute('interaction-prompt','none');view.setAttribute('shadow-intensity','.55');view.setAttribute('loading','eager');view.setAttribute('environment-image','neutral');
  const status=document.createElement('p');status.setAttribute('role','status');status.textContent='جاري تحميل العرض الثلاثي…';host.replaceChildren(status,view);
  view.addEventListener('load',()=>{if(!closed){status.textContent='العرض جاهز. اسحب للتدوير وقرّب للتفاصيل.';ready(true);}});
  view.addEventListener('error',()=>{if(!closed){status.textContent='الموديل مش قادر يفتح على الجهاز ده.';ready(false);}});
  load().then(()=>{if(!closed)view.src=url;}).catch(()=>{if(!closed){status.textContent='تعذّر تحميل عارض 3D.';ready(false);}});
  return ()=>{closed=true;URL.revokeObjectURL(url);view.remove();status.remove();};
 }
 function preview(host,blob,alt,onReady=()=>{}){
  if(document.getElementById('step-share-public'))return directPreview(host,blob,alt,onReady);
  const f=document.createElement('iframe'),note=document.createElement('p');note.setAttribute('role','status');note.textContent='جاري تحميل العرض الثلاثي…';
  f.title='معاينة نموذج STEP';f.className='step-share-model step-share-iframe';f.src=new URL('step-model-shell.html',location.href).href;f.sandbox='allow-scripts allow-same-origin';
  const received=(event)=>{
   if(event.origin!==location.origin||event.source!==f.contentWindow)return;
   if(event.data?.kind==='mihwar-share-shell-ready')f.contentWindow.postMessage({kind:'mihwar-share-shell-model',blob,alt},location.origin);
   if(event.data?.kind==='mihwar-share-shell-status'){
    const ok=event.data.ok===true;note.textContent=ok?'العرض جاهز. اسحب للتدوير وقرّب للتفاصيل.':'تعذّر عرض الموديل على هذا الجهاز.';onReady(ok);
   }
  };
  addEventListener('message',received);host.replaceChildren(note,f);
  return ()=>{removeEventListener('message',received);f.remove();note.remove();};
 }
 // The original client tools run in a dedicated document. Removing it also stops
 // its rendering, camera/recording and any browser AR session when the grant ends.
 function clientView(host,blob,meta){
  const f=document.createElement('iframe');f.className='step-client-frame';f.title=meta.title;
  f.style.cssText='display:block;width:100%;height:min(92dvh,1000px);min-height:470px;border:0';
  f.src=new URL('step-client-frame.html?v=2',location.href).href;
  f.sandbox='allow-scripts allow-same-origin allow-downloads allow-modals';f.allow='xr-spatial-tracking';
  const receive=e=>{if(e.origin!==location.origin||e.source!==f.contentWindow||e.data?.kind!=='mihwar-client-ready')return;
    f.contentWindow.postMessage({kind:'mihwar-client-model',blob,title:meta.title},location.origin);
  };
  addEventListener('message',receive);host.replaceChildren(f);
  return ()=>{removeEventListener('message',receive);f.remove();};
 }
 const requestBody=key=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key}),cache:'no-store',credentials:'omit',redirect:'error'});
 function mount({host,key,mode,request}){
  let closed=false,draw=null,timer=null,run=0,last=null;
  const state=document.createElement('p');state.setAttribute('role','status');const figure=document.createElement('div');host.replaceChildren(state,figure);
  function clear(){draw?.();draw=null;figure.replaceChildren();}
  function stop(){closed=true;run++;clearTimeout(timer);clear();document.removeEventListener('visibilitychange',visibility);}
  function message(s){state.textContent=s;}
  async function status(){const answer=await request('/api/step-share/'+mode+'/status',requestBody(key));return answer.json();}
  async function check(loading){
   clearTimeout(timer);
   if(!pattern.test(key||'')){message('رابط العرض ناقص أو غير صالح.');return;}
   const my=++run;
   try{
    if(loading)message('جاري التأكد من صلاحية الرابط…');
    const meta=await status();if(closed||my!==run)return;
    if(typeof meta?.title!=='string'||!Number.isSafeInteger(meta.expires)||meta.expires<=Date.now()||meta.audience!==mode)throw Error('invalid response');
    if(!draw||last!==meta.rev){const response=await request('/api/step-share/'+mode+'/model',requestBody(key));const blob=await response.blob();if(closed||my!==run)return;
     if(blob.size<20||blob.size>12*1024*1024)throw Error('invalid model');clear();draw=clientView(figure,blob,meta);last=meta.rev;
    }
    if(mode==='public')document.title=meta.title;message('');
    // The API checks each new request. A copy already received cannot be recalled.
    timer=setTimeout(()=>{clear();void check(false);},Math.max(0,meta.expires-Date.now()));
   }catch(err){if(closed||my!==run)return;clear();message(err?.status===404||err?.status===403?'الرابط منتهي أو اتلغى، أو مش مسموح للحساب ده.':'العرض مش متاح حاليًا. حدّث الصفحة عشان تحاول من جديد.');}
  }
  const visibility=()=>{if(!closed&&!document.hidden)void check(false);};document.addEventListener('visibilitychange',visibility);
  void check(true);return stop;
 }
 document.addEventListener('DOMContentLoaded',()=>{const shell=document.getElementById('step-model-shell');if(shell&&parent!==self){let drop=null;addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||e.data?.kind!=='mihwar-share-shell-model'||!(e.data.blob instanceof Blob)||e.data.blob.size>12*1024*1024||typeof e.data.alt!=='string')return;drop?.();drop=directPreview(shell,e.data.blob,e.data.alt.slice(0,120),ok=>parent.postMessage({kind:'mihwar-share-shell-status',ok},location.origin));});parent.postMessage({kind:'mihwar-share-shell-ready'},location.origin);return;}const host=document.getElementById('step-share-public');if(!host)return;const key=new URLSearchParams(location.hash.slice(1)).get('key');
  mount({host,key,mode:'public',request:async(path,opt)=>{const r=await fetch(api+path,opt);if(!r.ok)throw Object.assign(Error('unavailable'),{status:r.status});return r;}});
 });
 return {preview,mount};
})();
