'use strict';
(()=>{
 const resolver=document.currentScript,base=new URL('./',resolver.src),root=new URL('../',base),page=new URL(location.href);
 if(page.origin!==root.origin||!page.pathname.startsWith(root.pathname))return;
 const rel=page.pathname.slice(root.pathname.length),q=page.searchParams;
 let key=({ 'furniture.html':'foundation','bedroom.html':'bedroom','niche.html':'niche','furniture-drilling.html':'drilling','survey/index.html':'survey','room-plan.html':'surveyPlan','ar-measure.html':'surveyAR','kitchen/assembly.html':'kitchenAssembly','kitchen/kitchen3-compare.html':'kitchenCompare','kitchen/ar-measure.html':'kitchenAR' })[rel];
 if(!key)return;
 if(key==='kitchenAssembly'&&q.get('kitchen3')==='cutlist')key='kitchenCutlist';else if(key==='kitchenAssembly'&&q.get('layout')==='review')key='kitchenReview';
 if(key==='surveyPlan'&&page.hash==='#survey-design')key='surveyFurniture';
 const deviceMap={surveyAR:'ar-measure-device.html',surveyPlan:'room-plan-device.html',kitchenAR:'kitchen/ar-measure-device.html',kitchenAssembly:'kitchen/assembly-device.html',kitchenReview:'kitchen/assembly-device.html',kitchenCutlist:'kitchen/assembly-device.html',kitchenCompare:'kitchen/kitchen3-compare-device.html'};
 function device(){const out=new URL(deviceMap[key],root);out.search=page.search;out.hash=page.hash;location.replace(out.href);}
 if(window.top===window.self&&Object.hasOwn(deviceMap,key)&&(q.get('device')==='1'||key==='kitchenAR'&&q.get('return')==='plan'&&q.get('cloud')!=='1')){device();return;}

 const coffee=new Set(['coffee','coffeeSides','coffee3D','coffeeSet']);
 if(key==='drilling'&&coffee.has(q.get('view')))key='coffee';
 if(key==='surveyAR'&&q.get('survey')!=='1'&&q.get('editor')!=='1'){
  if(window.top===window.self&&q.get('return')==='plan'){device();return;} // Prior explicit manual/device path.
  if(window.top!==window.self&&q.get('return')==='plan')key='furnitureAR';
 }
 if(key==='surveyPlan'&&(q.get('device')==='1'||q.get('measure')==='done')&&q.get('survey')!=='1'&&page.hash!=='#survey-design'){if(window.top===window.self){device();return;}key='furniturePlan';}
 const portal=new URL('./',base);portal.searchParams.set('shortcut',key);
 if(key==='coffee')portal.searchParams.set('view',q.get('view'));
 if(key==='kitchenCutlist'&&q.get('review')==='b2')portal.searchParams.set('review','b2');
 document.documentElement.classList.add('mw-shortcut-wait');
 if(window.top===window.self){location.replace(portal.href);return;}
 const token=Array.from(crypto.getRandomValues(new Uint8Array(12)),c=>c.toString(16).padStart(2,'0')).join('');
 let timeout;const notice=()=>{if(!document.documentElement.classList.contains('mw-shortcut-wait')||!document.body)return;const el=document.createElement('p'),a=document.createElement('a');el.className='mw-shortcut-notice';el.append('الأداة مش متاحة هنا. ');a.href=portal.href;a.target='_top';a.textContent='افتحها من حساب محور';el.append(a);document.body.append(el);};
 function message(e){
  const d=e.data;if(e.source!==parent||e.origin!==root.origin||d?.type!=='mihwar-official-shortcut-result'||d.key!==key||d.token!==token)return;
  clearTimeout(timeout);window.removeEventListener('message',message);
  if(d.allowed===true&&resolver.dataset.protectedDocument==='1'){if(typeof d.document!=='string'||d.document.length>524288){notice();return;}document.open();document.write(d.document);document.close();return;}
  if(d.allowed===true)document.documentElement.classList.remove('mw-shortcut-wait');else if(document.body)notice();else addEventListener('DOMContentLoaded',notice,{once:true});
 }
 window.addEventListener('message',message);timeout=setTimeout(()=>{window.removeEventListener('message',message);notice();},7500);
 parent.postMessage({type:'mihwar-official-shortcut-ready',key,token},root.origin);
})();
