'use strict';
window.MihwarPricingAdmin=function mountPricingAdmin({container,request}){
 const prefix='/api/owner/provider/pricing',roles={owner:'مالك',manager:'مدير',sales:'موظف مبيعات',production:'مهندس إنتاج',quality_officer:'مسؤول جودة',installer:'مشرف التركيبات',accountant:'محاسب'};
 const plans={trial:'تجربة',active:'فعّال',suspended:'موقوف',cancelled:'ملغى'};
 const supportedId=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
 const node=(tag,text,style)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(style)x.className=style;return x;};
 const button=(text,fn,style)=>{const b=node('button',text,style);b.type='button';b.onclick=fn;return b;};
 const select=(options,value)=>{const s=node('select');for(const [v,l] of Object.entries(options)){const o=node('option',l);o.value=v;s.append(o);}s.value=value;return s;};
 const field=(label,el)=>{const l=node('label',label);l.append(el);return l;};
 const input=(type,name,options={})=>Object.assign(node('input'),{type,name,required:true,...options});
 const title=node('header',null,'pa-head');title.append(node('p','إدارة المزوّد','pa-kicker'),node('h2','المُسعِّر'),node('p','أنشئ ورش جديدة، واضبط الاشتراكات وحسابات فرق العمل.','pa-muted'));
 const panel=node('div',null,'pa-list');const status=node('p',null,'pa-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const create=node('form',null,'pa-add pa-fields');
 const wName=input('text','name',{maxLength:110}),wEmail=input('email','ownerEmail',{maxLength:254,dir:'ltr'}),wPass=input('password','ownerPassword',{minLength:8,maxLength:256,autocomplete:'new-password',dir:'ltr'}),wDays=input('number','trialDays',{min:'1',max:'365',value:'14',defaultValue:'14',dir:'ltr'});
 const createBtn=node('button','إنشاء ورشة','pa-primary');createBtn.type='submit';
 create.append(node('h3','إنشاء ورشة جديدة'),field('اسم الورشة',wName),field('بريد المالك',wEmail),field('كلمة مرور المالك',wPass),field('أيام التجربة',wDays),createBtn);
 const actions=node('div',null,'pa-actions');actions.append(button('تحديث قائمة الورش',()=>void load()),button('حالة الاختبارات',()=>void inspectRun()),button('تشغيل الاختبارات',()=>{if(confirm('تشغيل الاختبارات الآلية للمُسعِّر؟'))void inspectRun(true);}));
 const assign=node('form',null,'pa-add pa-fields pa-assignment');assign.hidden=true;
 const engineerPicker=select({'':'اختار مهندس'},''),workshopPicker=select({'':'اختار ورشة'},'');
 engineerPicker.required=true;workshopPicker.required=true;
 engineerPicker.setAttribute("aria-label","المهندس");workshopPicker.setAttribute("aria-label","الورشة");
 const linkState=node('p',null,'pa-muted');linkState.setAttribute('role','status');
 const assignBtn=node('button','ربط المهندس بالورشة','pa-primary');assignBtn.type='submit';assignBtn.disabled=true;
 const moreEngineers=button('تحميل المزيد من المهندسين',()=>void perform(()=>loadEngineers(false),null,''));moreEngineers.hidden=true;
 const retry=button('تحديث حالة الربط',()=>void refreshAssignment());retry.disabled=true;
 assign.append(node('h3','ربط مهندس محور بورشة'),node('p','المهندس يفتح المُسعِّر من حساب محور بعد ما تختار ورشته. الربط ما بيديش صلاحية على ورش تانية.','pa-muted'),field('المهندس',engineerPicker),moreEngineers,field('الورشة',workshopPicker),linkState,retry,assignBtn);
 container.classList.add('pa');container.append(title,assign,create,status,actions,panel);
 let rev=0,busy=false,assignmentEnabled=false,ownerIdentity=null,cursor=null,engineers=new Map(),workshops=new Map(),isLoaded=false,selectedAssignment=null,selectionRev=0;
 const ask=(route,method='GET',body)=>request(prefix+route,{method,body});
 const date=x=>{const d=new Date(x);return x&&Number.isFinite(d.getTime())?d.toLocaleDateString('ar-EG',{timeZone:'Asia/Riyadh'}):'غير محدد';};
 async function perform(work,onSuccess,message){
  if(busy)return;const generation=rev;busy=true;status.textContent='جاري التنفيذ…';
  try{const data=await work();if(generation===rev){await onSuccess?.(data);if(generation===rev&&typeof message==='string')status.textContent=message;}}
  catch{if(generation===rev)status.textContent='ما اتأكدناش من التنفيذ. راجع الحالة قبل إعادة المحاولة.';}
  finally{if(generation===rev)busy=false;}
 }
 const safeId=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(x);
 async function loadEngineers(reset){
  const generation=rev;if(reset){cursor=null;engineers=new Map();}
  const page=await request('/api/owner/engineers'+(cursor?'?cursor='+encodeURIComponent(cursor):''),{method:'GET'});
  if(generation!==rev)return;
  if(!Array.isArray(page?.engineers)||page.next&&!safeId(page.next))throw Error('Invalid engineer directory');
  for(const e of page.engineers)if(safeId(e.userId)&&safeId(e.membershipId)&&e.verified===true&&e.managed===true&&e.enabled===true)engineers.set(e.userId,e);
  if(ownerIdentity)engineers.set(ownerIdentity.userId,{userId:ownerIdentity.userId,membershipId:ownerIdentity.membershipId,name:'أنت (المالك)',email:''});
  const options=select({'':'اختار مهندس',...Object.fromEntries([...engineers].map(([id,e])=>[id,[e.name,e.email].filter(Boolean).join(' · ')]))},engineerPicker.value);
  const chosen=options.value;engineerPicker.replaceChildren(...options.children);engineerPicker.value=chosen||'';
  cursor=page.next||null;moreEngineers.hidden=!cursor;
  void refreshAssignment();
 }
 async function refreshAssignment(){
  const e=engineers.get(engineerPicker.value),seq=++selectionRev,generation=rev;
  isLoaded=false;selectedAssignment=null;assignBtn.disabled=true;workshopPicker.disabled=true;retry.disabled=!e;
  if(!e){linkState.textContent='اختار مهندس عشان تشوف الورشة المرتبطة به.';return;}
  linkState.textContent='جاري التحقق من الربط…';
  try{
   const state=await ask('/workshops/engineer-assignment/status','POST',{userId:e.userId,membershipId:e.membershipId});
   if(seq!==selectionRev||generation!==rev)return;
   if(state.workshopId!==null&&!supportedId(state.workshopId))throw Error('Invalid assignment');
   isLoaded=true;selectedAssignment=state.workshopId;
   workshopPicker.value=selectedAssignment||'';workshopPicker.disabled=Boolean(selectedAssignment);
   linkState.textContent=selectedAssignment?'مرتبط بورشة: '+(workshops.get(selectedAssignment)?.name||'ورشة مسجّلة')+'. تغيير الورشة يتطلب مراجعة منفصلة علشان بيانات الشغل تفضل في مكانها.':'المهندس ده لسه مش مرتبط بورشة.';
  }catch{if(seq===selectionRev&&generation===rev)linkState.textContent='ما قدرناش نتحقق من الربط. جرّب تحديث حالة الربط.';}
 }
 engineerPicker.onchange=()=>void refreshAssignment();
 workshopPicker.onchange=()=>{assignBtn.disabled=!isLoaded||!!selectedAssignment||!workshops.has(workshopPicker.value);};
 assign.onsubmit=e=>{
  e.preventDefault();const who=engineers.get(engineerPicker.value),w=workshops.get(workshopPicker.value);
  if(!isLoaded||selectedAssignment||!who||!w||busy||!assignmentEnabled)return;
  if(!confirm('ربط '+[who.name,who.email].filter(Boolean).join(' · ')+' بورشة «'+w.name+'» في المُسعِّر؟'))return;
  assignBtn.disabled=true;
  void perform(async()=>{try{return await ask('/workshops/engineer-assignment','POST',{userId:who.userId,membershipId:who.membershipId,workshopId:w.id});}catch(err){await refreshAssignment();throw err;}},refreshAssignment,'اتربط المهندس بالورشة.');
 };
 async function loadRows(){
  const generation=rev,rows=await ask('/workshops/overview');if(generation!==rev)return;
  if(!Array.isArray(rows)||rows.some(w=>!supportedId(w.id)))throw Error('Invalid response');
  workshops=new Map(rows.map(w=>[w.id,w]));
  const options=select({'':'اختار ورشة',...Object.fromEntries(rows.map(w=>[w.id,String(w.name||'')+' · '+(plans[w.status]||'بلا اشتراك')]))},workshopPicker.value);
  const chosen=options.value;workshopPicker.replaceChildren(...options.children);workshopPicker.value=chosen||'';
  panel.replaceChildren(...rows.map(card));if(!rows.length)panel.append(node('p','لسه مفيش ورش.','pa-muted'));
 }
 async function load(){return perform(async()=>{await loadRows();if(assignmentEnabled)await loadEngineers(true);},null,'');}
 async function inspectRun(run=false){return perform(()=>ask('/e2e/'+(run?'run':'status'),run?'POST':'GET',run?{}:undefined),x=>{const state=x?.last?.conclusion||x?.last?.status;status.textContent=run?'اترسل طلب تشغيل الاختبارات.':(state?'حالة آخر تشغيل: '+state:'مفيش تشغيل مسجّل.');});}
 create.onsubmit=e=>{e.preventDefault();if(busy)return;const data={name:wName.value.trim(),ownerEmail:wEmail.value.trim(),ownerPassword:wPass.value,trialDays:Number(wDays.value)};wPass.value='';void perform(()=>ask('/workshops','POST',data),async()=>{create.reset();await loadRows();},'اتعملت الورشة.');};
 function card(w){
  const p='/workshops/'+w.id,row=node('article',null,'pa-card'),bar=node('div',null,'pa-summary'),info=node('div');
  info.append(node('h3',String(w.name||'')),node('bdi',String(w.owner_email||'').slice(0,254)),node('p',String(w.users_count??0)+' مستخدم · '+(plans[w.status]||'بلا اشتراك')+' · حتى '+date(w.period_end),'pa-muted'));bar.append(info);row.append(bar);
  const work=node('div',null,'pa-actions'),team=node('div',null,'pa-team');team.hidden=true;
  work.append(button('عرض الفريق',()=>{if(!team.hidden){team.hidden=true;return;}void perform(()=>ask(p+'/users'),u=>{team.replaceChildren(renderTeam(p,u,team));team.hidden=false;},'');}),button('تغيير الاسم',()=>{const name=prompt('اسم الورشة الجديد',w.name);if(name?.trim()&&name.trim()!==w.name)void perform(()=>ask(p,'PATCH',{name:name.trim()}),loadRows,'اتغير اسم الورشة.');}),button('حذف الورشة',()=>{const confirmName=prompt('الحذف نهائي. اكتب اسم الورشة بالكامل للتأكيد: '+w.name);if(confirmName===w.name)void perform(()=>ask(p,'DELETE',{confirmName}),loadRows,'اتحذفت الورشة.');},'pa-danger'));
  const renewal=node('form',null,'pa-add pa-fields');const plan=select(plans,w.status||'trial'),days=input('number','periodDays',{min:'1',max:'365',required:false,dir:'ltr'}),save=node('button','حفظ الاشتراك','pa-primary');save.type='submit';
  renewal.append(field('حالة الاشتراك',plan),field('الأيام الجديدة (اختياري)',days),save);
  renewal.onsubmit=e=>{e.preventDefault();const data={status:plan.value};if(days.value&&(plan.value==='trial'||plan.value==='active'))data.periodDays=Number(days.value);if(!confirm('حفظ الاشتراك لـ '+w.name+'؟'))return;void perform(()=>ask(p+'/subscription','POST',data),loadRows,'اتحفظ الاشتراك.');};
  row.append(work,renewal,team);return row;
 }
 function renderTeam(p,members,slot){
  if(!Array.isArray(members)||members.some(u=>!supportedId(u.id)))throw Error('Invalid team');
  const wrap=node('div',null,'pa-list');wrap.append(node('h3','فريق الورشة'));
  const reload=async()=>slot.replaceChildren(renderTeam(p,await ask(p+'/users'),slot));
  const editable=Object.fromEntries(Object.entries(roles).filter(([r])=>r!=='owner'));
  for(const u of members){
   const line=node('div',null,'pa-card pa-summary');const person=node('div');person.append(node('bdi',String(u.email||'').slice(0,254)),node('p',(roles[u.role]||u.role)+' · '+(u.active?'نشط':'موقوف')+(u.role!=='owner'?' · '+String(u.devices||0)+' جهاز':''),'pa-muted'));line.append(person);
   if(u.role!=='owner'){
    const path=p+'/users/'+u.id,buttons=node('div',null,'pa-actions');const role=select(editable,u.role);
    role.setAttribute('aria-label','دور الموظف');const save=button('حفظ الدور',()=>void perform(()=>ask(path,'PATCH',{role:role.value}),reload,'اتحفظ الدور.'));
    buttons.append(role,save,button(u.active?'إيقاف':'تفعيل',()=>void perform(()=>ask(path,'PATCH',{active:!u.active}),reload,'اتغيرت حالة الحساب.')),button('إزالة الأجهزة',()=>{if(confirm('إزالة الأجهزة المسجّلة للحساب؟'))void perform(()=>ask(path+'/devices','DELETE'),reload,'اتشالت الأجهزة.');}));line.append(buttons);
   }wrap.append(line);
  }
  const add=node('form',null,'pa-add pa-fields');const mail=input('email','email',{maxLength:254,dir:'ltr'}),password=input('password','password',{minLength:8,maxLength:256,autocomplete:'new-password',dir:'ltr'}),role=select(editable,'sales'),b=node('button','إضافة للفريق','pa-primary');b.type='submit';
  add.append(field('بريد الموظف',mail),field('كلمة مرور الموظف',password),field('الدور',role),b);add.onsubmit=e=>{e.preventDefault();if(busy)return;const data={email:mail.value.trim(),password:password.value,role:role.value};password.value='';void perform(()=>ask(p+'/users','POST',data),reload,'اتضاف الموظف.');};wrap.append(add);
  return wrap;
 }
 return {load,enableAssignment(on,owner){assignmentEnabled=on===true;ownerIdentity=owner&&safeId(owner.userId)&&safeId(owner.membershipId)?owner:null;assign.hidden=!assignmentEnabled;},clear(){rev++;busy=false;create.reset();assign.reset();engineers.clear();workshops.clear();ownerIdentity=null;cursor=null;isLoaded=false;selectedAssignment=null;assignBtn.disabled=true;status.textContent='';panel.replaceChildren();}};
};
