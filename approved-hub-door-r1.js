'use strict';
(()=>{
 const page=new URL(location.href),q=page.searchParams;
 if(window.top!==window.self||page.protocol!=='https:'||page.hash||q.getAll('hub').length!==1||q.get('hub')!=='1')return;
 if(q.size===1){location.replace(new URL('engineers/',page).href);return;}
 if(q.size!==2||q.get('legacy')!=='1')return;
 document.addEventListener('DOMContentLoaded',()=>{
  const title=document.getElementById('hub-title'),note=document.getElementById('legacy-hub-note');
  if(title)title.textContent='الأدوات القديمة';
  if(note)note.hidden=false;
 },{once:true});
})();
