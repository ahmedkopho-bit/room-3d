/* Shared local file controls for Arabic engineering pages. */
(()=>{'use strict';
 const names={rsLoad:'اختَر ملف رفع المقاس',kpLoad:'افتح توزيع محفوظ',load:'افتح ملف التصميم',loadStock:'اختَر ملف مكتبة الوحدات',file:'اختَر ملف من جهازك'};
 function localPicker(id){
  const input=document.getElementById(id);if(!input||input.dataset.localized)return;input.dataset.localized='true';
  const group=document.createElement('span'),button=document.createElement('button'),status=document.createElement('bdi'),label=input.closest('label');
  group.className='mw-file-control';button.type='button';button.className='mw-file-trigger';button.textContent=names[id];status.className='mw-file-name';status.setAttribute('role','status');status.hidden=true;
  if(label){label.before(group);group.append(input,button,status);label.remove();}else{input.before(group);group.append(input,button,status);}
  input.hidden=true;input.tabIndex=-1;button.onclick=()=>{if(!input.disabled)input.click();};
  if(input.required){input.required=false;const submit=input.form?.querySelector('button[type=submit]');if(submit){submit.disabled=!input.files.length;input.addEventListener('change',()=>{submit.disabled=!input.files.length;});}}
  input.addEventListener('change',()=>{const f=input.files[0];if(f){status.hidden=false;status.textContent=`الملف المختار: ${f.name}`;}},true);
  const update=()=>{button.disabled=input.disabled;};new MutationObserver(update).observe(input,{attributes:true,attributeFilter:['disabled']});update();
 }
 for(const n of document.querySelectorAll('input[data-mw-local-file]'))if(Object.hasOwn(names,n.id))localPicker(n.id);
 const studioState=document.getElementById('t4st'),studioEcho=document.getElementById('t4quick-status');
 if(studioState&&studioEcho){studioState.setAttribute('role','status');new MutationObserver(()=>{studioEcho.textContent=studioState.textContent;studioEcho.hidden=!studioEcho.textContent.trim();}).observe(studioState,{childList:true,subtree:true,characterData:true});}
})();
