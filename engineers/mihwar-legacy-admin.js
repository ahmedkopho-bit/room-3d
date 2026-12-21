'use strict';
window.MihwarLegacyAdmin=function mountLegacyAdmin({container,request}){
 const base='/api/owner/provider/mihwar-legacy/',node=(tag,label,cls)=>{const el=document.createElement(tag);if(label)el.textContent=label;if(cls)el.className=cls;return el;};
 const action=(text,fn,danger=false)=>{const b=node('button',text,danger?'pa-danger':null);b.type='button';b.onclick=fn;return b;};
 const control=(name,value)=>{const l=node('label',null,'pa-switch'),c=node('input');c.type='checkbox';c.checked=value===true;l.append(c,node('span',name));return {el:l,value:()=>c.checked};};
 const status=node('p',null,'pa-status');status.setAttribute('role','status');const entries=node('div',null,'pa-list');
 let busy=false,serial=0;
 const nav=node('div',null,'pa-actions');nav.append(action('حسابات محور القديمة',()=>void view('engineers')),action('روابط العملاء المنشورة',()=>void view('projects')));
 container.classList.add('pa');container.append(node('h3','إدارة محور القديمة'),node('p','صلاحيات الحسابات القديمة وروابط المشروعات المنشورة، منفصلة عن الحسابات الجديدة.','pa-muted'),nav,status,entries);
 const ask=(path,body)=>request(base+path,{method:body?'POST':'GET',body});
 async function act(work,finish){
  if(busy)return;const generation=serial;busy=true;status.textContent='جاري التنفيذ…';
  try{const data=await work();if(serial===generation){await finish?.(data);status.textContent='';}}
  catch{if(serial===generation)status.textContent='ما اتأكدناش من التنفيذ. راجع الحالة قبل ما تعيد المحاولة.';}
  finally{if(serial===generation)busy=false;}
 }
 async function show(kind){
  const rows=(await ask(kind))?.[kind];if(!Array.isArray(rows))throw Error('Unverified response');
  const cards=rows.map(kind==='engineers'?engineer:project).filter(Boolean);entries.replaceChildren(...cards);if(!cards.length)entries.append(node('p','مفيش عناصر متاحة.','pa-muted'));
 }
 async function view(kind){return act(()=>show(kind));}
 function engineer(e){
  if(!/^[0-9a-f]{8}$/.test(e.id||''))return null;
  const p='engineers/'+e.id+'/',div=node('article',null,'pa-card');div.append(node('h3',e.name||'مهندس'),node('bdi',e.email||''),node('p',e.active?'نشط':'موقوف','pa-muted'));
  const switchRow=node('div',null,'pa-switches'),parts=control('قائمة التقطيع',e.perms?.parts),nesting=control('ترتيب الألواح',e.perms?.nesting);switchRow.append(parts.el,nesting.el);div.append(switchRow);
  const group=node('div',null,'pa-actions');
  group.append(action('حفظ الصلاحيات القديمة',()=>void act(()=>ask(p+'perms',{parts:parts.value(),nesting:nesting.value()}),()=>show('engineers'))),action(e.active?'إيقاف الحساب القديم':'فتح الحساب القديم',()=>void act(()=>ask(p+(e.active?'lock':'unlock'),{}),()=>show('engineers'))),action('حذف الحساب القديم',()=>{if(confirm('حذف الحساب القديم نهائيًا؟ '+(e.name||e.email)))void act(()=>ask(p+'revoke',{confirm:e.id}),()=>show('engineers'));},true));
  div.append(group);return div;
 }
 function project(row){
  if(!/^[a-z0-9][a-z0-9-]{0,60}$/.test(row.slug||'')||typeof row.off!=='boolean')return null;
  const p='projects/'+row.slug+'/',div=node('article',null,'pa-card'),group=node('div',null,'pa-actions');
  div.append(node('h3',row.slug),node('p',row.off?'الرابط موقوف':'الرابط مفتوح','pa-muted'));
  if(row.url==='https://ahmedkopho-bit.github.io/room-3d/'+row.slug+'/'){
   const link=node('a','عرض رابط العميل');link.href=row.url;link.target='_blank';link.rel='noopener noreferrer';div.append(link);
  }else{div.append(node('p','رابط النشر غير متحقق منه.','pa-muted'));return div;}
  group.append(action(row.off?'فتح رابط العميل':'إيقاف رابط العميل',()=>void act(()=>ask(p+(row.off?'unlock':'lock'),{}),()=>show('projects'))),action('حذف رابط العميل',()=>{const confirmId=prompt('الحذف نهائي. اكتب معرّف المشروع للتأكيد: '+row.slug);if(confirmId===row.slug)void act(()=>ask(p+'delete',{confirm:confirmId}),()=>show('projects'));},true));
  div.append(group);return div;
 }
 return {clear(){serial++;busy=false;status.textContent='';entries.replaceChildren();}};
};
