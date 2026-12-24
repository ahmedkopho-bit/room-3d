'use strict';
(()=>{
 const status=document.getElementById('print-status'),print=document.getElementById('print'),sheets=document.getElementById('sheets');
 const host=window.opener;
 const portalled=()=>{try{const url=new URL(host.location.href);return url.origin===location.origin&&['/room-3d/engineers/','/room-3d/engineers/index.html'].includes(url.pathname);}catch{return false;}};
 if(!portalled()){status.textContent='افتح اللوحات من محرر STEP داخل مساحة المهندسين.';return;}
 let ready=false;
 function receive(e){if(ready||e.origin!==location.origin||e.source!==host||e.data?.kind!=='mw-shop-sheet'||!portalled())return;
  const data=e.data.design,ids=['overview','plan','front','side','section-A-A'];
  try{
   if(data?.mode!=='step'||!['a3','a4'].includes(data.paper)||!Array.isArray(data.pages)||data.pages.length!==ids.length||!data.pages.every((p,i)=>p.id===ids[i]))throw Error();
   document.body.className='paper-'+data.paper;
   for(const [i,pg] of data.pages.entries()){const wrap=document.createElement('section');wrap.className='step-print-sheet';wrap.append(window.MihwarShopSheet.pageSvg(data,pg,i));sheets.append(wrap);}
   ready=true;window.removeEventListener('message',receive);print.disabled=false;status.textContent='اللوحات جاهزة. للحفاظ على المقياس، اختار حجم الورق المطابق واطبع 100% بدون هوامش أو إعادة تحجيم.';
  }catch{ready=true;sheets.replaceChildren();print.disabled=true;status.textContent='اللوحات ما اتفتحتش. ارجع لمحرر STEP وافتح التصدير تاني.';}
 }
 window.addEventListener('message',receive);host.postMessage({kind:'mw-shop-sheet-ready'},location.origin);
 print.onclick=()=>{if(!ready||!portalled())return;window.print();};
})();
