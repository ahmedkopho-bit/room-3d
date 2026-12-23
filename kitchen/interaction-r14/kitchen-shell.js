(()=>{'use strict';
const compactWall=matchMedia('(max-width: 480px)');
const original=new Map([...document.querySelectorAll('[id]')].map(n=>[n.id,n]));
const $=id=>document.getElementById(id)||original.get(id), el=(tag,cl='',txt='')=>Object.assign(document.createElement(tag),{className:cl,textContent:txt});
const button=(id,label,fn)=>Object.assign(el('button','',label),{type:'button',id,onclick:fn});
const M=window.MihwarKitchenModel,main=$('rpStandalone'),room=$('rpRoom'),kp=$('kpSection'),k3=$('k3Panel'),canvas=$('k3Canvas'),pick=$('dmPilot'),
 frame=el('div','kStudio'),work=el('div','kStage'),head=el('div','kTools'),bar=el('nav','kViews'),viewport=el('section','kViewport'),deck=el('aside','kPanel'),paneNav=el('nav','kTabs'),foot=el('div','kSelection'),legend=el('div','kLegend'),note=el('p','kCanvasHint');
bar.setAttribute('aria-label','طرق العرض');viewport.setAttribute('aria-label','لوحة توزيع المطبخ');paneNav.setAttribute('aria-label','لوحات المحرر');foot.setAttribute('aria-label','إجراءات الوحدة المختارة');head.append(bar);main.prepend(head,frame);frame.append(work,deck);work.append(viewport,note,foot);deck.append(paneNav);
const plan=$('kpPlan'),ele=$('kpElevation'),views={top:plan.closest('figure'),v2:ele.closest('figure'),v3:canvas};
for(const v of Object.values(views))viewport.append(v);viewport.append($('k3Status'),$('k3EditStatus'),M.live);
const empty=el('div','kPlanEmpty');empty.append(el('strong','','ابدأ بمقاس الغرفة'),el('p','','حدّد الطول والعرض والارتفاع بالمليمتر، وبعدها ضيف الوحدات من الكتالوج.'),button('kGoRoom','افتح لوحة الغرفة',()=>selectPane('room')));viewport.append(empty);
const status=kp.querySelector('#kpSuccess');status.hidden=true;
const oldAssets=el('div','kUtilityLinks');const localKitchen=new URL(location.href).searchParams.get('cloud')!=='1',cloud=window.MihwarKitchenCloud;for(const [href,text] of [['assembly.html?layout=review','Assembly / الستاندر'],['assembly.html?kitchen3=cutlist','مطبخ ٣ · مرجع CutList'],['kitchen3.html','مطبخ ٣ · مرجع STEP']]){const a=el('a','',text);a.href=localKitchen&&href.startsWith('assembly.html')?href.replace('assembly.html','assembly-device.html'):href;a.textContent=text;if(href.startsWith('assembly.html'))a.dataset.mwKitchenScope='cut';oldAssets.append(a);}
const filePane=el('section','kPanelPage'),navPane=el('section','kPanelPage'),stock=el('section','kPanelPage'),units=el('section','kPanelPage'),selected=el('section','kPanelPage'),reports=el('section','kPanelPage');
const advanced=el('details','kUtility');advanced.append(el('summary','','إدخال رقمي وإعدادات الوحدات'),kp);
const catalog=$('kpDragCatalog'),currentWall=el('p','kWallHint'),auto=button('kAutoPlace','أضف في أول مكان مناسب',()=>{if(armed)M.autoPlace(armed);});auto.hidden=true;
units.append(el('h2','','كتالوج الوحدات'),el('p','kPanelCopy','اضغط كارت وبعدها المكان على الحيطة. بالماوس تقدر تسحب الكارت مباشرة.'),catalog,auto,currentWall,advanced);
const unitHead=el('h2','','الوحدة المختارة'),unitText=el('p','kPanelCopy'),size=el('div','kWidths');size.setAttribute('aria-label','عرض الوحدة القياسي بالمليمتر');for(const n of [300,400,450,600,800,900])size.append(button('kWidth-'+n,String(n),()=>M.widthPreset(n,activeSvg())));
const prefer=el('label','kMeasureLock');const step=el('input');step.type='checkbox';step.onchange=()=>M.setMeasureLock(step.checked);prefer.append(step,document.createTextNode('خطوة 50 مم لمقابض المقاس'));
selected.append(unitHead,unitText,el('p','kSizeLabel','عرض قياسي (مم)'),size,prefer,pick);
const roomHead=el('h2','','الغرفة والحيطان');room.prepend(roomHead);const controls=[...k3.children].filter(n=>n.tagName!=='SUMMARY'&&n!==pick);navPane.append(...controls);stock.append($('ksCatalog'),$('stockLibrary'));reports.append(M.layoutStatus,$('cutIntake'),$('projectReview'),$('kbBoard'));filePane.append($('k3ReferenceCard'),$('dmCard'),$('exportToAssembly'),$('bridgeStatus'),oldAssets);
const cutNodes=[$('cutIntake'),$('projectReview'),$('partReview'),$('exportToAssembly')],nestNodes=[$('kbBoard')];
for(const node of cutNodes)if(node)node.dataset.mwKitchenScope='cut';for(const node of nestNodes)if(node)node.dataset.mwKitchenScope='nest';
function setOfficeScopes(cut,nest){document.documentElement.classList.toggle('mw-kitchen-cut-closed',!cut);document.documentElement.classList.toggle('mw-kitchen-nest-closed',!nest);}
let officeRequest=0;async function refreshOfficeScopes(){const run=++officeRequest;if(localKitchen)return {cutList:true,nesting:true};const account=cloud?.who();if(!account){setOfficeScopes(false,false);return {};}
 try{const f=await cloud.tools();if(run!==officeRequest||account!==cloud.who())return {};const cut=f.cutList===true,nest=cut&&f.nesting===true;setOfficeScopes(cut,nest);return {cutList:cut,nesting:nest};}catch{if(run===officeRequest&&account===cloud.who())setOfficeScopes(false,false);return {};}}
if(!localKitchen){setOfficeScopes(false,false);cloud?.subscribe(who=>{if(who)void refreshOfficeScopes();else{officeRequest++;setOfficeScopes(false,false);}});}
const reportClicks=new WeakSet();
if(!localKitchen)document.addEventListener('click',e=>{const target=e.target.closest?.('button,a');const scope=target?.closest('[data-mw-kitchen-scope]')?.dataset.mwKitchenScope;
 if(!scope||reportClicks.has(target))return;
 e.preventDefault();e.stopImmediatePropagation();void refreshOfficeScopes().then(f=>{if(scope==='cut'?f.cutList:f.nesting){reportClicks.add(target);try{target.click();}finally{reportClicks.delete(target);}}});
},true);
for(const el of main.children){if(el!==head&&el!==frame&&el!==k3&&el.tagName!=='STYLE')el.hidden=true;}
k3.open=true;k3.hidden=true;
const readControls=el('span','kReadOnly','عرض فقط');readControls.hidden=true;
const wallChooser=el('select','');wallChooser.id='kWallView';wallChooser.setAttribute('aria-label','اختار الحيطة');bar.append(wallChooser);
const topLayers=el('details','kLayers');topLayers.append(el('summary','','الطبقات'),legend);
for(const [key,label] of [['base','سفلي وطويل'],['upper','علوي'],['top','فوق علوي']]){const text=el('label');const c=el('input');c.type='checkbox';c.checked=true;c.onchange=()=>M.setLayer(key,c.checked);text.append(c,document.createTextNode(label));legend.append(text);}
const mini=el('div','kMiniMap'),ns='http://www.w3.org/2000/svg';mini.setAttribute('aria-label','اتجاه الغرفة والحيطة المختارة');const minip=el('p','','اتجاه الحيطة');mini.append(minip);viewport.append(topLayers,mini);
const grid=el('div','kElevationGrid');grid.id='kElevationOverview';grid.hidden=true;views.v2.append(grid);
const fit=button('kAutoFit','ملاءمة',()=>{if(view==='v3')window.kitchenPreview3D.fit();else resetZoom();});
const redo=button('kRedo','إعادة',null);M.undoBtn.textContent='تراجع';M.undoBtn.setAttribute('aria-keyshortcuts','Control+Z Meta+Z');redo.setAttribute('aria-keyshortcuts','Control+Shift+Z Meta+Shift+Z');
const vpButtons={},panes={units,selected,room,stock,nav:navPane,reports,file:filePane},tabs={};let view='top',pane='units',armed=null,fitRoomKey='',expanded=true,all=false;
for(const [k,label] of [['top','المسقط'],['v2','واجهة 2D'],['v3','3D']]){const b=button('kView-'+k,label,()=>viewTo(k));bar.prepend(b);vpButtons[k]=b;}
bar.prepend(vpButtons.top,vpButtons.v2,vpButtons.v3);
const cameraViews=el('select','kCameraSelect');cameraViews.id='kCameraSelect';cameraViews.hidden=true;cameraViews.setAttribute('aria-label','زاوية كاميرا المطبخ');for(const [x,t] of [['iso','أيزومتريك'],['front','أمام الحيطة'],['top','علوي'],['interior','من داخل المطبخ']])cameraViews.append(new Option(t,x));cameraViews.onchange=()=>{if(!window.kitchenPreview3D.preset(cameraViews.value,+$('kpWall').value))cameraViews.value=canvas.dataset.cameraPreset||'iso';};bar.append(fit,cameraViews,readControls);
const grip=button('kPanelGrip','لوحة الأدوات',()=>sheet(!expanded));grip.setAttribute('aria-expanded','true');
const toggle=button('kPanelToggle','طي اللوحة',()=>sheet(!expanded));paneNav.before(grip);bar.append(toggle);
for(const [k,label] of [['units','الوحدات'],['selected','المختارة'],['room','الغرفة'],['stock','الستاندر'],['nav','أدوات 3D'],['reports','التقارير'],['file','مراجع والتجميع']]){
 const b=button('kTool-'+k,label,()=>selectPane(k));tabs[k]=b;if(['units','selected','room'].includes(k))paneNav.append(b);deck.append(panes[k]);}
const actions=el('details','kUtility');actions.append(el('summary','','أدوات الورشة والتقارير'),tabs.stock,tabs.nav,tabs.reports,tabs.file);deck.append(actions);
const commands=[['move','تحريك'],['flip','قلب'],['rotate','تدوير'],['duplicate','تكرار'],['delete','حذف'],['size','المقاس']];const commandButtons={};for(const [key,label] of commands){const b=button('kAction-'+key,label,()=>{if(key==='size'){selectPane('selected');M.action(key,activeSvg());}else{if(view==='v3'||all)viewTo('top');M.action(key,activeSvg());}});b.disabled=true;foot.append(b);commandButtons[key]=b;}foot.hidden=true;
for(const x of main.querySelectorAll('input[type=number]'))x.inputMode='decimal';
const activeSvg=()=>view==='v2'?ele:plan;
function sheet(open){expanded=open;frame.classList.toggle('kCollapsed',!open);grip.setAttribute('aria-expanded',String(open));toggle.textContent=open?'طي اللوحة':'فتح اللوحة';toggle.setAttribute('aria-expanded',String(open));}
let gripStart=null,suppress=false;grip.style.touchAction='none';grip.onpointerdown=e=>{gripStart=e.clientY;grip.setPointerCapture(e.pointerId);};grip.onpointerup=e=>{if(gripStart!==null&&Math.abs(e.clientY-gripStart)>20){sheet(e.clientY<gripStart);suppress=true;setTimeout(()=>suppress=false,180);}gripStart=null;};grip.addEventListener('click',e=>{if(suppress){e.stopImmediatePropagation();e.preventDefault();}},{capture:true});
function selectPane(k){if(!localKitchen&&['reports','file'].includes(k))void refreshOfficeScopes();if(!panes[k])k='units';if(document.body.classList.contains('kReviewMode')&&k!=='reports')return;pane=k;for(const [i,n] of Object.entries(panes)){n.hidden=i!==k;tabs[i].setAttribute('aria-pressed',String(i===k));}if(k==='nav')viewTo('v3');sheet(true);deck.scrollTop=0;}
function renderMini(){const d=main.roomPlanSnapshot().room;mini.hidden=view!=='v3'||d.error;if(mini.hidden)return;mini.querySelector('svg')?.remove();const pts=d.p,x=Math.min(...pts.map(p=>p.x)),y=Math.min(...pts.map(p=>p.y)),w=Math.max(...pts.map(p=>p.x))-x,h=Math.max(...pts.map(p=>p.y))-y;const s=document.createElementNS(ns,'svg');s.setAttribute('viewBox',`${x-250} ${-y-h-250} ${w+500} ${h+500}`);const wall=+$('kpWall').value;pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length],n=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:p.x,y1:-p.y,x2:q.x,y2:-q.y,stroke:i===wall?'#087e67':'#a4a599','stroke-width':i===wall?'8':'3','vector-effect':'non-scaling-stroke'}))n.setAttribute(k,v);s.append(n);});const arrow=document.createElementNS(ns,'path');const ratio=Math.min(w,h)/9,ax=x+w/2,ay=-y-h/2,theta=(window.kitchenPreview3D.viewAngle?.()??0)*180/Math.PI;arrow.setAttribute('d',`M${ax},${ay-ratio} L${ax+ratio*.68},${ay+ratio} L${ax},${ay+ratio*.6} L${ax-ratio*.68},${ay+ratio} Z`);arrow.setAttribute('fill','#126856');arrow.setAttribute('transform',`rotate(${theta},${ax},${ay})`);s.append(arrow);mini.prepend(s);minip.textContent='حيطة '+(wall+1);}
function viewTo(k){if(!Object.hasOwn(views,k))k='top';if(k!==view){panHandlers[view]?.();M.cancelGesture();}view=k;work.dataset.view=k;cameraViews.hidden=k!=='v3';for(const [a,n] of Object.entries(views)){n.hidden=a!==k;vpButtons[a].setAttribute('aria-pressed',String(a===k));}topLayers.hidden=k!=='top';wallChooser.hidden=k==='v3';if(k==='v3')window.kitchenPreview3D.fit();else if(k==='v2')syncElevation();renderMini();roomState();}
function pickWall(value){all=value==='all';if(!all){const s=$('kpWall');s.value=value;s.dispatchEvent(new Event('change'));}syncElevation();renderMini();}
function syncElevation(){const show=view==='v2'&&all;grid.hidden=!show;ele.hidden=show;if(show)M.overview(grid,i=>pickWall(String(i)));}
wallChooser.onchange=()=>pickWall(wallChooser.value);
function roomState(){const g=main.roomPlanSnapshot().room,valid=!g.error;const key=valid?JSON.stringify([g.p,g.h]):'';if(fitRoomKey!==key){fitRoomKey=key;resetZoom();}empty.hidden=valid;note.textContent=valid?(view==='top'?'اسحب على الحيطة • قرّب وحرّك بإصبعين':view==='v2'?'اسحب أفقيًا على الحيطة. مقابض العرض والارتفاع تظهر عند اختيار الوحدة.':(canvas.dataset.cameraPreset==='interior'?'اسحب لتلف الكاميرا. للحركة، افتح أدوات 3D.':'الحيطان الأمامية شفافة. اسحب لتدوير المعاينة.')):'المقاسات بالمليمتر';
 wallChooser.replaceChildren(...Array.from($('kpWall').options,o=>{const n=new Option(compactWall.matches?'حيطة '+(+o.value+1):o.textContent,o.value,false,o.selected);n.title=o.textContent;return n;}),...(view==='v2'?[new Option('كل الحيطان','all',false,all)]:[]));wallChooser.disabled=!valid;wallChooser.setAttribute('aria-label',valid?$('kpWall').selectedOptions[0]?.textContent||'اختار الحيطة':'اختار الحيطة');currentWall.hidden=!armed||!valid;currentWall.textContent=valid?'الوضع التلقائي: حيطة '+(+$('kpWall').value+1):'';syncElevation();renderMini();selectedUpdate();}
