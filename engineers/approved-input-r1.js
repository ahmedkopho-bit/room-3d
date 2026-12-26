'use strict';
(()=>{
 const id=x=>document.getElementById(x),file=id('p3file'),crop=id('p3cropbox'),ask=id('p3ask'),ctl=id('p3ctl'),view=id('t2view'),original=id('mwPhotoSource'),img=id('mwPhotoOriginal'),waiting=id('mwPhotoWaiting'),pick=id('p3pick');
 if(!file||!crop||!ask||!ctl||!view||!original||!img||!waiting||!pick)return;
 const caption=id('mwPhotoCaption'),previous=id('mwPhotoPrevious'),status=id('p3st');let url=null,selected=false,hasNew=false,cropPreview=null;
 const sync=()=>{const running=pick.disabled,ready=ctl.style.display!=='none'&&!!view.querySelector('canvas');view.hidden=!ready;waiting.hidden=ready;waiting.textContent=running?'جاري تجهيز المجسّم…':'يظهر المجسّم هنا بعد اختيار الصورة والموافقة على التحويل.';original.hidden=!selected||crop.style.display!=='none';previous.hidden=!hasNew||!ready;const marked=!!cropPreview;const src=marked?cropPreview:url;if(src&&img.getAttribute('src')!==src)img.src=src;caption.textContent=marked?'التحديد قبل الرفع':'الصورة الأصلية قبل القص';pick.textContent=selected?'غيّر الصورة':'اختر صورة…';};
 function clear(){selected=false;cropPreview=null;img.removeAttribute('src');if(url)URL.revokeObjectURL(url);url=null;sync();}
 file.addEventListener('change',()=>{const f=file.files?.[0];if(!f||!f.type.startsWith('image/')||f.size>10*1024*1024)return;clear();url=URL.createObjectURL(f);img.src=url;selected=true;hasNew=true;sync();},true);
 img.addEventListener('error',clear);id('p3cropno').addEventListener('click',clear);id('p3no').addEventListener('click',clear);
 id('p3cropgo').addEventListener('click',()=>{const c=id('p3crop');try{cropPreview=c.toDataURL('image/png');}catch{cropPreview=null;}});id('p3cropall').addEventListener('click',()=>{cropPreview=null;});
 const watch=new MutationObserver(()=>{if(status.textContent.startsWith('تم!'))hasNew=false;sync();});watch.observe(status,{childList:true});for(const e of [crop,ask,ctl])watch.observe(e,{attributes:true,attributeFilter:['style']});watch.observe(pick,{attributes:true,attributeFilter:['disabled']});watch.observe(view,{childList:true});sync();
})();

(()=>{
 const id=x=>document.getElementById(x),root=id('t4'),work=id('t4work'),empty=id('studioEmpty'),subtitle=id('t4sub'),title=id('t4title'),duration=id('t4dur'),motion=id('t4vs'),video=id('t4vid');if(!root||!work||!empty||!subtitle||!title||!duration||!motion||!video)return;
 const modes=[...root.querySelectorAll('[data-studio-mode]')];
 let changedRole=false;
 const update=()=>{const ready=work.style.display!=='none'&&work.getAttribute('style')!==null;empty.hidden=ready;if(!video.disabled||changedRole)video.disabled=!ready;changedRole=!ready;
  const a=title.value.trim(),b=subtitle.value.trim();id('studioTitlePreview').textContent=a;id('studioSubPreview').textContent=b;id('studioCaption').hidden=!(a||b);id('studioTitleTrack').textContent=a||'بدون عنوان';id('studioMotionTrack').textContent=motion.selectedOptions[0]?.textContent||'';
  const n=Number(duration.value)||8,clock=t=>'00:'+String(t).padStart(2,'0');const ticks=Array.from({length:Math.floor(n/2)+1},(_,i)=>{const el=document.createElement('span');el.textContent=clock(i*2);return el;});id('studioTicks').replaceChildren(...ticks);};
 for(const b of modes)b.onclick=()=>{root.dataset.studioOutput=b.dataset.studioMode;for(const x of modes)x.setAttribute('aria-pressed',String(x===b));update();};
 for(const e of [subtitle,title,duration,motion]){e.addEventListener('input',update);e.addEventListener('change',update);}
 new MutationObserver(update).observe(work,{attributes:true,attributeFilter:['style']});update();
})();
