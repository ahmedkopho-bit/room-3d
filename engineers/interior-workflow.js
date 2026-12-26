/* Interior visual concepts. Local preview and download are separate from the optional external generation request. */
(()=>{'use strict';
 const LIMIT=12*1024*1024,pixLimit=40_000_000;
 const fmt=x=>x.toLocaleString('en-US');
 function connect({base,headers,styles,rooms}){
  const $=id=>document.getElementById(id),root=$('t3');if(!root)return;
  let state='pick',source=null,result=null,localUrl='',pickSequence=0,job=null;
  const card=root.querySelector('.mi-card'),status=$('t3st'),notes=[...root.querySelectorAll('[data-mi-stage]')],steps=[...root.querySelectorAll('[data-mi-step]')];
  const anchor=$('mi-preview-anchor'),comparison=$('t3comparison'),styleSelect=$('t3style'),roomSelect=$('t3room'),tiles=$('mi-style-tiles');
  const colors={modern:['#e2e2d8','#738d80','#b3a084','#405a50'],classic:['#e5dac7','#bc8d62','#946449','#543e38'],arabic:['#eadcc4','#a27862','#54796d','#84564c'],luxury:['#ded9cc','#b09b74','#7b8179','#524d43'],scandi:['#ebebe0','#b2c0a9','#c9ad83','#697e72'],industrial:['#d8dad2','#597166','#a28570','#374a49']};
  function illustration(style,room){const [wall,body,wood,dark]=colors[style],svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 200 100');svg.setAttribute('aria-hidden','true');
   const make=(tag,attrs)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);};const polygon=(points,fill)=>make('polygon',{points,fill});const rect=(x,y,w,h,fill,rx=1)=>make('rect',{x,y,width:w,height:h,fill,rx});const lines=(x1,y1,x2,y2)=>make('line',{x1,y1,x2,y2,stroke:dark,'stroke-width':.9});
   rect(0,0,200,100,'#f3f4eb');polygon('8,67 112,96 192,62 89,39',wood+'88');polygon('8,18 89,1 89,39 8,67',wall);polygon('89,1 192,18 192,62 89,39',wall+'88');rect(18,23,30,17,'#cde1da',0);lines(33,23,33,40);lines(18,31,48,31);
   if(room==='kitchen'||room==='dressing'){for(let n=0;n<4;n++){const x=51+n*26,y=47+n*4;rect(x,y,25,24,n%2?wood:body);rect(x,y,25,3,dark);lines(x+17,y+9,x+22,y+9);if(room==='dressing'||n<3){rect(x+11,y-28,21,20,room==='dressing'?body:wall);lines(x+26,y-16,x+27,y-13);}}if(room==='kitchen')rect(88,53,16,4,'#c9ded6');}
   else if(room==='bedroom'){rect(52,34,92,25,dark,6);polygon('54,51 145,51 163,77 65,84',body);polygon('68,68 147,64 163,77 65,84',wood);rect(65,46,35,14,wall,4);rect(104,46,33,14,wall,4);rect(35,56,16,15,wood);rect(148,49,14,12,wood);}
   else if(room==='office'){polygon('45,53 138,51 154,58 63,61',wood);lines(63,61,63,80);lines(151,58,151,78);rect(76,37,34,16,dark,2);rect(81,39,25,11,'#cbdcd6');rect(97,64,26,13,body,4);rect(131,25,25,25,wall);}
   else{rect(43,39,103,24,body,6);rect(39,51,111,20,dark,4);rect(45,50,101,13,body,4);if(room==='majlis')rect(140,42,25,30,body,4);rect(61,45,16,11,wood,3);rect(117,46,14,9,wall,3);make('ellipse',{cx:100,cy:75,rx:25,ry:7,fill:wood});}
   return svg;
  }
  function updateTiles(){if(!tiles)return;for(const b of tiles.children)b.setAttribute('aria-pressed',String(b.value===styleSelect.value));}
  function drawTiles(){if(!tiles)return;tiles.replaceChildren(...[...styleSelect.options].map(op=>{const b=document.createElement('button'),label=document.createElement('span');b.type='button';b.value=op.value;label.textContent=op.textContent;b.append(illustration(op.value,roomSelect.value),label);b.onclick=()=>{styleSelect.value=b.value;styleSelect.dispatchEvent(new Event('change',{bubbles:true}));};return b;}));updateTiles();}
  styleSelect.addEventListener('change',updateTiles);roomSelect.addEventListener('change',drawTiles);drawTiles();
  function message(text,alert=false){status.textContent=text;status.dataset.alert=String(alert);}
  function stage(next,text='',alert=false,focus=true){
   state=next;root.dataset.stage=next;card.setAttribute('aria-busy',String(next==='validating'));const group=next==='pick'||next==='validating'?1:next==='options'?2:3;
   notes.forEach(el=>el.hidden=el.dataset.miStage!==next);
   steps.forEach(el=>{const n=Number(el.dataset.miStep);el.dataset.done=String(n<group);if(n===group)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
   $('t3source-figure').hidden=!(source&&(next==='options'||next==='review'));$('t3result-figure').hidden=next!=='review';
   if(anchor){if(next==='options')anchor.append(comparison);else status.after(comparison);}comparison.hidden=$('t3source-figure').hidden;$('t3comparison').classList.toggle('mi-compare',next==='review');
   if(next==='options'){$('t3ack').checked=false;$('t3yes').disabled=true;}$('t3cancel').disabled=!!job?.cancel;message(text,alert);
   if(focus&&!root.hidden){const h=notes.find(el=>!el.hidden)?.querySelector('h2');h?.focus({preventScroll:true});}
  }
  function clear(){if(localUrl)URL.revokeObjectURL(localUrl);localUrl='';source=null;result=null;$('t3orig').removeAttribute('src');$('t3out').removeAttribute('src');}
  function decode(url,remote=false){return new Promise((resolve,reject)=>{const im=new Image,t=setTimeout(()=>{im.onload=im.onerror=null;im.src='';reject(Error('الصورة ما اتحمّلتش في الوقت المتاح.'));},18000);if(remote)im.crossOrigin='anonymous';im.onload=()=>{clearTimeout(t);resolve(im);};im.onerror=()=>{clearTimeout(t);reject(Error('الملف مش صورة مقروءة.'));};im.src=url;});}
  async function choose(f){
   const seq=++pickSequence,previous=source?'options':'pick';if(!f)return;
   if(!/^image\//.test(f.type)||!f.size)return stage(previous,'اختَر صورة JPG أو PNG أو WebP صالحة.',true);
   if(f.size>LIMIT)return stage(previous,'حجم الصورة أكبر من 12 ميجابايت. صغّرها واختَرها من جديد.',true);
   stage('validating','بنفحص الصورة على جهازك…');const url=URL.createObjectURL(f);
   try{const im=await decode(url);if(seq!==pickSequence){URL.revokeObjectURL(url);return;}
    const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h||w*h>pixLimit||Math.max(w/h,h/w)>5)throw Error('الصورة كبيرة جدًا أو بانوراما طويلة. اختَر صورة عادية للغرفة.');
    const c=document.createElement('canvas'),d=Math.min(1,Math.sqrt(147456/(w*h))),snap=x=>Math.max(64,Math.round(x/64)*64);c.width=snap(w*d);c.height=snap(h*d);
    const g=c.getContext('2d'),scale=Math.min(c.width/w,c.height/h);g.fillStyle='#e7e7e3';g.fillRect(0,0,c.width,c.height);g.drawImage(im,(c.width-w*scale)/2,(c.height-h*scale)/2,w*scale,h*scale);
    clear();localUrl=url;source={data:c.toDataURL('image/webp',.9).split(',')[1],w:c.width,h:c.height};
    $('t3orig').src=url;$('t3source-size').textContent=`${fmt(w)} × ${fmt(h)} px`;
    stage('options','الصورة على جهازك فقط. ما اترفعتش لأي خدمة.');
   }catch(e){URL.revokeObjectURL(url);if(seq===pickSequence)stage(previous,e.message,true);}
  }
  $('t3file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f&&!job)choose(f);};
  $('t3pick').onclick=()=>{if(!job)$('t3file').click();};$('t3change').onclick=()=>$('t3file').click();
  $('t3again').onclick=()=>{if(!job){++pickSequence;clear();stage('pick','اختَر صورة جديدة. مفيش ملف اترفَع من الخطوة دي.');}};
  function api(path,options={}){const ac=new AbortController,t=setTimeout(()=>ac.abort(),25000);return fetch(base+path,{headers,...options,signal:ac.signal}).finally(()=>clearTimeout(t));}
  function report(c,text,alert=false){if(job===c)message(text,alert);}
  function finish(c,next,text,alert=false){if(job!==c)return;clearInterval(c.clock);job=null;stage(next,text,alert);}
  function stop(c){if(!c.id)return null;return c.deletion??=api('/generate/status/'+encodeURIComponent(c.id),{method:'DELETE'}).then(r=>r.ok,()=>false);}
  async function stopped(c){const ok=await stop(c);finish(c,'options',ok?'الخدمة أكدت إيقاف الطلب. الصورة الأصلية لسه هنا.':c.id?'وقّفنا عرض الطلب. الخدمة ما أكدّتش الإلغاء.':'وقّفنا المتابعة. ما قدرناش نؤكد هل الخدمة بدأت الطلب.',!ok);}
  const pause=(c,ms)=>new Promise(resolve=>{const t=setTimeout(()=>{c.interrupt=null;resolve();},ms);c.interrupt=()=>{clearTimeout(t);c.interrupt=null;resolve();};});
  $('t3cancel').onclick=()=>{const c=job;if(!c||c.cancel)return;c.cancel=true;$('t3cancel').disabled=true;report(c,'جاري طلب الإلغاء…');c.interrupt?.();if(c.id)stop(c);};
  function imageLink(img){
   if(typeof img!=='string'||!img)return null;
   if(/^[A-Za-z0-9+/]+={0,2}$/.test(img)&&img.length<=32*1024*1024)return {url:'data:image/webp;base64,'+img,remote:false};
   // r2:false requests bytes in the status response, not an arbitrary external image.
   return null;
  }
  $('t3ack').onchange=()=>{$('t3yes').disabled=!$('t3ack').checked;};
  $('t3yes').onclick=async()=>{
   if(state!=='options'||!source||job||!$('t3ack').checked)return;const photo=source,c={id:null,cancel:false,deletion:null,interrupt:null};job=c;stage('working','جاري إرسال الصورة بعد موافقتك…');const start=Date.now();const clock=()=>{const sec=Math.floor((Date.now()-start)/1000);$('t3elapsed').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');};clock();c.clock=setInterval(clock,1000);
   const room=rooms[$('t3room').value]||rooms.living,style=styles[$('t3style').value]||styles.modern;
   const payload={prompt:room+' interior, '+style+' style, furnished and decorated, photorealistic, professional interior design photo, soft natural light, high detail ### blurry, deformed, distorted walls, text, watermark, people, low quality',params:{sampler_name:'k_euler_a',cfg_scale:7,denoising_strength:+$('t3strength').value||.75,control_type:'hough',width:photo.w,height:photo.h,steps:20,n:1,post_processing:[]},nsfw:false,censor_nsfw:true,r2:false,shared:false,source_image:photo.data,source_processing:'img2img'};
   try{
    const send=await api('/generate/async',{method:'POST',body:JSON.stringify(payload)});
    if(!send.ok){if(c.cancel)return stopped(c);return finish(c,'options',send.status===429?'الخدمة مشغولة الآن. اختَر المحاولة لاحقًا؛ الصورة الأصلية موجودة.':'الخدمة ما قبلتش الطلب. نقدر نرجع للإعدادات ونجرب مرة تانية.',true);}
    const {id}=await send.json();if(typeof id!=='string'||!/^[A-Za-z0-9-]{1,90}$/.test(id))throw Error('طلب الخدمة غير صالح.');c.id=id;
    if(c.cancel)return stopped(c);const deadline=Date.now()+45*60_000;let misses=0;
    while(!c.cancel){
     if(Date.now()>deadline){await stop(c);return finish(c,'options','الطلب ما خلصش في المهلة. طلبنا إلغاءه وتقدر تجرب لاحقًا.',true);}
     let data=null;try{const r=await api('/generate/check/'+encodeURIComponent(c.id));if(r.ok)data=await r.json();}catch{}
     if(c.cancel)return stopped(c);
     if(!data){if(++misses>20){await stop(c);return finish(c,'options','الاتصال بالخدمة انقطع. طلبنا إيقاف المحاولة وتقدر تجرب لاحقًا.',true);}report(c,'جاري إعادة الاتصال بالخدمة…');}
     else{misses=0;if(data.faulted)return finish(c,'options','الخدمة ما قدرتش تولّد تصور من الصورة دي. تقدر تغيّر الإعدادات وتحاول من جديد.',true);if(data.done)break;
      const place=Number.isInteger(data.queue_position)&&data.queue_position>0?' · ترتيب الطلب '+fmt(data.queue_position):'',estimate=Number.isFinite(data.wait_time)&&data.wait_time>0&&data.wait_time<=2700?' · تقدير الخدمة '+fmt(Math.ceil(data.wait_time/60))+' د (ممكن يتغيّر)':'';report(c,data.processing?'التصور بيتكوّن الآن عند الخدمة…':'الطلب في قائمة الانتظار عند الخدمة'+place+estimate+'.');}
     await pause(c,8000);
    }
    if(c.cancel)return stopped(c);
    const r=await api('/generate/status/'+encodeURIComponent(c.id));if(!r.ok)throw Error('تعذّر تنزيل نتيجة الطلب.');
    const g=(await r.json()).generations?.[0],link=imageLink(g?.img);if(c.cancel)return stopped(c);
    if(!link||g.censored)return finish(c,'options','الخدمة ما رجّعتش نتيجة متاحة للمراجعة. تقدر تغيّر الصورة أو الإعدادات.',true);
    const im=await decode(link.url,link.remote);if(c.cancel)return stopped(c);
    result=im;$('t3out').src=im.src;finish(c,'review','راجع التصور جنب الأصل. لو مناسب، نزّل نسخة محلية معلّمة كتَصوّر بصري.');
   }catch{if(c.cancel)return stopped(c);if(c.id)await stop(c);finish(c,'options','تعذّر إكمال الطلب عند الخدمة. الصورة الأصلية لسه هنا وتقدر تجرب تاني.',true);}
  };
  $('t3dl').onclick=()=>{
   if(!result||state!=='review')return;const b=$('t3dl');b.disabled=true;
   const factor=Math.min(1,1920/Math.max(result.naturalWidth,result.naturalHeight)),w=Math.max(320,Math.round(result.naturalWidth*factor)),h=Math.round(w*result.naturalHeight/result.naturalWidth),footer=Math.round(Math.max(66,.074*w)),can=document.createElement('canvas');can.width=w;can.height=h+footer;
   try{const g=can.getContext('2d');g.drawImage(result,0,0,w,h);g.fillStyle='#f2eee5';g.fillRect(0,h,w,footer);g.textAlign='right';g.direction='rtl';g.fillStyle='#294d3f';g.font=`bold ${Math.round(Math.max(15,w*.021))}px sans-serif`;g.fillText('محور  |  تصور مولّد بالذكاء الاصطناعي',w-14,h+footer*.43,w-28);g.font=`${Math.round(Math.max(13,w*.017))}px sans-serif`;g.fillStyle='#5a5245';g.fillText('للمراجعة البصرية فقط. ليس مخططًا هندسيًا أو للتنفيذ.',w-14,h+footer*.77,w-28);
    can.toBlob(file=>{b.disabled=false;if(!file){message('ما قدرناش نحفظ النسخة. جرّب مرة تانية.',true);return;}const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download='mihwar-interior-visual-concept-AI.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);message('بدأ تنزيل النسخة على جهازك. ما اتنشرتش وما اتبعتتش لأي حد.');},'image/png');
   }catch{b.disabled=false;message('ما قدرناش نجهّز النسخة المعلّمة للتنزيل.',true);}
  };
  stage('pick','اختيار الصورة يبدأ على جهازك، من غير رفع.',false,false);
 }
 window.MihwarInterior=Object.freeze({connect});
})();
