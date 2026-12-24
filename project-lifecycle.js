(()=>{'use strict';
 const css=new URL('project-lifecycle.css?v=1',document.currentScript.src).href;
 const copy={project_has_shared_access:'المشروع مشارك. احذف صلاحيات المشاركة أولًا، ثم حاول من جديد.',project_has_active_client_link:'المشروع مرتبط بمشاركة أو بنسخة تانية. المشروع وروابطه زي ما هي.',project_link_check_unavailable:'ما قدرناش نتأكد من روابط المشروع. المشروع لم يتغيّر.',project_version_changed:'المشروع اتغيّر من نافذة تانية. افتحه من جديد.',project_write_in_progress:'في عملية تانية شغّالة على المشروع. جرّب بعد ما تخلص.'};
 window.MihwarProjectLifecycle=Object.freeze({mount({editor,library,existing,allowed,read,write,beforeTrash,onTrash,onRestore,report=()=>{}}){
  const doc=editor.ownerDocument,node=(k,text)=>{const x=doc.createElement(k);if(text)x.textContent=text;return x;},button=(t)=>{const x=node('button',t);x.type='button';return x;};
  if(!doc.querySelector('[data-project-lifecycle-css]')){const style=node('link');style.rel='stylesheet';style.href=css;style.dataset.projectLifecycleCss='1';doc.head.append(style);}
  const del=button('حذف المشروع'),bin=button('المهملات'),dialog=node('dialog'),list=node('div'),notice=node('p'),more=button('عرض المزيد'),close=button('إغلاق'),heading=node('h2','المهملات');
  dialog.className='mwh-trash-dialog';
  const confirmationBox=node('dialog'),confirmText=node('h2'),target=node('p'),cancel=button('إلغاء'),yes=button('تأكيد');confirmationBox.className='mwh-trash-dialog';confirmationBox.dir='rtl';confirmationBox.setAttribute('aria-label','تأكيد عملية المشروع');confirmationBox.append(confirmText,target,cancel,yes);doc.body.append(confirmationBox);
  function ask(action,title){const dump=action==='trash';confirmText.textContent=dump?'نقل المشروع إلى المهملات؟':'استعادة المشروع؟';target.textContent=title;target.dir='auto';yes.textContent=dump?'نقل إلى المهملات':'استعادة المشروع';yes.dataset.projectAction='confirm-'+action;return new Promise(resolve=>{confirmationBox.returnValue='no';cancel.onclick=()=>confirmationBox.close('no');yes.onclick=()=>confirmationBox.close('yes');confirmationBox.addEventListener('close',()=>resolve(confirmationBox.returnValue==='yes'),{once:true});confirmationBox.showModal();cancel.focus();});}
  del.dataset.projectAction='trash';bin.dataset.projectAction='list';more.hidden=true;dialog.dir='rtl';dialog.setAttribute('aria-label','المهملات');notice.setAttribute('role','status');dialog.append(heading,notice,list,more,close);editor.append(del);library.append(bin,dialog);
  let pending=false,after=null;const state=()=>existing(),matches=(x,y)=>x&&y&&x.id===y.id&&x.version===y.version&&y.ready;
  const enabled=()=>allowed()===true;
  let cohortKey=null,canShowDelete=false;
  function sync(){const cur=state();const visible=enabled()&&!!cur?.id,key=visible?String(cur.id)+':'+String(cur.version||'')+':'+String(cur.generation??''):null;
   if(key!==cohortKey){cohortKey=key;canShowDelete=false;if(key)void Promise.resolve().then(()=>read('/'+cur.id+'/lifecycle')).then(v=>{if(cohortKey!==key)return;canShowDelete=v?.state==='active'&&(v.eligible===true||v.writable===true);sync();}).catch(()=>{});}
   del.hidden=!visible||!canShowDelete;del.disabled=pending||!cur?.ready;bin.hidden=!enabled();bin.disabled=pending;
  }
  const handle=(err,out)=>out(copy[err?.code]||(err?.status===409?copy.project_version_changed:'تعذّر تنفيذ العملية. المشروع لم يتغيّر أو لم تتأكد النتيجة. حدّث القائمة.'));
  const receipt=(x,s)=>x&&x.state===s&&typeof x.version==='string'&&x.version.length>0;
  async function page(append=false){if(!append){after=null;list.replaceChildren();}const x=await read('/trash'+(after?'?after='+encodeURIComponent(after):''));if(!Array.isArray(x?.items))throw Error();
   for(const row of x.items){if(!/^[a-f0-9]{24}(?:[a-f0-9]{8})?$/.test(row?.id||'')||typeof row.title!=='string')throw Error();const item=node('p');const title=node('bdi',row.title);const btn=button('استعادة');btn.dataset.projectAction='restore';btn.setAttribute('aria-label','استعادة '+row.title);btn.disabled=row.writable!==true;item.append(title,doc.createTextNode(' '),btn);list.append(item);
    btn.onclick=async()=>{if(pending||!enabled())return;pending=true;btn.disabled=true;sync();try{if(!await ask('restore',row.title)||!enabled())return;const p='/'+row.id,v=await read(p+'/lifecycle');if(!receipt(v,'trash')||v.writable!==true||row.version&&row.version!==v.version)throw Object.assign(Error(),{status:409});const out=await write(p+'/restore',confirmation(v));if(!receipt(out,'active'))throw Error();await page();await onRestore?.(row,out);notice.textContent='تمت استعادة المشروع.';}catch(e){handle(e,x=>notice.textContent=x);}finally{pending=false;sync();if(btn.isConnected)btn.disabled=false;}};
   }
   after=typeof x.next==='string'?x.next:null;more.hidden=!after;if(!list.children.length)notice.textContent='مفيش مشاريع في المهملات.';else notice.textContent='';
  }
  const confirmation=v=>({confirmed:true,version:v.version,...(Number.isSafeInteger(v.generation)?{generation:v.generation}:{})});
  del.onclick=async()=>{if(pending||!enabled())return;const cur=state();if(!cur?.id||!cur.ready)return;pending=true;sync();try{const p='/'+cur.id,v=await read(p+'/lifecycle');if(!matches(cur,state()))return;if(!receipt(v,'active')||v.writable!==true){report('الحذف غير متاح للمشروع ده. حفظه وروابطه لم تتغيّر.');return;}
   if(cur.version&&cur.version!==v.version&&!Number.isSafeInteger(v.generation))throw Object.assign(Error(),{status:409});
   if(Number.isSafeInteger(v.generation)&&(v.generation!==cur.generation||cur.rev!==v.rev))throw Object.assign(Error(),{status:409});
   if(beforeTrash&&await beforeTrash(cur)!==true){report('احفظ تعديلاتك أو افتح النسخة المحفوظة قبل الحذف.');return;}if(!matches(cur,state()))return;
   if(!await ask('trash',cur.title)||!enabled())return;if(!matches(cur,state()))return;
   const out=await write(p+'/trash',confirmation(v));if(!receipt(out,'trash'))throw Error();await onTrash(cur,out);report('اتنقل المشروع إلى المهملات.');
  }catch(e){handle(e,report);}finally{pending=false;sync();}};
  bin.onclick=async()=>{if(pending||!enabled())return;dialog.showModal();notice.textContent='جاري التحميل…';try{await page();}catch(e){handle(e,x=>notice.textContent=x);}};
  more.onclick=()=>{more.disabled=true;void page(true).catch(e=>handle(e,x=>notice.textContent=x)).finally(()=>more.disabled=false);};close.onclick=()=>dialog.close();sync();return {sync};
 }});
})();
