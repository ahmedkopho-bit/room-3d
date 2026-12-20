/* Shared workbench icons and local file controls for Arabic engineering pages. */
(()=>{'use strict';
 const ns='http://www.w3.org/2000/svg';
 const icons={
  cube:'M12 2 21 7v10l-9 5-9-5V7l9-5z M3 7l9 5 9-5 M12 12v10',
  photo:'M3 6h4l2-3h6l2 3h4v13H3z M12 9a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  interior:'M4 21V4h16v17 M4 10h16 M12 4v6 M7 21v-4h10v4',
  studio:'M3 8h18v12H3z M3 8l-1-4 18-2 1 6 M7 3l3 4 M14 2l3 4 M10 12l5 3-5 3z',
  cabinet:'M4 3h16v17H4z M12 3v17 M9 11h1 M14 11h1 M6 20v2 M18 20v2',
  kitchen:'M3 7h18v13H3z M3 12h18 M11 7v13 M6 9h2 M14 9h4 M6 15h2 M14 15h4 M15 7V4q0-2 2-2t2 2',
  survey:'M4 20 20 4 22 6 6 22z M8 16l2 2 M12 12l2 2 M16 8l2 2 M4 5h5 M4 5v5',
  renders:'M3 5h18v15H3z M3 16l5-5 5 5 3-3 5 4 M16 8h.01',
  quote:'M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8 M8 12h8 M8 16h5',
  folder:'M3 6h7l2 2h9v11H3z',
  home:'M3 11l9-8 9 8 M5 10v11h14V10 M10 21v-6h4v6'
 };
 function graphic(id){if(!Object.hasOwn(icons,id))return null;const s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');s.setAttribute('class','mw-line-icon');p.setAttribute('d',icons[id]);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.65');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');s.append(p);return s;}
 const names={rsLoad:'اختَر ملف رفع المقاس',kpLoad:'افتح توزيع محفوظ',load:'افتح ملف التصميم',loadStock:'اختَر ملف مكتبة الوحدات',file:'اختَر ملف من جهازك'};
 function localPicker(id){
  const input=document.getElementById(id);if(!input||input.dataset.localized)return;input.dataset.localized='true';
  const group=document.createElement('span'),button=document.createElement('button'),status=document.createElement('bdi'),label=input.closest('label');
  group.className='mw-file-control';button.type='button';button.className='mw-file-trigger';button.append(graphic('folder'),names[id]);status.className='mw-file-name';status.setAttribute('role','status');status.hidden=true;
  if(label){label.before(group);group.append(input,button,status);label.remove();}else{input.before(group);group.append(input,button,status);}
  input.hidden=true;input.tabIndex=-1;button.onclick=()=>{if(!input.disabled)input.click();};
  if(input.required){input.required=false;const submit=input.form?.querySelector('button[type=submit]');if(submit){submit.disabled=!input.files.length;input.addEventListener('change',()=>{submit.disabled=!input.files.length;});}}
  input.addEventListener('change',()=>{const f=input.files[0];if(f){status.hidden=false;status.textContent=`الملف المختار: ${f.name}`;}},true);
  const update=()=>{button.disabled=input.disabled;};new MutationObserver(update).observe(input,{attributes:true,attributeFilter:['disabled']});update();
 }
 const tiles={'step-tab':'cube','tool-photo':'photo','tool-interior':'interior','tool-studio':'studio','tool-furniture':'cabinet','tool-kitchen':'kitchen','tool-survey':'survey','renders-tab':'renders','tool-musaeer':'quote'};
 for(const [id,name] of Object.entries(tiles)){const s=document.getElementById(id)?.querySelector('.legacy-tool-icon');if(s){s.replaceChildren(graphic(name));s.className='mw-tool-icon';}}
 for(const n of document.querySelectorAll('[data-mw-icon]')){const s=graphic(n.dataset.mwIcon);if(s)n.prepend(s);}
 for(const n of document.querySelectorAll('input[data-mw-local-file]'))if(Object.hasOwn(names,n.id))localPicker(n.id);
 const studioState=document.getElementById('t4st'),studioEcho=document.getElementById('t4quick-status');
 if(studioState&&studioEcho){studioState.setAttribute('role','status');new MutationObserver(()=>{studioEcho.textContent=studioState.textContent;studioEcho.hidden=!studioEcho.textContent.trim();}).observe(studioState,{childList:true,subtree:true,characterData:true});}
 window.MihwarWorkbenchUi=Object.freeze({graphic});
})();
