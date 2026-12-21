'use strict';
(()=>{
 const path='/api/private-renders/projects', size=11*1024*1024, idPattern=/^[A-Za-z0-9_-]{1,100}$/;
 const valid=value=>typeof value==='string'&&idPattern.test(value), parent=project=>path+'/'+encodeURIComponent(project), renderPath=(project,render)=>parent(project)+'/renders/'+encodeURIComponent(render);
 const opts=(method,data)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const dimensions=s=>{const e=document.createElement('bdi');e.dir='ltr';e.textContent=s.width+' × '+s.height;return e;};
 const formatDate=value=>{const d=new Date(value);return Number.isFinite(+d)?new Intl.DateTimeFormat('ar',{dateStyle:'medium',timeStyle:'short'}).format(d):'غير معروف';};
 const el=(tag,text,classes)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(classes)n.className=classes;return n;};
 const button=(label,run,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=run;return b;};
 const select=(id,choices)=>{const e=el('select');e.id=id;for(const [value,label] of choices){const o=el('option',label);o.value=value;e.append(o);}return e;};
 const field=(name,input)=>{const e=el('label',name);e.append(input);return e;};
 const input=(id,type,value=null)=>{const e=el('input');e.id=id;e.type=type;if(value!==null)e.value=value;return e;};
 const hex=/^#[0-9a-f]{6}$/i, enc=async blob=>{
  const data=new Uint8Array(await blob.arrayBuffer());let out='';for(let p=0;p<data.length;p+=0x6000)out+=btoa(String.fromCharCode(...data.subarray(p,p+0x6000)));return out;
 };
 const problems={source_invalid:'اختار ملف STEP صالح واتأكد إنه صادر من برنامج التصميم.',render_source_quota:'الحساب وصل لحد 50 مشروع STEP مرفوع من استوديو الرندر.',render_quota:'المشروع وصل للحد الحالي: 80 ريندر محفوظ. احذف نسخة مش محتاجها قبل إضافة نسخة جديدة.',render_invalid_image:'الصورة ما اتقبلتش. قلّل الأبعاد وجرب تاني.',render_list_changed:'القائمة اتغيّرت. افتح المشروعات من جديد.',source_size:'حد ملف STEP هو 11 ميجابايت.',engine_unavailable:'محرك STEP مش متاح. أعد المحاولة.',parse_empty:'محرك STEP ما قدرش يلاقي مجسم صالح في الملف.',parse_failed:'تعذّر قراءة هندسة ملف STEP. جرّب إعادة تصديره من برنامج التصميم.',parse_timeout:'قراءة ملف STEP أخدت وقت طويل. جرّب نسخة أبسط.',model_complex:'الموديل أكبر من قدرة المعاينة. جرّب نسخة أبسط.',webgl:'المتصفح أو الجهاز ده مش قادر يفتح معاينة 3D. فعّل تسريع الرسومات أو جرّب متصفح تاني.',render_resolution:'الجهاز ما يقدرش يرسم بالحجم ده. قلّل مقاس الصورة.',render_encoding:'الجهاز ما قدرش يجهّز الصورة. جرّب مقاس أصغر.',source_changed:'ملف STEP اتغيّر. افتح أحدث نسخة قبل إنشاء ريندر جديد.',source_unavailable:'الأصل مش متاح. افتح المشروع من STEP أو ارفع نسخة STEP جديدة من الملف الأصلي.',render_conflict:'الصورة دي اتعدّلت في مكان تاني. افتح أحدث نسخة وجرب تاني.',render_storage:'خدمة حفظ الرندرات غير متاحة الآن. أعد المحاولة.',private_renders_disabled:'معمل الرندرات الخاصة مش متاح للحساب ده دلوقتي.'};
 function readLink(){const q=new URL(location.href).searchParams;if(q.get('section')!=='renders')return null;const project=q.get('project'),render=q.get('render');return {project:valid(project)?project:'',render:valid(project)&&valid(render)?render:''};}
 function writeLink(target){const href=new URL(location.href);if(target){href.searchParams.set('section','renders');for(const k of ['project','render'])if(valid(target[k]))href.searchParams.set(k,target[k]);else href.searchParams.delete(k);}else if(href.searchParams.get('section')==='renders'){for(const k of ['section','project','render'])href.searchParams.delete(k);}else return;if(location.href!==href.href)history.replaceState(history.state,'',href);}
 window.MihwarPrivateRenders={readLink,writeLink,mount({host,request,go,goStep,sessionError,stepUpload,onLegacy,onLogout}){
  let alive=0,imageRun=0,preview=null,imgURL=null,pending=null,project=null,entry=null,sourceRevision=null,phase='',owner=false;
  let body,notice,resultNote,configuration,settings,controls,scene,create,actions,large,caption,items,buttons,modal;
  let listState={query:'',state:'all'};
  const json=async(p,o)=>(await request(p,o)).json();
  const report=(text,state='')=>{if(!notice)return;notice.textContent=text;notice.dataset.state=state;};
  function imageClear(){if(imgURL)URL.revokeObjectURL(imgURL);imgURL=null;if(large)large.removeAttribute('src');}
  function leave(){alive++;imageRun++;preview?.destroy();preview=null;imageClear();host.replaceChildren();pending=null;sourceRevision=null;project=entry=null;phase='';}
  function fail(e,fallback,retry){if(sessionError(e))return;report(problems[e?.code]||problems[e?.message]||(e?.status===404?'المشروع أو الريندر ده مش موجود في الحساب.':e?.status===413?'الملف أو الصورة أكبر من الحد المسموح.':e?.status===429?'طلبات كتير في وقت قصير. استنى شوية وجرب تاني.':fallback),'error');if(retry)notice.append(document.createTextNode(' '),button('إعادة المحاولة',retry));}
  function scaffold(){
   const mast=el('header',null,'pr-mast');const text=el('div'),title=el('h2','استوديو الرندرات الخاصة');text.append(el('p','محور · STEP / 3D','pr-kicker'),title,el('p','المشروع وملف STEP والرندرات في نفس المكان. مفيش نشر عام من هنا.','pr-muted'));
   const nav=el('div',null,'pr-actions');nav.append(button('مشروعات STEP',()=>goStep()),button('خروج',onLogout));mast.append(text,nav);notice=el('p',null,'pr-notice');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');body=el('div',null,'pr-body');resultNote=el('p',null,'pr-notice');resultNote.setAttribute('role','status');resultNote.dataset.state='success';
   modal=el('dialog',null,'pr-dialog');host.replaceChildren(mast,resultNote,notice,body,modal);return title;
  }
  function uploadPanel(){
   const wrap=el('details',null,'pr-upload'),toggle=el('summary','ارفع STEP'),form=el('form');const name=input('pr-upload-title','text'),file=input('pr-upload-file','file');file.accept='.step,.stp';name.required=true;name.maxLength=100;file.required=true;
   let draft=null;file.onchange=()=>{draft=null;if(!name.value.trim()&&file.files[0])name.value=file.files[0].name.replace(/\.(step|stp)$/i,'').slice(0,100);};
   const submit=el('button','احفظ STEP كمشروع خاص','pr-primary');submit.type='submit';form.append(field('اسم المشروع',name),field('ملف STEP الأصلي، حتى 11 ميجابايت',file),submit);
   form.onsubmit=async e=>{e.preventDefault();const run=alive,t=name.value.trim(),model=file.files[0];if(!t||!model||submit.disabled)return;if(model.size>size||!model.size){fail(Error('source_size'));return;}submit.disabled=true;report('جاري حفظ المشروع وملف STEP…','busy');if(!draft||draft.title!==t)draft={title:t,nonce:crypto.randomUUID()};
    try{const saved=await stepUpload({operation:draft.nonce,title:t,name:model.name,file:model});if(run===alive)go(saved.id,'');}
    catch(err){if(run===alive)fail(err,'تعذّر حفظ مشروع STEP. راجع الملف ثم حاول تاني.');}finally{submit.disabled=false;}
   };wrap.append(toggle,form);return {wrap,open:()=>{wrap.open=true;toggle.scrollIntoView({block:'nearest'});file.focus();}};
  }
  async function library(){
   const query=input('pr-query','search',listState.query);query.placeholder='مثال: مشروع الدريسنج';query.maxLength=100;
   const filter=select('pr-filter',[['all','الكل'],['with','به رندرات'],['without','لسه بدون رندر']]);filter.value=listState.state;
   const form=el('form',null,'pr-filters'),find=el('button','بحث');find.type='submit';form.append(field('ابحث في مشروعات STEP',query),field('حالة الرندر',filter),find);
   const upload=uploadPanel(),list=el('ul',null,'pr-list'),more=button('عرض المزيد',()=>void load(next));more.hidden=true;
   const old=el('div',null,'pr-actions');old.append(button('ملفات المسودات القديمة',onLegacy));
   const area=el('section',null,'card pr-library');area.append(form,list,more,old,upload.wrap);body.replaceChildren(area);
   let seq=0,next=null,loading=false;const run=alive;
   async function load(after=null){
    if(after&&loading)return;const tick=++seq;loading=true;if(!after){list.replaceChildren();next=null;}more.disabled=true;more.hidden=true;
    report('جاري تحميل مشروعات STEP…','busy');
    try{const q=new URLSearchParams({q:listState.query,state:listState.state});if(after)q.set('after',after);const data=await json(path+'?'+q);if(run!==alive||tick!==seq)return;
     for(const p of data.items){const row=el('li',null,'pr-row'),main=el('div');main.append(el('strong',p.title),el('p',[p.ownerName,formatDate(p.updatedAt),p.hasRenders?'به رندرات':'لسه بدون رندر'].filter(Boolean).join(' · '),'pr-muted'));row.append(main,button('افتح المشروع',()=>go(p.id,''),'pr-primary'));list.append(row);}
     next=data.next||null;more.hidden=!next;report('');if(!list.children.length){const row=el('li',null,'pr-empty');if(listState.query||listState.state!=='all'){row.append(el('p','مفيش مشروعات مطابقة للبحث.'),button('امسح الفلترة',()=>{query.value='';filter.value='all';form.requestSubmit();}));}
      else{row.append(el('p','لسه مفيش مشروعات STEP جاهزة للرندر.'),button('ارفع STEP',upload.open,'pr-primary'),button('افتح مشروعًا محفوظًا',()=>goStep()));}list.append(row);}
    }catch(err){if(run===alive&&tick===seq)fail(err,'تعذّر تحميل المشروعات.',()=>{void load(after);});}
    finally{if(tick===seq){more.disabled=false;loading=false;}}
   }
   form.onsubmit=e=>{e.preventDefault();listState={query:query.value.trim(),state:filter.value};void load();};filter.onchange=()=>form.requestSubmit();await load();
  }
  const renderSettings=()=>{
   const s={...settings};for(const k of ['yaw','pitch','zoom','width','height'])s[k]=Number(controls[k].value);for(const k of ['up','material','color','light','background','quality'])s[k]=controls[k].value;return s;
  };
  function settingsApply(next){settings={...window.MihwarPrivateRenderEngine.defaults,...next};for(const [k,e] of Object.entries(controls)){if(e.type==='color'&&!hex.test(settings[k]))continue;e.value=settings[k];}preview?.update(settings);}
  function studio(canWrite){
   const panel=el('section',null,'card pr-studio');panel.append(el('h3','استوديو المشروع'),el('p','اسحب لتدوير النموذج. تقدر تختار زاوية جاهزة أو تكتب درجات الكاميرا.','pr-muted'));
   scene=el('div',null,'pr-scene');scene.dataset.empty='';scene.append(el('p','جاري تجهيز معاينة 3D…'));panel.append(scene);
   configuration=el('form',null,'pr-controls');const makeNumber=(k,min,max,step)=>{const e=input('pr-'+k,'number');e.min=min;e.max=max;e.step=step;e.required=true;return e;};
   const preset=select('pr-camera',[['custom','مخصصة'],['front','أمامية'],['side','جانبية'],['iso','منظور ثلاثي'],['high','علوية مائلة']]);
   controls={yaw:makeNumber('yaw',-180,180,.1),pitch:makeNumber('pitch',3,79,.1),zoom:makeNumber('zoom',.63,2.4,.01),up:select('pr-up',[['z','Z لأعلى'],['y','Y لأعلى']]),material:select('pr-material',[['original','ألوان الملف الأصلية'],['wood','خشب'],['paint','دهان'],['satin','ساتان'],['metal','معدن']]),color:input('pr-color','color'),light:select('pr-light',[['studio','استوديو'],['day','نهار'],['warm','دافئة'],['soft','ناعمة']]),background:input('pr-background','color'),width:makeNumber('width',320,2560,1),height:makeNumber('height',320,2560,1),quality:select('pr-quality',[['fine','عالية'],['fast','سريعة']])};
   const groups=[['الكاميرا',[['زاوية جاهزة',preset],['الدوران (°)',controls.yaw],['الارتفاع (°)',controls.pitch],['المسافة',controls.zoom],['اتجاه أعلى المجسم',controls.up]]],['المظهر',[['الخامة',controls.material],['لون الخامة',controls.color],['الإضاءة',controls.light],['لون الخلفية',controls.background]]],['الصورة',[['العرض بالبكسل',controls.width],['الارتفاع بالبكسل',controls.height],['الجودة',controls.quality]]]];
   for(const [title,fields] of groups){const b=el('fieldset',null,'pr-fieldset');b.append(el('legend',title),...fields.map(([label,e])=>field(label,e)));configuration.append(b);}
   const name=input('pr-render-name','text');name.placeholder='مثال: إضاءة دافئة';name.maxLength=100;create=el('button','إنشاء ريندر','pr-primary');create.type='submit';create.disabled=true;
   const bottom=el('div',null,'pr-actions pr-create');if(canWrite){bottom.append(field('اسم الريندر (اختياري)',name),create);configuration.append(bottom);}
   configuration.oninput=e=>{if(!configuration.checkValidity())return;if(e.target===preset){const positions={front:[0,9,1.15],side:[90,9,1.15],iso:[41,23,1.13],high:[38,57,1.17]};if(positions[preset.value]){const [yaw,pitch,zoom]=positions[preset.value];settingsApply({...renderSettings(),yaw,pitch,zoom});}}
    else if(Object.values(controls).includes(e.target)){if([controls.yaw,controls.pitch,controls.zoom].includes(e.target))preset.value='custom';settings=renderSettings();preview?.update(settings);}
   };
   configuration.onsubmit=e=>{e.preventDefault();if(!canWrite||create.disabled||!sourceRevision)return;void makeRender(name.value.trim());};
   settingsApply();panel.append(configuration);return panel;
  }
  async function loadModel(){
   const run=alive,current=project, target=scene;sourceRevision=null;create.disabled=true;preview?.destroy();preview=null;target.dataset.empty='';target.replaceChildren(el('p','جاري تحميل ملف STEP…'));
   if(!current.canReadSource){target.replaceChildren(el('p','ملف STEP الأصلي غير متاح لهذا المشروع.'));return;}
   try{
    const response=await request(parent(current.id)+'/source'+(window.MihwarStepMesh?'?view=converted':''));const revision=response.headers.get('X-Mihwar-Source-Revision'),up=response.headers.get('X-Mihwar-Source-Up'),format=response.headers.get('X-Mihwar-Source-Format');const buffer=await response.arrayBuffer();if(run!==alive)return;
    if(!revision||!/^[a-f0-9]{64}$/.test(revision))throw Error('source_unavailable');if(['y','z'].includes(up)&&!entry)settingsApply({...settings,up});
    try{preview=window.MihwarPrivateRenderEngine.mount(target,{onCamera:v=>{for(const [key,val] of Object.entries(v))controls[key].value=val;settings={...renderSettings(),...v};}});}catch{throw Error('webgl');}
    preview.update(settings);const result=await preview.load(buffer,status=>{if(run===alive)report(status==='engine'?'جاري تجهيز محرك STEP…':'جاري قراءة هندسة ملف STEP…','busy');},{format});if(run!==alive)return;
    delete target.dataset.empty;sourceRevision=revision;create.disabled=!current.canWrite;report((format==='mihwar-mesh-v2'?'الموديل المحفوظ جاهز':'الموديل جاهز')+' · '+result.parts+' أجزاء','success');
   }catch(err){if(run===alive){preview?.destroy();preview=null;target.replaceChildren(el('p','معاينة المجسم غير متاحة.'));if(phase!=='saving')fail(err,'تعذّر فتح ملف STEP.',()=>void loadModel());}}
  }
  function gallery(){
   const box=el('section',null,'card pr-gallery');box.append(el('h3','معرض رندرات المشروع'));items=el('ul',null,'pr-list');
   const figure=el('figure');large=el('img');large.alt='صورة الريندر المحدد';large.hidden=true;caption=el('figcaption');actions=el('div',null,'pr-actions');figure.append(large,caption);box.append(figure,actions,items);buttons=el('div',null,'pr-actions');box.append(buttons);return box;
  }
  async function openProject(pid,rid){
   const run=alive;report('جاري فتح مشروع STEP والرندرات…','busy');
   try{
    const data=await json(parent(pid));if(run!==alive)return;project=data.project;
    const lead=el('section',null,'card pr-project'),text=el('div');text.append(el('p','مشروع STEP','pr-kicker'),el('h3',project.title),el('p',[project.sourceName,project.ownerName,formatDate(project.updatedAt)].filter(Boolean).join(' · '),'pr-muted'));lead.append(text,button('كل مشروعات الرندر',()=>go('','')));
    body.replaceChildren(lead,...(project.canReadSource?[studio(project.canWrite)]:[]),gallery());report('');const page=data.renders;fillRenders(page);if(rid)await showRender(rid);if(run===alive&&project.canReadSource)void loadModel();
   }catch(err){if(run===alive)fail(err,'تعذّر فتح المشروع.',()=>void openProject(pid,rid));}
  }
  let galleryNext=null;
  function fillRenders(page,replace=true){
   if(replace)items.replaceChildren();galleryNext=page.next||null;buttons.replaceChildren();
   for(const r of page.items){const row=el('li',null,'pr-row'),txt=el('div');row.dataset.renderId=r.id;const stamp=el('p',formatDate(r.createdAt)+' · ','pr-muted');stamp.append(dimensions(r.settings));txt.append(el('strong',r.title),stamp);row.append(txt,button('معاينة',()=>go(project.id,r.id)));items.append(row);}
   if(!items.children.length)items.append(el('li','لسه مفيش رندرات للمشروع ده. اختار زاوية واضغط إنشاء ريندر.','pr-empty'));
   if(galleryNext)buttons.append(button('رندرات أقدم',async()=>{const run=alive;try{const page=await json(parent(project.id)+'/renders?after='+encodeURIComponent(galleryNext));if(run===alive)fillRenders(page,false);}catch(err){if(run===alive)fail(err,'تعذّر تحميل الرندرات الأقدم.');}}));
  }
  async function showRender(id){
   const run=alive,requestId=++imageRun,live=()=>run===alive&&requestId===imageRun;large.hidden=true;caption.textContent='جاري تحميل معاينة الريندر…';imageClear();actions.replaceChildren();
   try{
    const info=await json(renderPath(project.id,id));if(!live())return;entry=info;
    const r=await request(renderPath(project.id,id)+'/image');const blob=await r.blob();if(!live())return;imgURL=URL.createObjectURL(blob);large.src=imgURL;large.hidden=false;
    caption.replaceChildren(document.createTextNode(info.title+' · '+formatDate(info.createdAt)+' · '),dimensions(info.settings));if(info.sourceName){const file=el('bdi',info.sourceName);caption.append(' · ',file);}
    actions.append(button('تحميل PNG',()=>void download('png')),button('تحميل JPG',()=>void download('jpg')));
    if(project.canWrite){actions.append(button('إعادة تسمية',()=>changeName()),button('نسخ الإعدادات',()=>{settingsApply(info.settings);configuration.scrollIntoView({block:'center'});report('الإعدادات اتنسخت. اضغط إنشاء ريندر عشان تحفظ نسخة جديدة.','success');}),button('مشاركة برابط خاص',()=>share()),button('حذف',()=>deleteRender(),'pr-danger'));if(info.shareExpiresAt)actions.append(button('إلغاء المشاركة',()=>revoke(),'pr-danger'));}
   }catch(err){if(live()){caption.textContent='المعاينة غير متاحة.';fail(err,'تعذّر فتح الريندر.',()=>void showRender(id));}}
  }
  const filename=(title,ext)=>title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,96)+'.'+ext;
  async function download(ext){const run=alive, info=entry;try{
   if(!info)return;let blob=await (await request(renderPath(project.id,info.id)+'/image')).blob();
   if(ext==='jpg'){
    const image=await createImageBitmap(blob);try{const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0);blob=await new Promise((resolve,reject)=>c.toBlob(x=>x?resolve(x):reject(Error('render_encoding')),'image/jpeg',.94));}finally{image.close();}
   }
   if(run!==alive)return;const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=filename(info.title,ext);host.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);report('تم تجهيز التحميل.','success');
  }catch(err){if(run===alive)fail(err,'تعذّر تحميل الصورة.',()=>void download(ext));}}
  function dialog(title,description,build,act,actionTitle){
   modal.replaceChildren();const form=el('form'),h=el('h3',title),msg=el('p',description),foot=el('div',null,'pr-actions'),status=el('p');status.setAttribute('role','status');
   const cancel=button('إلغاء',()=>modal.close()),submit=el('button',actionTitle,'pr-primary');submit.type='submit';foot.append(submit,cancel);form.append(h,msg);const control=build?.(form);form.append(status,foot);modal.append(form);modal.showModal();
   form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;const run=alive;submit.disabled=cancel.disabled=true;status.textContent='جاري التنفيذ…';try{const keep=await act(control);if(run===alive&&modal.open&&keep!==true)modal.close();}
    catch(err){if(run===alive){if(sessionError(err))return;status.textContent=problems[err?.code]||'العملية ما اتأكدتش. راجع الحالة أو حاول مرة تانية.';}}finally{submit.disabled=cancel.disabled=false;}
   };return {form,foot,status};
  }
  function changeName(){const info=entry,pid=project.id,run=alive;dialog('إعادة تسمية الريندر','ده يغيّر الاسم فقط، مش الصورة.',f=>{const e=input('pr-rename','text',info.title);e.required=true;e.maxLength=100;f.append(field('الاسم الجديد',e));return e;},async e=>{if(!e.value.trim())throw Error('name');await json(renderPath(pid,info.id),opts('PATCH',{title:e.value.trim(),revision:info.revision}));if(run===alive){modal.close();go(pid,info.id,'تم الحفظ');}},'حفظ الاسم');}
  function deleteRender(){const info=entry,pid=project.id,run=alive;dialog('حذف الريندر؟','هتحذف «'+info.title+'» والرابط الخاص به، إن وجد. مشروع STEP والملف الأصلي هيفضلوا محفوظين.',null,async()=>{await request(renderPath(pid,info.id),{method:'DELETE'});if(run===alive){modal.close();go(pid,'','تم حذف الريندر');}},'تأكيد الحذف');}
  function share(){const info=entry,pid=project.id,run=alive;dialog('مشاركة صورة برابط خاص','اللي معاه الرابط يقدر يعرض الصورة دي فقط لحد تاريخ الانتهاء. مش هيشوف اسم الحساب أو المشروع أو ملف STEP أو أي ريندر تاني. إنشاء رابط جديد يلغي القديم. إلغاء الرابط مش هيمسح أي نسخة اتنزّلت قبل كده.',f=>{const e=select('pr-share-ttl',[[60,'ساعة واحدة'],[1440,'يوم واحد'],[10080,'7 أيام']]);f.append(field('مدة صلاحية الرابط',e));return e;},async e=>{
   const data=await json(renderPath(pid,info.id)+'/share',opts('POST',{minutes:Number(e.value)}));if(run!==alive)return;if(!/^[A-Za-z0-9_-]{43}$/.test(data.key))throw Error('link');modal.close();
   const url=new URL('private-render-share.html',location.href);url.hash=data.key;
   const title=el('h3','تم إنشاء الرابط الخاص'),description=el('p','ينتهي '+formatDate(data.expiresAt)),link=input('pr-share-url','text',url.href);link.readOnly=true;link.dir='ltr';
   const status=el('p');status.setAttribute('role','status');const panel=el('div',null,'pr-actions');panel.append(button('نسخ الرابط',async()=>{try{await navigator.clipboard.writeText(url.href);status.textContent='تم نسخ الرابط.';}catch{link.focus();link.select();status.textContent='الرابط محدد. انسخه من الخانة.';}}),button('إغلاق',()=>{modal.close();}));modal.replaceChildren(title,description,field('الرابط الخاص',link),status,panel);modal.showModal();void showRender(info.id);return true;
  },'إنشاء رابط خاص');}
  function revoke(){const info=entry,pid=project.id,run=alive;dialog('إلغاء المشاركة؟','الرابط الحالي هيتوقف. الصورة والمشروع هيفضلوا في الحساب.',null,async()=>{await request(renderPath(pid,info.id)+'/share',{method:'DELETE'});if(run===alive){modal.close();go(pid,info.id,'تم إلغاء المشاركة');}},'تأكيد الإلغاء');}
  async function makeRender(title){const run=alive,pid=project.id;if(!configuration.reportValidity())return;phase='saving';create.disabled=true;configuration.querySelectorAll('input,select').forEach(x=>{x.disabled=true;});
   try{const s=renderSettings();if(s.width*s.height>5200000)throw Error('render_resolution');settings=s;preview.update(s);report('جاري إنشاء الصورة…','busy');const png=await preview.capture(part=>{if(run===alive)report(part==='drawing'?'جاري رسم الصورة…':'جاري تجهيز PNG…','busy');});if(run!==alive)return;
    if(png.size>8*1024*1024)throw Object.assign(Error('resolution'),{status:413});const id=crypto.randomUUID();pending={project:pid,id,payload:{sourceRevision,title:title||'ريندر '+formatDate(new Date()),settings:s,png:await enc(png)}};if(run===alive)await savePending();
   }catch(err){if(run===alive)fail(err,'تعذّر إنشاء الريندر.',()=>void makeRender(title));}finally{if(run===alive){phase='';create.disabled=!sourceRevision||!!pending;configuration.querySelectorAll('input,select').forEach(x=>{x.disabled=false;});}}
  }
  async function savePending(){const run=alive,job=pending;if(!job||job.uploading)return;job.uploading=true;report('جاري حفظ الريندر الخاص…','busy');
   try{const saved=await json(renderPath(job.project,job.id),opts('PUT',job.payload));if(run===alive){pending=null;go(job.project,saved.id,'تم الحفظ');}}
   catch(err){if(run!==alive)return;const definitive=[400,403,404,409,413,415].includes(err.status);if(definitive){pending=null;create.disabled=!sourceRevision;fail(err,'الحفظ ما تمّش. راجع الإعدادات وحاول تاني.',err.code==='source_changed'?()=>void loadModel():undefined);}else fail(err,'ما اتأكدناش من الحفظ. أعد محاولة الحفظ لنفس الريندر.',()=>void savePending());}
   finally{job.uploading=false;}
  }
  async function open({project:pid='',render:rid='',isOwner=false,message=''}){
   if(!message&&pid&&project?.id===pid&&owner===isOwner&&large?.isConnected){if(rid)await showRender(rid);else{imageRun++;entry=null;imageClear();large.hidden=true;caption.textContent='';actions.replaceChildren();}return;}
   leave();owner=isOwner;scaffold();const run=alive;if(message)resultNote.textContent=message;if(pid)await openProject(pid,rid);else await library();if(run===alive&&notice.dataset.state==='error'&&message==='تم الحفظ')resultNote.textContent='تم الحفظ، لكن عرض النتيجة تعذّر.';
  }
  return {open,leave};
 }};
})();