function selectedUpdate(){const u=M.activeUnit(),ro=document.body.classList.contains('kReviewMode');readControls.hidden=!ro;foot.hidden=!u||ro;frame.classList.toggle('kHasAction',!!u&&!ro);for(const [k,b] of Object.entries(commandButtons))b.disabled=!u||ro||k==='flip'&&u.t!=='cornerL'||['rotate','duplicate'].includes(k)&&['dmLeft','dmRight'].includes(u?.t);size.hidden=!u||ro;prefer.hidden=!u||ro;selected.querySelector('.kSizeLabel').hidden=!u||ro;unitText.textContent=u?`حيطة ${u.wall+1} · البداية ${u.o} مم · العرض ${u.w} مم · العمق ${u.d} مم`:'اختار وحدة في المسقط أو الواجهة.';}
for(const [s,label] of [[plan,'مسقط المطبخ'],[ele,'واجهة الحيطة']]){s.setAttribute('aria-label',label);s.setAttribute('tabindex','0');s.closest('figure').querySelectorAll('p.muted').forEach(n=>n.hidden=true);}
function resetZoom(){for(const s of [plan,ele])s.setAttribute('viewBox','0 0 420 280');}
function attachPan(s){const tracked=new Map();let pairBefore=null,active=false,settle=0,wheel=0;
 const pair=()=>{if(tracked.size!==2)return null;const [a,b]=tracked.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};};
 function zoom(before,after,ratio){const bb=s.viewBox.baseVal,c=s.getScreenCTM();if(!c||!Number.isFinite(ratio)||ratio<=0)return;const m=c.inverse(),a=new DOMPoint(before.x,before.y).matrixTransform(m),b=new DOMPoint(after.x,after.y).matrixTransform(m),w=Math.max(110,Math.min(1250,bb.width/ratio)),r=w/bb.width;s.setAttribute('viewBox',`${a.x-(b.x-bb.x)*r} ${a.y-(b.y-bb.y)*r} ${w} ${bb.height*r}`);}
 function release(){clearTimeout(settle);settle=0;active=false;pairBefore=null;M.setPinching(false);}
 s.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;
  // A new gesture is allowed immediately; only the pinch's own trailing click stays blocked.
  if(!tracked.size&&active)release();tracked.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(tracked.size<2)return;
  if(!active){active=true;M.setPinching(true);M.cancelGesture();}
  pairBefore=pair();for(const id of tracked.keys())try{s.setPointerCapture(id);}catch{}
 },{capture:true});
 s.addEventListener('pointermove',e=>{if(!tracked.has(e.pointerId))return;tracked.set(e.pointerId,{x:e.clientX,y:e.clientY});const next=pair();if(pairBefore&&next&&pairBefore.d>0&&next.d>0){e.preventDefault();zoom(pairBefore,next,next.d/pairBefore.d);}pairBefore=next;});
 const done=e=>{if(!tracked.delete(e.pointerId))return;pairBefore=pair();if(!tracked.size&&active){clearTimeout(settle);settle=setTimeout(()=>{release();M.repaint();},150);}};
 s.addEventListener('pointerup',done);s.addEventListener('pointercancel',done);s.addEventListener('lostpointercapture',e=>{if(e.target===s&&!s.hasPointerCapture(e.pointerId))done(e);});
 s.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const a={x:e.clientX,y:e.clientY};zoom(a,a,Math.exp(-e.deltaY*.006));clearTimeout(wheel);wheel=setTimeout(()=>M.repaint(),140);},{passive:false});
 return ()=>{const ids=[...tracked.keys()];tracked.clear();for(const id of ids)if(s.hasPointerCapture(id))s.releasePointerCapture(id);if(active)release();clearTimeout(wheel);};
}
const panHandlers={top:attachPan(plan),v2:attachPan(ele)};let resizer=0;const observer=new ResizeObserver(()=>{cancelAnimationFrame(resizer);resizer=requestAnimationFrame(()=>M.repaint());});observer.observe(viewport);
compactWall.addEventListener('change',roomState);
document.addEventListener('kitchen-model-change',roomState);
document.addEventListener('kitchen-camera',()=>{cameraViews.value=canvas.dataset.cameraPreset||'iso';if(view==='v3'){note.textContent=canvas.dataset.cameraPreset==='interior'?'اسحب لتلف الكاميرا. للحركة، افتح أدوات 3D.':'الحيطان الأمامية شفافة. اسحب لتدوير المعاينة.';renderMini();}});document.addEventListener('kitchen-selection',selectedUpdate);document.addEventListener('kitchen-catalog-armed',e=>{armed=e.detail;auto.hidden=!armed;if(armed&&view==='v3')viewTo('top');else roomState();});document.addEventListener('kitchen-unit-placement',e=>{if(e.detail.added&&view==='v3')requestAnimationFrame(()=>window.kitchenPreview3D.fit());});
document.addEventListener('kitchen-stock-placed',()=>{selectPane('units');advanced.open=true;});document.addEventListener('kitchenStockPlaced',()=>{selectPane('units');advanced.open=true;});
new MutationObserver(()=>{if(!pick.hidden){panes.selected.hidden=false;selectPane('selected');}}).observe(pick,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>{if(!$('stSketch').hidden)selectPane('stock');}).observe($('stSketch'),{attributes:true,attributeFilter:['hidden']});
selectPane('units');viewTo('top');
window.MihwarKitchenUIBoot(M,{head,undoBtn:M.undoBtn,redoBtn:redo,selectPane,viewTo,showWorkspace(on){head.hidden=frame.hidden=!on;document.body.classList.toggle('kEditing',on);if(on){selectPane('units');if(document.body.classList.contains('kReviewMode')){for(const k of ['units','selected','room'])tabs[k].hidden=true;paneNav.hidden=true;panes.units.hidden=true;panes.reports.hidden=false;}else{for(const k of ['units','selected','room'])tabs[k].hidden=false;paneNav.hidden=false;}requestAnimationFrame(()=>{roomState();M.repaint();});}}});
})();
