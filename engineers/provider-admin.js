'use strict';
window.MihwarProviderAdmin = function mountProviderAdmin({container, request}) {
  const labels={photo:'صورة إلى مجسم 3D',interior:'التصور الداخلي',studio:'استوديو الصور والفيديو',furniture:'قسم الأساس',kitchen:'قسم المطابخ',survey:'رفع المقاسات','private-renders':'الرندرات الخاصة','step-edit':'محرر STEP','cut-list':'قائمة التقطيع',nesting:'ترتيب الألواح',musaeer:'المُسعِّر'};
  let generation=0,cursor=null,busy=false,addMode=null;
  const node=(tag,text,classes)=>{
    const e=document.createElement(tag);if(text)e.textContent=text;if(classes)e.className=classes;return e;
  };
  const action=(text,run)=>{const b=node('button',text);b.type='button';b.addEventListener('click',run);return b;};
  const header=node('header',null,'pa-head');
  header.append(node('p','محور · إدارة المهندسين','pa-kicker'),node('h2','التحكم في وصول المهندسين'),node('p','اختر الأدوات المتاحة لكل مهندس. إيقاف الحساب يحافظ على ملفاته وإعداداته.','pa-muted'));
  const status=node('p',null,'pa-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const scroll=node('div',null,'pa-list');
  const foot=node('footer',null,'pa-foot');
  const refresh=action('تحديث القائمة',()=>void load());
  const next=action('عرض المزيد',()=>void load(cursor));next.hidden=true;
  foot.append(refresh,next);
  const form=node('form',null,'pa-add');form.hidden=true;
  const name=node('input'),mail=node('input');name.name='name';name.required=true;name.maxLength=100;name.autocomplete='name';
  mail.name='email';mail.type='email';mail.required=true;mail.maxLength=254;mail.autocomplete='email';mail.dir='ltr';
  const nameLabel=node('label','اسم المهندس'),mailLabel=node('label','البريد الإلكتروني');nameLabel.append(name);mailLabel.append(mail);
  const add=node('button','إضافة المهندس','pa-primary');add.type='submit';
  form.append(node('h3','مهندس جديد'),node('p','أدوات محور بتتفتح تلقائيًا بعد تأكيد البريد. عشان يفتح المُسعِّر، اختار ورشة للمهندس من لوحة المُسعِّر.','pa-muted'),nameLabel,mailLabel,add);
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;busy=true;add.disabled=true;const id=generation;status.textContent='جاري إضافة المهندس…';
    try{await request('/api/owner/engineers/enroll',{method:'POST',body:{name:name.value,email:mail.value}});if(id===generation){form.reset();status.textContent=addMode==='password'?'اتضاف البريد. المهندس يقدر يختار كلمة سر من «نسيت كلمة السر؟» وبعدها يأكد بريده.':'اتضاف البريد. يقدر المهندس يدخل برمز يوصله على الإيميل.';}}
    catch{if(id===generation)status.textContent='ما اتأكدناش إن البريد اتضاف. راجع القائمة قبل المحاولة مرة تانية.';}
    finally{if(id===generation){busy=false;add.disabled=false;}}
  });
  container.classList.add('pa');container.append(header,form,status,scroll,foot);
  function line(person, tools, adopting=false) {
    const card=node('article',null,'pa-card');
    const summary=node('div',null,'pa-summary');
    const who=node('div');const mail=node('bdi',person.email||'');
    who.append(node('h3',person.name||'مهندس'),mail);
    const state=node('span',person.verified?(person.enabled?'شغّال':person.managed?'موقوف':'من النظام السابق'):'مستني تأكيد البريد','pa-state');
    state.dataset.active=String(person.enabled===true&&person.verified===true);
    summary.append(who,state);card.append(summary);
    if(!person.managed&&!adopting){
     card.append(node('p','صلاحياته الحالية لم تتغيّر.','pa-muted'));
     if(person.verified)card.append(action('اختيار صلاحيات الحساب الحالي',()=>card.replaceWith(line(person,tools,true))));
     return card;
    }
    if(adopting)card.append(node('p','حدّد الأدوات اللي هتسيبها متاحة للمهندس. باقي الأدوات هتتقفل بعد الحفظ.','pa-muted'));
    const settings=node('fieldset',null,'pa-settings');const legend=node('legend','الأدوات المتاحة');settings.append(legend);
    const grid=node('div',null,'pa-switches');const controls=[];
    for(const k of tools.filter(k=>Object.hasOwn(labels,k))){
      const label=node('label',null,'pa-switch');const check=node('input');check.type='checkbox';check.checked=person.tools?.[k]===true;
      label.append(check,node('span',labels[k]));grid.append(label);controls.push([k,check]);
    }
    settings.append(grid);card.append(settings);
    const buttons=node('div',null,'pa-actions');
    async function change(changes) {
      if(busy)return;const id=generation;busy=true;settings.disabled=true;save.disabled=true;stop.disabled=true;status.textContent='جاري الحفظ…';
      try {
        const body={userId:person.userId,membershipId:person.membershipId,...(adopting?{tools:changes.tools}:{revision:person.revision,changes})};
        const result=await request('/api/owner/engineers/'+(adopting?'adopt':'access'),{method:'POST',body});
        if(id===generation){card.replaceWith(line(result,tools));status.textContent='اتحفظت صلاحيات المهندس.';}
      } catch(e) {if(id===generation)status.textContent=e?.status===409?'الصلاحيات اتغيرت في صفحة تانية. حدّث القائمة وجرب تاني.':'ما اتأكدناش من الحفظ. حدّث القائمة قبل ما تعيد المحاولة.';}
      finally{if(id===generation){busy=false;settings.disabled=false;save.disabled=false;stop.disabled=false;}}
    }
    const save=action('حفظ الصلاحيات',()=>{if(!adopting||window.confirm('تطبيق الصلاحيات دي على الحساب الحالي؟'))void change({tools:Object.fromEntries(controls.map(([k,c])=>[k,c.checked]))});});save.className='pa-primary';
    const stop=action(person.enabled?'إيقاف الوصول':'إعادة فتح الحساب',()=>{
      if(person.enabled&&!window.confirm('إيقاف دخول المهندس لكل الأدوات؟ ملفاته هتفضل محفوظة.'))return;
      void change({enabled:person.enabled!==true});
    });
    buttons.append(save);if(!adopting)buttons.append(stop);else buttons.append(action('إلغاء',()=>card.replaceWith(line(person,tools))));card.append(buttons);return card;
  }
  async function load(after) {
    if(busy)return;
    const id=++generation;busy=true;refresh.disabled=true;next.disabled=true;
    status.textContent='جاري تحميل المهندسين…';
    try {
      const page=await request('/api/owner/engineers'+(after?'?cursor='+encodeURIComponent(after):''),{method:'GET'});
      if(id!==generation)return;
      if(!Array.isArray(page?.engineers)||!Array.isArray(page?.toolIds))throw new Error('response');
      if(!after)scroll.replaceChildren();
      for(const person of page.engineers)scroll.append(line(person,page.toolIds));
      cursor=page.next||null;next.hidden=!cursor;status.textContent=scroll.childElementCount?'':'مفيش مهندسين في القائمة.';
    } catch(e){if(id===generation){if(e?.status===401||e?.status===403)scroll.replaceChildren();status.textContent='مش قادر أفتح قائمة المهندسين دلوقتي.';}}
    finally {if(id===generation){busy=false;refresh.disabled=false;next.disabled=false;}}
  }
  return {load,enableEnrollment(mode){addMode=mode;form.hidden=mode!=='password'&&mode!=='code';},clear(){form.reset();form.hidden=true;add.disabled=false;generation++;cursor=null;busy=false;scroll.replaceChildren();status.textContent='';next.hidden=true;refresh.disabled=false;next.disabled=false;}};
};
