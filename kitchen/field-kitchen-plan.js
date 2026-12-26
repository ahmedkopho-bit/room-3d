(()=>{'use strict';
const geom=window.MihwarKitchenGeometry,assist=window.MihwarKitchenAssist,appliance=window.MihwarKitchenAppliances;
const $=id=>document.getElementById(id),root=$('t6')||$('rpStandalone');if(!root?.roomPlanSnapshot)return;
const catalog={kitchen:{title:'كتالوج الوحدات',groups:[['أدراج سفلية',[['drawer','وحدة درجين',900,580,760,100],['drawer3','وحدة ثلاثة أدراج',600,580,760,100]]],['دواليب سفلية وطويلة',[['single','وحدة سفلية · ضرفة واحدة + رف',500,580,760,100],['double','دولاب بدرفتين',1000,580,760,100],['sink','وحدة حوض',800,580,760,100],['cooktop','وحدة مسطح / بوتاجاز',600,580,760,100],['pantry','دولاب تخزين',600,580,2100,0],['oven','دولاب ميكروويف وفرن',600,580,2100,0]]],['وحدات الأركان (نماذج عامة)',[['cornerL','وحدة ركن حرف L',1050,580,760,100],['blind','وحدة ركن أعمى بسدة',600,598,760,0]]],['دواليب الأجهزة (نماذج عامة)',[['fridge','دولاب ثلاجة (غلاف تخطيطي)',1000,580,2360,0]]],['وحدات علوية',[['wall','دولاب علوي',800,330,760,1420]]],['وحدات فوق علوية',[['top','دولاب فوق علوي',800,330,455,2180]]]]}};
const names={},defaults={},categories={};for(const [key,c] of Object.entries(catalog))for(const [,items] of c.groups)for(const [id,label,...dims] of items){names[id]=label;defaults[id]=dims;categories[id]=key;}
let category='kitchen';
function tab(key){category=key;$('kpCategoryTitle').textContent=catalog[key].title;$('kpType').replaceChildren();for(const [label,items] of catalog[key].groups){const group=document.createElement('optgroup');group.label=label;for(const [id,label] of items)group.append(new Option(label,id));$('kpType').append(group);}document.querySelectorAll('[data-kp-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kpCat===key)));preset();}
const ids=['kpWidth','kpDepth','kpHeight','kpBottom'];const read=id=>$(id).value.trim()===''?NaN:Number($(id).value);
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});const EPS=1e-7;const roomState=()=>root.roomPlanSnapshot();
const dmCorner=t=>t==='dmLeft'||t==='dmRight';
for(const [t,n] of [['dmLeft','ركن الدمام الشمال بالسدّة'],['dmRight','ركن الدمام اليمين بالسدّة']]){names[t]=n;categories[t]='kitchen';defaults[t]=[1050,598,760,100];}
for(const [t,n] of Object.entries(appliance.labels))names[t]=n+' · غلاف معاينة';
names.customStock='وحدة ستوك يدوية';categories.customStock='kitchen';defaults.customStock=[600,580,760,0];
const hf=['drawer','drawer3','single','double','sink','cooktop','wall','top'],hv=['none','bar','knob','edge','golaL','golaU','routed'];const handleUI=(t,h='none')=>{$('kpHandleLabel').hidden=!hf.includes(t);$('kpHandle').value=hf.includes(t)&&hv.includes(h)?h:'none';};
const sharedTypes={DM03:['dmLeft'],DM04:['dmRight'],DM02:['sink'],DM09:['oven'],DM10:['fridge'],DM06:['drawer','drawer3'],DM07:['drawer','drawer3'],DM08:['single'],DM11:['single'],DM13:['wall'],DM14:['wall'],DM15:['wall'],DM16:['wall'],DM18:['wall'],DM19:['wall'],DM22:['top'],DM23:['top'],DM27:['double'],DM29:['wall'],DM30:['drawer','drawer3']};
const shared=u=>!!(u&&Object.hasOwn(sharedTypes,u.label)&&sharedTypes[u.label].includes(u.t));
let placed=[],bound=null,approvedRoom=null,migration=null,pendingMeasured=null,committingRoom=false,editing=-1,pilotOpen=false,pendingStock=null,formDirty=false,readOnly=false;
const {ask,partsNamed}=window.MihwarKitchenUI,upperBottom=1420,layerState={base:true,upper:true,top:true};
const unitTitle=(u,i)=>`${u.label||u.stock?.name||'وحدة رقم '+(i+1)} · ${names[u.t]}`;
const announce=(t)=>{$('kpSuccess').textContent=t;};const st=window.kitchenStock;
function pilotClose(){pilotOpen=false;$('prShapeJump').hidden=true;$('dmPilotSaved').textContent='';$('kpFormHome').after($('kpForm'));$('kpErrorHome').after($('kpError'));$('dmPilot').hidden=true;window.kitchenPreview3D.highlight(-1);window.kitchenPartReview.render(null,[]);}
function pilotStart(i,confirmed=false){if(appliance.is(placed[i]))return openEnvelope(i);if(readOnly||!placed[i])return;if(!confirmed&&editing!==i&&formDirty){ask('تسيب تعديل الوحدة الحالية من غير حفظ؟',()=>pilotStart(i,true));return false;}if(!editingAllowed())return false;dragSelection=i;signal('selection',i);pilotOpen=true;$('dmPilotSaved').textContent='';$('k3Panel').open=true;$('dmPilot').hidden=false;$('dmPilotDock').append($('kpForm'),$('kpError'));if(editing!==i)edit(i);pilotTable();return true;}
const editingAllowed=()=>!readOnly&&!$('kpAdd').disabled;
function pilotTable(){const dropdown=$('dmPilotList'),b=$('dmPilotRows');const old=dropdown.value,options=placed.flatMap((u,i)=>(shared(u)||geom.draft(u))?[new Option(unitTitle(u,i),String(i))]:[]);dropdown.replaceChildren(...options);if(options.some(o=>o.value===old))dropdown.value=old;dropdown.disabled=$('dmPilotPick').disabled=!options.length||$('kpAdd').disabled;const i=editing;if(pilotOpen&&(!placed[i]||$('kpAdd').disabled)){pilotClose();return;}b.replaceChildren();if(!pilotOpen)return;const u=placed[i];dropdown.value=String(i);$('dmPilotTitle').textContent=unitTitle(u,i);$('dmOriginalComparison').hidden=u.label!=='DM06';const special={DM03:'٩ أجزاء من STEP الأصلي. حرّك الركن على حيطته أو غيّر البعد عن الحيطة أو الأرض. تغيير الطول الكلي يغيّر الضلفة فقط؛ جهة السدّة والعمق والارتفاع ثابتة.',DM04:'٩ أجزاء من STEP الأصلي. حرّك الركن على حيطته أو غيّر البعد عن الحيطة أو الأرض. تغيير الطول الكلي يغيّر الضلفة فقط؛ جهة السدّة والعمق والارتفاع ثابتة.',DM02:'الحوض: الجسم في STEP الأصلي ٨٥٠ × ٥٩٧ × ٧٥٩ مم. هنا قاعدة وجناب وعارضتان وواجهتان، بدون رف، بدون حوض فعلي أو فتحة رخام أو سباكة.',DM09:'الفرن والميكروويف: الجسم في الأصل ٦٠٠ × ٥٩٨ × ٢١٢٢ مم. ركائز المعاينة على ارتفاع ٤٣٣ / ١١١٠ / ١٥٠٧ مم من أسفل الجسم، من النموذج الأصلي. التجاويف للعرض فقط وليست مقاسات تركيب أجهزة.',DM10:'الثلاجة: نطاق الأصل الكامل ١٠١٨ × ٧٧٠ × ٢٦٨٠ مم، يشمل جسم الثلاجة. هنا خزانة فوقية بعمق ٥٨٠ مم تبدأ على ارتفاع ١٨٣٠ مم من أسفل الوحدة، من الأصل. العرض المستخدم هو نطاق الوحدة الكاملة، لا عرض جسم الخزانة الأصلي ١٠٠٠ مم. لا يتغير عمق الخزانة عند تعديل عمق النطاق. لا يوجد جهاز أو اعتماد تهوية.'};$('dmSpecial').textContent=special[u.label]||(geom.draft(u)?'نموذج ألواح للمعاينة فقط. مفصلات وتجميع وتهوية غير معتمدة، والقطع مستبعدة من ترتيب الألواح.':'');$('dmSpecial').hidden=!$('dmSpecial').textContent;window.kitchenPreview3D.highlight(i);const parts=window.kitchenPreview3D.partsFor(i),labels=partsNamed(parts);window.kitchenPartReview.render(u,parts.filter(p=>p.kind!=='proxy'));$('dmPilotBlocked').hidden=parts.length>0&&!parts.some(p=>p.kind==='proxy');for(const [j,p] of parts.entries()){const row=b.insertRow();row.insertCell().textContent=labels[j];row.insertCell().textContent=[p.W,p.D,p.H].map(fmt).join(' × ');row.cells[1].dir='ltr';}}
window.kitchenPartReview.setup(window.kitchenPreview3D.partHighlight);window.kitchenPreview3D.setPicker((i,name)=>{if(!name&&window.MihwarKitchenFocus?.select(i))return;if(!pilotStart(i))return;if(name&&pilotOpen&&editing===i){if(window.kitchenPartReview.pick(name)){$('prShapeJump').hidden=$('prShape').hidden;$('k3EditStatus').textContent='القطعة المحددة: '+name+($('prShape').hidden?' · مرجع بدون تحرير للشكل':'');}else {$('k3EditStatus').textContent='هذا الجزء مرجعي أو غير قابل لتحرير الشكل.';$('prShapeJump').hidden=true;}}else {$('prShapeJump').hidden=true;$('k3EditStatus').textContent=pilotOpen&&editing===i?'الوحدة المحددة: '+unitTitle(placed[i],i):'';}});
$('prShapeJump').onclick=()=>{if(!$('prShift').hidden)$('prShift').scrollIntoView({block:'center'});};
$('kpForm').addEventListener('input',()=>{formDirty=true;setError('');announce('');live.textContent='';$('k3EditStatus').textContent='';});
const el=(tag,id,text)=>Object.assign(document.createElement(tag),{id,textContent:text||''});
const fields=$('kpForm').querySelector('.kpFields'), sideLabel=el('label','kpCornerSideLabel','اتجاه رجل L'), side=el('select','kpCornerSide');
side.append(new Option('شمال · بداية الحيطة','left'),new Option('يمين · نهاية الحيطة','right'),new Option('توزيع قديم بدون تثبيت','legacy'));sideLabel.append(side);
const flip=el('button','kpCornerFlip','اقلب اتجاه الركن');flip.type='button';sideLabel.append(flip);fields.append(sideLabel);
const backLabel=el('label','kpBackLabel'),backField=el('input','kpBack');backField.type='checkbox';backLabel.append(backField,' ظهر ٨ مم في الرسم والحصر');fields.append(backLabel);
const depthHint=el('p','kpDepthHint');depthHint.className='muted';fields.after(depthHint);
const catalogBar=el('div','kpDragCatalog'), catalogCaption=el('p','kpDragCaption','اسحب كارت للمسقط، أو اختاره واضغط على الحيطة.');catalogBar.append(catalogCaption);$('kpForm').before(catalogBar);
const layoutStatus=el('div','kpLayoutWarnings'), live=el('p','kpDragStatus');for(const n of [layoutStatus,live])n.setAttribute('role','status');
function optionsUI(u){const t=$('kpType').value,legacy=u?.t==='cornerL'&&!u.cornerSide;sideLabel.hidden=t!=='cornerL';side.disabled=!!u?.cornerSide;side.lastChild.hidden=!legacy;side.value=legacy?'legacy':u?.cornerSide||'right';backLabel.hidden=!['single','double','drawer','drawer3','sink','cooktop','wall','top','cornerL','fridge'].includes(t)||(t==='fridge'&&u?.label==='DM10');backField.checked=u?(u.back??geom.back(u)):geom.back({t,legacyLayout:false});depthUI();}
function depthUI(){const t=$('kpType').value,d=read('kpDepth');depthHint.textContent=t==='fridge'?`عمق غلاف الثلاجة ${fmt(d)} مم؛ راجع عمق الجهاز والخلوص والتهوية مع الموديل الفعلي. الظهر الاختياري للخزانة فوق الجهاز فقط.`:t==='cornerL'?`عمق الرجلين ${fmt(d)} مم؛ خط وش السفلي القياسي 580 مم. لا تستخدم القطع التجريبية للقص.`:t==='sink'?'ظهر الحوض اختياري: خليه مفتوح للسباكة لو محتاج.':t==='top'||t==='wall'?`عمق الوحدة ${fmt(d)} مم؛ العمق القياسي للعلوي وفوق العلوي 330 مم.`:'';}
function cornerAnchor(){if(editing>=0&&placed[editing]?.t==='cornerL')return;const g=roomState().room;if(g.error||$('kpType').value!=='cornerL'||side.value==='legacy')return;const w=walls(g)[+$('kpWall').value];if(w)$('kpOffset').value=Number((side.value==='right'?Math.max(0,w.len-read('kpWidth')):0).toFixed(2));}
side.addEventListener('change',cornerAnchor);flip.onclick=()=>{if(editing>=0){dragSelection=editing;action('flip',plan);}else{side.value=side.value==='right'?'left':'right';side.dispatchEvent(new Event('input',{bubbles:true}));cornerAnchor();}};$('kpDepth').addEventListener('input',depthUI);
const feedback=document.createElement('p');feedback.id='kpSuccess';feedback.setAttribute('role','status');$('kpError').after(feedback);
$('dmPilotClose').onclick=()=>{const close=()=>{pilotClose();edit(-1);render();};if(formDirty)ask('تسيب تعديل الوحدة الحالية من غير حفظ؟',close);else close();};
window.kitchenPreview3D.setMove((i,part,mode)=>{if(readOnly)return null;const u=placed[i],g=roomState().room,w=!g.error&&walls(g)[u?.wall];if(!u||!w)return null;if(mode==='part'){const p=part&&window.kitchenPreview3D.inventory().find(p=>p.unit===i&&p.name===part&&p.editSize);if(!p)return null;return {origin:[p.x0+p.dx/2,p.y0+p.dy,p.z0+p.dz/2],bounds:Array.from({length:8},(_,j)=>[p.x0+(j&1?p.dx:0),p.y0+(j&2?p.dy:0),p.z0+(j&4?p.dz:0)]),axes:[{key:0,dir:[w.ux,0,-w.uy],label:'X',color:'#ab3b2b'},{key:1,dir:[w.nx,0,-w.ny],label:'Z',color:'#20579c'},{key:2,dir:[0,1,0],label:'Y',color:'#306448'}].map(a=>({...a,part}))};}const boxes=blocks(u,w),q=Object.fromEntries(['x0','y0','x1','y1','z0','z1'].map(k=>[k,(k.endsWith('0')?Math.min:Math.max)(...boxes.map(b=>b[k]))])),resize=mode==='resize',right=u.t==='cornerL'&&u.cornerSide==='right',axes=resize?(dmCorner(u.t)?[]:[{key:'w',dir:[w.ux*(right?-1:1),0,-w.uy*(right?-1:1)],label:'W',color:'#974516'},{key:'h',dir:[0,1,0],label:'H',color:'#27634d'}]):[{key:'o',dir:[w.ux,0,-w.uy],label:'X',color:'#ab3b2b'},{key:'inset',dir:[w.nx,0,-w.ny],label:'Z',color:'#20579c'},...(!u.stack?[{key:'b',dir:[0,1,0],label:'Y',color:'#306448'}]:[])];return {origin:[(q.x0+q.x1)/2,q.z1,-(q.y0+q.y1)/2],bounds:Array.from({length:8},(_,j)=>[j&1?q.x1:q.x0,j&2?q.z1:q.z0,-(j&4?q.y1:q.y0)]),axes};},(i,key,delta,commit,part)=>{const u=placed[i],{room:g,shape}=roomState();const body=key==='body-o';if(body)key='o';if(readOnly||!u||(!body&&i!==editing)||formDirty||g.error||shape==='custom'||bound!==signature(g))return {error:'احفظ تعديلات الوحدة أو الغِها قبل السحب.'};if(part){const result=window.kitchenPartReview.shiftApply(part,{axis:key,delta},commit);if(commit&&!result.error)$('k3EditStatus').textContent='تم تحريك القطعة فقط. راجع الخلوص والتداخل؛ احفظ التوزيع JSON.';return result;}let next={...u,[key]:grid(u[key]+delta)};if(key==='o')next.o=snapSide(next,g,i,next.o);if(key==='w')next=sizeAlong(u,g,i,next.w);if(key==='h')next=resizeHeight(u,next.h);const error=dragError(next,g,i);const ws=walls(g),q2=assist.measure(next,placed,ws,blocks,i);const message=`بداية ${fmt(next.o)} · نهاية ${fmt(next.o+next.w)} مم`+(q2?` · فراغ ${fmt(q2.before)} مم قبل الوحدة`:'');const bounds=blocks(next,ws[next.wall]);if(commit&&!error){if(body){apply(next,i,g);return {error,message,bounds};}placed[i]=next;if(next.t==='top')recentTop=[next.w,next.d,next.h,next.b];edit(i);$('prShapeJump').hidden=true;$('k3EditStatus').textContent=message+' · احفظ المشروع للاحتفاظ بالتعديل.';}return {error,message,bounds};});$('dmPilotPick').onclick=()=>{const v=$('dmPilotList').value;if(v!=='')pilotStart(+v);};$('k3Panel').addEventListener('toggle',()=>{if(!$('k3Panel').open&&pilotOpen){pilotClose();edit(-1);render();}});
const checkedFields=['kpType','kpWall','kpOffset','kpInset','kpCornerSide',...ids,'khTotal','khPlinth','khTop','drRunner','drLength','drMode'];
function setError(s,id){$('kpError').textContent=s;for(const k of checkedFields){const f=$(k),p=$(k+'Error');if(p)p.hidden=true;if(f.getAttribute('aria-invalid')==='true')f.removeAttribute('aria-invalid');}if(!id||!s)return;const f=$(id);if(!f)return;let p=$(id+'Error');if(!p){p=document.createElement('span');p.id=id+'Error';p.className='kFieldError';f.after(p);f.setAttribute('aria-describedby',[f.getAttribute('aria-describedby'),p.id].filter(Boolean).join(' '));}p.textContent=s;p.hidden=false;f.setAttribute('aria-invalid','true');f.focus({preventScroll:true});(p.parentElement||f).scrollIntoView({block:'center',inline:'nearest'});}
function fieldFor(msg){if(/رجل الركن تحتاج/.test(msg))return 'kpCornerSide';if(/الدرج|الأدراج/.test(msg))return 'drMode';if(/السقف/.test(msg))return 'kpBottom';if(/إجمالي الارتفاع/.test(msg))return 'khTotal';if(/عرض/.test(msg))return 'kpWidth';if(/نهاية|تداخل/.test(msg))return 'kpOffset';if(/خارج|تخرج/.test(msg))return 'kpInset';if(/عمق/.test(msg))return 'kpDepth';return 'kpType';}

function signature(g){return JSON.stringify([g.p,g.h]);}
const walls=geom.walls;
const wallList=g=>walls(g).map((w,i)=>({value:i,label:'حيطة '+(i+1)+' · '+fmt(w.len)+' مم'}));
const blocks=(u,w)=>geom.footprint(u).map(([x,y,W,D])=>block(u,w,x,y,x+W,y+D));
function block(u,w,x0,y0,x1,y1){
 const p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>({x:w.a.x+w.ux*(u.o+x)+w.nx*(u.inset+y),y:w.a.y+w.uy*(u.o+x)+w.ny*(u.inset+y)}));
 return {x0:Math.min(...p.map(a=>a.x)),x1:Math.max(...p.map(a=>a.x)),y0:Math.min(...p.map(a=>a.y)),y1:Math.max(...p.map(a=>a.y)),z0:u.stack?0:u.b,z1:u.stack?.total??u.b+u.h};
}
function inside(x,y,p){let hit=false;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(a.x===b.x&&Math.abs(x-a.x)<EPS&&y>=Math.min(a.y,b.y)-EPS&&y<=Math.max(a.y,b.y)+EPS||a.y===b.y&&Math.abs(y-a.y)<EPS&&x>=Math.min(a.x,b.x)-EPS&&x<=Math.max(a.x,b.x)+EPS)return true;if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;}
const overlaps=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>EPS;
function fits(q,g){
 if(![[q.x0,q.y0],[q.x0,q.y1],[q.x1,q.y0],[q.x1,q.y1],[(q.x0+q.x1)/2,(q.y0+q.y1)/2]].every(([x,y])=>inside(x,y,g.p)))return false;
 // A notch can cut through a cabinet without covering any of its four corners.
 return !walls(g).some(({a,b})=>a.x===b.x?a.x>q.x0+EPS&&a.x<q.x1-EPS&&overlaps(q.y0,q.y1,Math.min(a.y,b.y),Math.max(a.y,b.y)):a.y>q.y0+EPS&&a.y<q.y1-EPS&&overlaps(q.x0,q.x1,Math.min(a.x,b.x),Math.max(a.x,b.x)));
}
const dg=window.drawerGeometry;
let drSource=null;
const drRead=()=>{const mode=$('drMode').value;return {runner:$('drRunner').value,length:$('drLength').value===''?null:+$('drLength').value,mode,...(mode==='source'&&drSource?{heights:[...drSource.heights],offsets:[...drSource.offsets]}:mode==='custom'?{heights:[...$('drHeights').querySelectorAll('input')].map(e=>e.value.trim()===''?null:+e.value)}:{})};};
function drHint(){const t=$('kpType').value,q=drRead(),H=read('kpHeight'),W=read('kpWidth'),T=read('kbT'),D=read('kpDepth'),n=dg.count(t);if(!n)return;const valid=dg.valid({t,h:H,label:placed[editing]?.label,drawer:q,stock:placed[editing]?.stock||pendingStock});const prior=placed[editing],rf=prior?.t===t?refs(prior):null;const f=dg.fronts({t,h:H,w:W,label:prior?.label,drawer:q,stock:prior?.stock||pendingStock},T,rf?.h===H?rf.faceH:undefined);$('drFit').textContent=!valid?'الارتفاعات المدخلة لا تتسع مع الخلوص، أو فيها قيمة ناقصة. التعديل لن يُحفظ.':f.length?'الواجهات من أسفل لأعلى: '+f.map(x=>fmt(x.h)).join(' / ')+' مم × عرض '+fmt(f[0].w)+' مم.':'راجع مقاسات جسم الوحدة.';const pending={t,w:W,d:D,h:H,drawer:q,label:prior?.label,...(prior?.t===t?{outline:prior.outline,opening:prior.opening,partShift:prior.partShift}:{}),...(!backLabel.hidden?{back:backField.checked}:{})};const fit=dg.review(pending,T);$('drRunnerHint').textContent=drawerReviewText(fit);$('drRunnerHint').dataset.drawerFit=fit?.state||'unavailable';}
function drFields(d){const t=$('kpType').value,n=dg.count(t);$('drFields').hidden=!n;drSource=d?.mode==='source'?d:null;$('drMode').querySelector('[value=source]').hidden=!drSource;$('drMode').value=d?.mode||'auto';$('drRunner').value=d?.runner||'';$('drLength').value=d?.length||'';drInputs(d?.heights);}
function drInputs(heights){const div=$('drHeights');div.replaceChildren();const t=$('kpType').value,n=dg.count(t),mode=$('drMode').value;div.hidden=mode!=='custom';if(n&&mode==='custom'){const prev=placed[editing],T=read('kbT'),H=read('kpHeight');const start=heights||drSource?.heights||dg.fronts({...prev,t,h:H,w:read('kpWidth'),drawer:undefined},T,prev?.h===H?refs(prev)?.faceH:undefined).map(x=>Math.floor(x.h*100)/100);for(let i=0;i<n;i++){const l=document.createElement('label'),v=document.createElement('input');l.textContent='ارتفاع واجهة '+(i+1)+' مم';v.type='number';v.step='any';v.min='0.01';v.value=start[i]??'';v.addEventListener('input',drHint);l.append(v);div.append(l);}}drHint();}
$('drMode').onchange=()=>drInputs();for(const id of ['drRunner','drLength','kpWidth','kpDepth','kpHeight','khTotal','khTop','khPlinth','khMode','kbT','kpBack'])$(id).addEventListener('input',()=>queueMicrotask(drHint));
const standardBases=['single','double','drawer','drawer3','sink','cooktop'];
const validStack=k=>k&&[k.total,k.plinth,k.top].every(Number.isFinite)&&k.plinth>=0&&k.top>=0&&k.total>k.plinth+k.top;
function heightUI(){if(dmCorner($('kpType').value)){$('khModeLabel').hidden=$('khFields').hidden=true;$('kpHeight').readOnly=true;$('kpBottom').readOnly=false;return;}const enabled=standardBases.includes($('kpType').value),active=enabled&&$('khMode').value==='installed';$('khModeLabel').hidden=!enabled;$('khFields').hidden=!active;for(const id of ['khTotal','khPlinth','khTop'])$(id).disabled=!active;$('kpHeight').readOnly=$('kpBottom').readOnly=active;if(!active)return;const k=stackInput();$('kpHeight').value=validStack(k)?k.total-k.plinth-k.top:'';$('kpBottom').value=validStack(k)?k.plinth:'';const note=$('khNote');if(validStack(k)){const formula=document.createElement('bdi');formula.dir='ltr';formula.textContent=fmt(k.total)+' − '+fmt(k.plinth)+' − '+fmt(k.top)+' = '+fmt(k.total-k.plinth-k.top);note.replaceChildren('ارتفاع جسم الوحدة: ',formula,' مم. سطح العمل ليس ضمن حصر الألواح.');}else note.textContent='الإجمالي لازم يكون أكبر من النعلة وسماكة السطح معًا.';}
const stackInput=()=>({total:read('khTotal'),plinth:read('khPlinth'),top:read('khTop')});
for(const id of ['khTotal','khPlinth','khTop','khMode'])$(id).addEventListener('input',()=>{if(id==='khMode'&&$(id).value==='carcass'){const u=placed[editing],d=defaults[$('kpType').value];$('kpHeight').value=u?.t===$('kpType').value?u.h:d[2];$('kpBottom').value=u?.t===$('kpType').value?u.b:d[3];}heightUI();});
function check(u,g,others=placed,skip=editing,{site=true}={}){
 const ws=walls(g),w=ws[u.wall];if(!w||!Object.hasOwn(names,u.t)||!Number.isInteger(u.wall)||![u.o,u.w,u.d,u.h,u.b,u.inset].every(Number.isFinite)||u.o<0||u.b<0||u.inset<0||Math.min(u.w,u.d,u.h)<=0)return 'راجع البيانات. العرض والعمق والارتفاع أكبر من صفر.';
 if(appliance.namespace(u)&&!appliance.valid(u,ws.length))return 'غلاف الجهاز غير صالح؛ لا تضف تفاصيل ألواح أو إكسسوارات.';
 if(dmCorner(u.t)&&(u.w<950||u.w>1150||u.d!==598||u.h!==760||u.wall!==(u.t==='dmLeft'?3:1)||u.label!==(u.t==='dmLeft'?'DM03':'DM04')||g.W!==3340||g.L!==3794||g.h!==2780||JSON.stringify(g.p)!==JSON.stringify([{x:0,y:0},{x:3340,y:0},{x:3340,y:3794},{x:0,y:3794}])))return 'ركن الدمام: الطول الكلي للتجربة من ٩٥٠ إلى ١١٥٠ مم، والعمق والارتفاع والحيطة والاتجاه ثابتة.';
 if((u.stock&&(!st.clean(u.stock)||u.stock.t!==u.t))||(u.t==='customStock'&&!u.stock?.parts?.length))return 'بيانات وحدة الستوك أو قطعها غير صالحة.';
 if(u.t==='customStock'&&u.stock.parts.some(p=>!st.acceptable(p,u)))return 'بعض مواضع القطع تخرج عن جسم الوحدة؛ كبّر الغلاف أو عدّل مواضعها من المكتبة.';
 if(!dg.valid(u))return 'راجع ارتفاعات واجهات الأدراج والخلوص داخل جسم الوحدة.';
 if(u.o+u.w>w.len+EPS)return 'الوحدة تتخطى نهاية الحيطة المختارة.';
 if(u.stack!==undefined&&(!standardBases.includes(u.t)||!validStack(u.stack)||Math.abs(u.b-u.stack.plinth)>EPS||Math.abs(u.h-(u.stack.total-u.stack.plinth-u.stack.top))>EPS))return 'راجع إجمالي الارتفاع والنعلة وسماكة السطح.';
 if((u.stack?.total??u.b+u.h)>g.h+EPS)return 'الوحدة أعلى من سقف الغرفة.';
 if(u.w<120||u.h<120||u.d<60)return 'مقاس الوحدة أصغر من نطاق نموذج الألواح.';
 if(u.t==='cornerL'&&u.w<=u.d)return 'عرض ركن L لازم يكون أكبر من عمق الرجل.';
 if(u.cornerSide!==undefined&&(u.t!=='cornerL'||!['left','right'].includes(u.cornerSide)||!geom.mount(u,ws)?.valid))return 'رجل الركن تحتاج الحيطة المجاورة بزاوية داخلية ٩٠° وطول كافٍ.';
 if(u.back!==undefined&&typeof u.back!=='boolean')return 'اختيار الظهر غير صالح.';
 const q=blocks(u,w);if(q.some(box=>!fits(box,g)))return 'الوحدة بتدخل في الشطرة أو بتخرج عن حدود الغرفة.';
 if(site&&g.site?.length&&window.MihwarSite){const marks=window.MihwarSite.marks({room:{p:g.p,h:g.h},features:g.site}).filter(m=>['door','window','column','obstacle','plumbing'].includes(m.t));for(const b of q){const hits=window.MihwarSite.hits(marks,b);if(hits.length)return 'الوحدة بتتعارض مع '+hits[0].label+' على حيطة '+(hits[0].wall+1)+'.';}}
 const hit=others.findIndex((a,i)=>i!==skip&&ws[a.wall]&&blocks(a,ws[a.wall]).some(p=>q.some(b=>overlaps(b.x0,b.x1,p.x0,p.x1)&&overlaps(b.y0,b.y1,p.y0,p.y1)&&overlaps(b.z0,b.z1,p.z0,p.z1))));
 return hit<0?'':'الوحدة بتتداخل مع الوحدة رقم '+(hit+1)+'.';
}
const color=t=>appliance.is({t})?['#d8e5ef','#315d78','5 3']:t==='dmLeft'?['#a9c4de','#345679','none']:t==='dmRight'?['#dab8a2','#754d3b','none']:t==='wall'?['#d7eaf4','#25628b','7 4']:t==='top'?['#efe0f7','#725184','2 3']:categories[t]==='kitchen'?['#cde9db','#28664e','none']:['#f1e0c8','#865d2d','none'];
function node(svg,n,o,txt){const el=document.createElementNS('http://www.w3.org/2000/svg',n);for(const [k,v] of Object.entries(o))el.setAttribute(k,v);if(txt!=null)el.textContent=txt;svg.append(el);return el;}
const text=(svg,x,y,label,extra={})=>node(svg,'text',{x,y,fill:'#342b24','font-size':11,'text-anchor':'middle','paint-order':'stroke','stroke':'#fffdf9','stroke-width':2,'pointer-events':'none',...extra},label);
const plan=$('kpPlan'), elevation=$('kpElevation'), drawing=new Map();for(const svg of [plan,elevation])svg.style.touchAction='none';
let gesture=null,dragSelection=-1,armed=null,command=null,pinching=false,measureLock=false;
const signal=(name,detail)=>document.dispatchEvent(new CustomEvent('kitchen-'+name,{detail}));
const undoBtn=el('button','kpUndo','تراجع عن آخر تعديل');undoBtn.type='button';
const grid=n=>Math.round(n/10)*10;
const isUpper=u=>u.t==='wall'||u.t==='top';
const hasBase=(u)=>!appliance.is(u)&&!isUpper(u)&&!['fridge','pantry','oven'].includes(u.t);
const summary=u=>`حيطة ${u.wall+1} · بداية ${fmt(u.o)} مم · عرض ${fmt(u.w)} مم · ارتفاع ${fmt(u.h)} مم · عن الأرض ${fmt(u.b)} مم · بُعد عن الحيطة ${fmt(u.inset)} مم`+(u.stack?` · الإجمالي ${fmt(u.stack.total)} مم`:'');
function applianceSitePanel(g,ws,site,marks,previous){
 const review=window.MihwarKitchenApplianceReview,items=placed.flatMap((u,i)=>appliance.is(u)?[{u,i}]:[]);
 if(!review||!items.length)return;
 const panel=el('details','kApplianceSiteReview'),head=el('summary','',`مراجعة موقع الأجهزة (${items.length})`),selector=el('select','kApplianceSiteUnit'),label=el('label','','الجهاز '),body=el('div','kApplianceSiteData');
 selector.setAttribute('aria-label','اختر الجهاز للمراجعة');for(const {u,i} of items)selector.append(new Option(`${appliance.labels[u.t]} · و${i+1}`,String(i)));
 if(items.some(({i})=>String(i)===previous.value))selector.value=previous.value;panel.open=previous.open;
 const out=(text,kind)=>{const p=el('p','',text);if(kind)p.dataset.applianceEvidence=kind;body.append(p);};
 const record=m=>`${m.id} · ${m.label} · حيطة ${m.wall+1}`;
 function detail(){body.replaceChildren();const u=placed[+selector.value],q=review.compare(u,{wall:ws[u.wall],ceiling:g.h,marks,boxes:blocks(u,ws[u.wall]),site});if(!q){out('بيانات الموقع أو غلاف الجهاز مش متاحة للمقارنة.','unavailable');return;}
  out(`على حيطة ${u.wall+1}: من ${fmt(q.start)} إلى ${fmt(q.end)} مم، ومنسوب من ${fmt(q.bottom)} إلى ${fmt(q.top)} مم. بعد الغلاف عن الحيطة ${fmt(q.rear)} مم، والمتبقي إلى السقف ${fmt(q.ceilingRemainder)} مم. دي مسافات من الرسم، مش خلوص تركيب.`, 'geometry');
  if(!q.hasSite)out('لا توجد سجلات موقع في البلان ده لمقارنة العوائق أو الخدمات.','no-records');
  else{
   if(q.obstructions.length){out('تداخل هندسي مع عناصر موقع مسجلة:','obstruction');const list=el('ul','');for(const m of q.obstructions)list.append(el('li','',record(m)+(m.opening?' · الغلاف يصل إلى حد الفتحة؛ الفتح نفسه غير ممثل':' · حجم مسجل يتقاطع مع الغلاف')));body.append(list);}
   else out('لم يظهر تداخل مع حدود العوائق المسجلة. ده لا يؤكد خلوص فتح الأبواب أو التركيب.','no-obstruction');
   if(q.relevantService.length){out('سجلات خدمات في امتداد الجهاز أو بتتقاطع مع غلافه، من غير اعتماد لأي توصيلة:','services');const list=el('ul','');for(const {mark,touches} of q.relevantService)list.append(el('li','',record(mark)+(touches?' · حدود السجل تتقاطع مع الغلاف':' · في نفس مدى العرض، من غير تقاطع حجمي')));body.append(list);}
   else out('مفيش سجل فيشة أو سباكة في مدى مراجعة الغلاف. ده مش دليل على عدم وجود خدمة في الواقع.','no-service');
   if(q.otherSameWall)out(`سجلات خدمات أخرى على نفس الحيطة خارج مدى العرض: ${q.otherSameWall}.`,'other-services');
   if(q.noSocketRecorded)out('رفع المقاس سجّل الحيطة دي «بدون كهرباء». ده وصف للسجل، مش فحص لدائرة كهرباء.','declared-no-socket');
  }
  out(q.required+' السجلات لا تثبت جاهزية التركيب أو صلاحية أي وصلة.','model-required');
 }
 selector.onchange=detail;label.append(selector);panel.append(head,label,body);detail();layoutStatus.append(panel);
}
function drawerReviewText(d){
 if(!d||d.state==='unavailable')return 'مقاس الجسم غير كافٍ لحساب الفراغ الأفقي. لا يوجد حصر لصندوق الدرج أو المجرى.';
 if(d.state==='custom-cavity')return 'الجسم أو الواجهات فيها لوح متعدل أو متحرك. المراجعة المستطيلة لا تنطبق؛ مقاس الصندوق والمجرى لسه مش معتمد.';
 const depth=`عمق الجسم النافع في المعاينة ${fmt(d.depth)} مم${d.rear?' بعد حافة الظهر':''}.`;
 const length=d.length===null?' طول المجرى غير محدد.':d.length>d.depth+EPS?` المجرى ${fmt(d.length)} مم أطول من العمق النافع بـ ${fmt(d.length-d.depth)} مم.`:` طول المجرى المدخل ${fmt(d.length)} مم داخل العمق المرسوم.`;
 const width=d.outer===null?' نوع المجرى غير محدد.':d.outer<=0?` مفيش عرض متبقّي بعد خلوص ${fmt(d.clearance)} مم لكل جنب.`:` بعد خلوص الورشة ${fmt(d.clearance)} مم لكل جنب، العرض الاسمي لجسم الدرج ${fmt(d.outer)} مم.`;
 return depth+length+width+' مراجعة أفقية، مش اعتماد للتركيب أو القص. الصندوق والقاع والمجاري خارج الحصر.';
}
function drawerPanel(wasOpen){
 const items=placed.flatMap((u,i)=>{const q=dg.review(u,read('kbT'));return q?[{q,i}]:[];});if(!items.length)return;
 const panel=el('details','kDrawerReview'),head=el('summary','',`مراجعة جسم الأدراج والمجاري (${items.length})`),list=el('ul','');panel.open=wasOpen;
 for(const {q,i} of items){const li=el('li','',`و${i+1} · ${drawerReviewText(q)}`);li.dataset.drawerUnit=i+1;li.dataset.drawerFit=q.state;list.append(li);}
 panel.append(head,list);layoutStatus.append(panel);
}
function worktopPanel(g,wasOpen){
 const rows=placed.flatMap((u,i)=>{const p=geom.worktopPreview(u,read('kbT'),g.h);return p&&(p.entered||['sink','cooktop'].includes(u.t)||p.state!=='surface')?[{u,i,p}]:[];});
 if(!rows.length)return;
 const detail=el('details','kWorktopReview'),head=el('summary','',`مراجعة السطح والحوض والمسطح (${rows.length})`),list=el('ul','');detail.open=wasOpen;
 for(const {u,i,p} of rows){const li=el('li','');li.dataset.worktopUnit=i+1;li.dataset.worktopState=p.state;li.dataset.worktopFitting=p.fitting;
  const src=p.entered?'من السماكة اللي دخلتها':'قيمة قديمة للعرض فقط',msg=p.state==='off'?'السماكة المدخلة صفر أو أقل من حد العرض؛ مفيش سطح أو جهاز مُمثّل.':p.state==='above-room'?'السطح لم يظهر لأن أعلى مقاسه يتجاوز سقف البلان.':`سطح ظاهر بسماكة ${fmt(p.thick)} مم (${src})، وأعلاه ${fmt(p.surfaceTop)} مم من الأرض.`;
  const fitting={none:'', 'approximate-sink':' شكل الحوض وفتحة السطح تقريبيين، مش مقاس فتح أو قص.', 'approximate-cooktop':' شكل المسطح تقريبي، من غير فتحة قص أو توصيلة.', 'not-modeled-at-size':' شكل الحوض التقريبي مش مُمثّل في المساحة دي. السطح ظاهر من غير فتحة.', 'outside-preview-room':` شكل ${u.t==='sink'?'الحوض':'المسطح'} مش ظاهر لأنه يتخطى سقف البلان. السطح ظاهر من غير فتحة.`}[p.fitting];
  li.textContent=`و${i+1} · ${names[u.t]}: ${msg}${fitting}`;list.append(li);
 }
 detail.append(head,list,el('p','','المعاينة دي منفصلة عن حصر الألواح وملف STEP التمثيلي. راجع مقاس الحوض أو المسطح وطريقة تركيبه بعد اختيار الموديل الفعلي.'));layoutStatus.append(detail);
}
function layoutWarnings(g){
 const prior=$('kApplianceSiteReview'),previous={open:prior?.open===true,value:$('kApplianceSiteUnit')?.value},wasTopOpen=$('kWorktopReview')?.open===true,wasDrawerOpen=$('kDrawerReview')?.open===true;
 layoutStatus.replaceChildren();if(!g||!placed.length||bound!==signature(g))return;
 const ws=walls(g),messages=[],site=window.MihwarSite,marks=g.site?.length&&site?site.marks({room:{p:g.p,h:g.h},features:g.site}):[];
 applianceSitePanel(g,ws,site,marks,previous);worktopPanel(g,wasTopOpen);drawerPanel(wasDrawerOpen);
 if(site&&marks.length){for(const [i,u] of placed.entries()){if(appliance.is(u))continue;const found=new Set(blocks(u,ws[u.wall]).flatMap(b=>site.hits(marks,b)));for(const m of found)messages.push(`وحدة ${i+1}: ${site.warn(m)}`);}}
 for(const [i,u] of placed.entries()){
  const m=geom.mount(u,ws);
  if(u.t==='cornerL'&&!u.cornerSide)messages.push(`وحدة ${i+1}: ركن L قديم بدون اتجاه مثبت. اختار الاتجاه من خصائصه لتوصيل الرجل بالحيطة الصحيحة.`);
  if(u.t==='cornerL'&&u.d!==580)messages.push(`وحدة ${i+1}: عمق الركن ${fmt(u.d)} مم، مختلف عن خط وش السفلي القياسي 580 مم.`);
  if(m&&(m.gap>EPS||u.inset>EPS))messages.push(`وحدة ${i+1}: ركن L، الفراغ لنهاية الحيطة ${fmt(m.gap)} مم، والبُعد عن الحيطة ${fmt(u.inset)} مم.`);
  if(isUpper(u)&&u.inset>EPS)messages.push(`وحدة ${i+1}: العلوي يبعد ${fmt(u.inset)} مم عن الحيطة.`);
  if(isUpper(u)&&!placed.some(v=>v.wall===u.wall&&(u.t==='top'?v.t==='wall':hasBase(v))&&overlaps(u.o,u.o+u.w,v.o,v.o+v.w)))messages.push(`وحدة ${i+1}: لا توجد ${u.t==='top'?'وحدة علوية':'وحدة سفلية'} تحتها على نفس الحيطة.`);
 }
 ws.forEach((w,i)=>{
  for(const group of ['base','upper','top']){
   const x=placed.flatMap((u,j)=>{if(appliance.is(u))return [];const m=geom.mount(u,ws),main=(u.t==='top'?'top':u.t==='wall'?'upper':'base')===group&&u.wall===i?[{start:u.o,end:u.o+u.w,j}]:[],leg=group==='base'&&m?.other===i&&m.gap<2&&u.inset<2?[{start:m.right?0:w.len-u.w,end:m.right?u.w:w.len,j}]:[];return [...main,...leg];}).sort((a,b)=>a.start-b.start);
   if(!x.length)continue;
   const label=group==='base'?'سفلي وطويل':group==='upper'?'علوي':'فوق علوي';
   let edge=0,prior=null;for(const v of x){if(v.start-edge>EPS)messages.push(`حيطة ${i+1} (${label}): فراغ ${fmt(v.start-edge)} مم ${prior===null?'من بداية الحيطة لحد وحدة':'بين وحدة '+(prior+1)+' ووحدة'} ${v.j+1}.`);if(v.end>edge){edge=v.end;prior=v.j;}}
   if(w.len-edge>EPS)messages.push(`حيطة ${i+1} (${label}): فراغ ${fmt(w.len-edge)} مم بعد وحدة ${prior+1} حتى نهاية الحيطة.`);
  }
 });
 if(messages.length){const details=el('details','kpWarningsDetails'),heading=el('summary','kpWarningsSummary',`تنبيهات التوزيع (${messages.length})`),ul=el('ul','kpWarningsList');for(const m of messages)ul.append(el('li','',m));details.append(heading,ul);layoutStatus.append(details);}
}
function paint(g,current){
 plan.replaceChildren();elevation.replaceChildren();drawing.clear();if(g.error)return;
 const ws=walls(g),w=ws[current];if(!w)return;
 const s=Math.min(352/g.W,202/g.L),x=(420-g.W*s)/2,y=(280-g.L*s)/2;
 const X=a=>x+(a-g.x)*s,Y=b=>y+(g.L-b+g.y)*s;
 const r=Math.min(350/w.len,184/g.h),ex=(420-w.len*r)/2,ey=(249+g.h*r)/2;
 const rect=(svg,{x,y,w,h},attrs={})=>node(svg,'rect',{x,y,width:w,height:h,...attrs});
 const drawPlan=q=>({x:X(q.x0),y:Y(q.y1),w:(q.x1-q.x0)*s,h:(q.y1-q.y0)*s});
 const drawElev=(o,w,u)=>({x:ex+o*r,y:ey-(u.b+u.h)*r,w:w*r,h:u.h*r});
 drawing.set(plan,{g,ws,current,world:({x:a,y:b})=>({x:g.x+(a-x)/s,y:g.L+g.y-(b-y)/s}),project:u=>blocks(u,ws[u.wall]).map(drawPlan),scale:s,guide:(u,s)=>{const w=ws[u.wall],a=w.a.x+w.ux*s,b=w.a.y+w.uy*s;return [X(a),Y(b),X(a+w.nx*Math.max(u.d,u.t==='cornerL'?u.w:0)),Y(b+w.ny*Math.max(u.d,u.t==='cornerL'?u.w:0))];}});
 drawing.set(elevation,{g,ws,current,world:({x:a,y:b})=>({x:(a-ex)/r,y:(ey-b)/r}),project:u=>[drawElev(u.o,u.w,u)],scale:r,guide:(u,o)=>[ex+o*r,ey+4,ex+o*r,ey-(u.b+u.h)*r-8]});
 node(plan,'polygon',{points:g.p.map(a=>X(a.x)+','+Y(a.y)).join(' '),fill:'#f3eadd',stroke:'#967b62','stroke-width':2});
 ws.forEach(({a,b,nx,ny},i)=>{
  node(plan,'line',{x1:X(a.x),y1:Y(a.y),x2:X(b.x),y2:Y(b.y),stroke:i===current?'#824316':'#967b62','stroke-width':i===current?3:2,'data-wall':i,'aria-label':'حيطة '+(i+1)});
  text(plan,(X(a.x)+X(b.x))/2-nx*12,(Y(a.y)+Y(b.y))/2+ny*12,'ح'+(i+1),{fill:'#574126'});
  const ax=X(a.x)-Math.sign(a.x-g.x-g.W/2)*-12,ay=Y(a.y)+Math.sign(a.y-g.y-g.L/2)*-12;
  node(plan,'circle',{cx:ax,cy:ay,r:8,fill:'#725135'});text(plan,ax,ay+3,'ر'+(i+1),{fill:'#fff','stroke-width':0,'font-size':8});
 });
 rect(elevation,{x:ex,y:ey-g.h*r,w:w.len*r,h:g.h*r},{fill:'#f3eadd',stroke:'#967b62','stroke-width':2});
 if(g.site?.length&&window.MihwarSite)for(const f of window.MihwarSite.marks({room:{p:g.p,h:g.h},features:g.site})){
  if(!f.p)continue;const color=f.color||'#b57b52',base={stroke:color,'stroke-width':1.8,'pointer-events':'none','data-kitchen-site':f.t};const line=f.p.map(q=>[X(q.x),Y(q.y)].join(',')).join(' ');
  node(plan,f.opening?'polyline':'polygon',{...base,points:line,fill:f.opening?'none':color,'fill-opacity':.24,...(f.opening?{'stroke-width':4}:{})});
  if(f.wall===current)rect(elevation,{x:ex+f.offset*r,y:ey-f.top*r,w:f.width*r,h:(f.top-f.bottom)*r},{...base,fill:color,'fill-opacity':.20,...(f.inset?{'stroke-dasharray':'3 2'}:{})});
 }

 text(elevation,210,Math.max(13,ey-g.h*r-10),'حيطة '+(current+1)+' · '+fmt(w.len)+' مم');
 dimension(elevation,ex,ey+14,ex+w.len*r,ey+14,fmt(w.len)+' مم');
 const scaleLength=w.len>=1500?500:100;dimension(elevation,ex,ey+29,ex+scaleLength*r,ey+29,scaleLength+' مم');
 function dimension(svg,a,b,c,d,label){const st={stroke:'#63716b','stroke-width':.75,'pointer-events':'none'};node(svg,'line',{x1:a,y1:b,x2:c,y2:d,...st});for(const x of [a,c])node(svg,'line',{x1:x,y1:b-3,x2:x,y2:d+3,...st});text(svg,(a+c)/2,b-3,label,{fill:'#40534b','font-size':8});}
 const labels=[],handles=[];
 const drawUnit=(svg,u,box,i,{label=true,leg=false}={})=>{
  const [bg,fg,dash]=color(u.t),layer=u.t==='wall'?'upper':u.t==='top'?'top':'base';
  const pick=rect(svg,box,{fill:bg,'fill-opacity':svg===plan&&layer!=='base'?.35:.92,stroke:i===dragSelection?'#056e5a':fg,'stroke-width':i===dragSelection?2.3:1.65,'stroke-dasharray':dash,'data-unit':i+1,'data-layer':layer,...(appliance.is(u)?{'data-appliance-envelope':u.t}:{}),...(leg?{'data-return':'true'}:{}),tabindex:readOnly?-1:0,role:'button','aria-label':unitTitle(u,i)+(leg?' · رجل الركن':'')});
  pick.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();pilotStart(i);}};
  if(label)labels.push([svg,box.x+box.w/2,svg===plan?box.y+box.h/2:box.y+Math.min(19,box.h*.43),leg?`و${i+1} · رجل`:svg===elevation?(u.stock?.name||u.label||(appliance.is(u)?appliance.labels[u.t]:({single:'ضلفة',double:'ضلفتين',drawer:'أدراج',drawer3:'٣ أدراج',cornerL:'ركن L',fridge:'ثلاجة',sink:'حوض',wall:'علوي',top:'فوق علوي',pantry:'تخزين',oven:'فرن',cooktop:'مسطح',blind:'ركن أعمى'}[u.t]||names[u.t]))):`و${i+1}`,{fill:fg,'font-size':10}]);
  if(!readOnly&&!leg&&label&&!dmCorner(u.t))handles.push([svg,box,i]);
 };
 if(!pendingMeasured&&bound===signature(g)){
  const ps=window.kitchenPreview3D.inventory();
  [...placed.keys()].sort((a,b)=>placed[a].b-placed[b].b).forEach(i=>{
   const u=placed[i],w=ws[u.wall],layer=u.t==='wall'?'upper':u.t==='top'?'top':'base';if(!layerState[layer])return;
   const m=geom.mount(u,ws);blocks(u,w).forEach((q,j)=>drawUnit(plan,u,drawPlan(q),i,{label:j===0,leg:j>0}));
   ps.filter(p=>p.unit===i&&(p.kind==='front'||u.t==='fridge'&&p.name.includes('Draft_')&&p.kind==='fixture')).forEach(p=>{const f=drawPlan({x0:p.x0,x1:p.x0+p.dx,y0:-p.z0-p.dz,y1:-p.z0});if(f.w>.04&&f.h>.04)rect(plan,f,{fill:'#2c6956',stroke:'#274c43','stroke-width':.45,'pointer-events':'none','data-front':i+1});});
  });
  placed.forEach((u,i)=>{
   const model=elevationData(u,i,current,g,ws,ps);if(!model)return;
   const {start,home,fronts,returnProjection:toe}=model,box=drawElev(start,u.w,u);drawUnit(elevation,u,box,i,{leg:!home});if(i===dragSelection)dimension(elevation,box.x,box.y-7,box.x+box.w,box.y-7,fmt(u.w)+' مم');
   for(const f of fronts){const bounds=drawElev(f.start,f.w,{b:f.b,h:f.h});rect(elevation,bounds,{fill:f.kind==='fixture'?'#526a6c':f.kind==='plinth'?'#6b594a':'#83a99b','fill-opacity':.75,stroke:'#376d60','stroke-width':.75,'pointer-events':'none','data-front':i+1});}
   if(toe)rect(elevation,drawElev(u.o+toe[0],toe[2],u),{fill:'none',stroke:'#79522b','stroke-width':1.35,'stroke-dasharray':'4 3','pointer-events':'none','data-return-projection':i+1});
  });
 }
 // Don't pile labels on nested upper footprints: try offset positions, otherwise leave the unit available via its tooltip/editor.
 const used=new Map();for(const [svg,x,y,label,style] of labels){const seen=used.get(svg)||[];const off=[0,-10,10,-20,20].find(v=>!seen.some(p=>Math.abs(p[0]-x)<18&&Math.abs(p[1]-y-v)<9));if(off===undefined)continue;seen.push([x,y+off]);used.set(svg,seen);text(svg,x,y+off,label,style);}
 for(const [svg,box,i] of handles)if(i===dragSelection||i===editing){const u=placed[i],attrs={'data-handle':'w','data-unit':i+1,fill:'#fff',stroke:'#326552','stroke-width':2,role:'presentation'};
  const wall=ws[u.wall],aligned=svg===plan?{x:box.x+(wall.ux>0?box.w:wall.ux<0?0:box.w/2),y:box.y+(wall.uy>0?0:wall.uy<0?box.h:box.h/2)}:{x:box.x+box.w,y:box.y+box.h/2};
  if(u.t==='cornerL'&&u.cornerSide==='right'){aligned.x=2*box.x+box.w-aligned.x;aligned.y=2*box.y+box.h-aligned.y;}
  const matrix=svg.getScreenCTM(),q=Math.max(.001,matrix?Math.hypot(matrix.a,matrix.b):1);const handle=(x,y,k,tint,label)=>{const hit=node(svg,'circle',{cx:x,cy:y,r:22/q,...attrs,'data-handle':k,'data-grip':'hit',fill:'transparent',stroke:'none'});node(hit,'title',{},label);node(svg,'circle',{cx:x,cy:y,r:7/q,fill:'#fff',stroke:tint,'stroke-width':2/q,'pointer-events':'none','data-grip':'mark'});};
  if(svg===plan){const b={x:box.x+box.w/2+wall.nx*box.w/2,y:box.y+box.h/2-wall.ny*box.h/2};handle(aligned.x+wall.ux*16/q*(u.cornerSide==='right'?-1:1),aligned.y-wall.uy*16/q*(u.cornerSide==='right'?-1:1),'w','#326552','اسحب لتغيير العرض');handle(b.x+wall.nx*16/q,b.y-wall.ny*16/q,'d','#ad681f','اسحب لتغيير العمق');}
  else {handle(aligned.x+9/q,aligned.y,'w','#326552','اسحب لتغيير العرض');handle(box.x+box.w/2,box.y-9/q,'h','#ad681f','اسحب لتغيير الارتفاع');}
 }
}
function elevationData(u,i,current,g,ws,ps){
 const w=ws[current],m=geom.mount(u,ws),home=u.wall===current,returning=m?.other===current&&m.gap<=EPS&&u.inset<=EPS;
 if(!home&&!returning)return null;
 const start=home?u.o:m.right?u.inset:w.len-u.inset-u.w;
 const fronts=ps.filter(p=>p.unit===i&&p.local&&(p.kind==='front'||p.kind==='plinth'||(u.t==='fridge'&&p.draft&&p.kind==='fixture'))).map(p=>{
  const [x,y,z]=p.local,[W,D,H]=p.boxSize;
  return {start:home?u.o+x:m.right?y+u.inset:w.len-y-D-u.inset,w:home?W:D,b:u.b+z,h:H,kind:p.kind};
 });
 const returnProjection=home&&u.t==='cornerL'?geom.footprint(u)[1]:null;
 return {start,home,fronts,returnProjection};
}
function overview(container,onChoose){
 container.replaceChildren();const {room:g,shape}=roomState();
 if(g.error||shape==='custom'){container.append(el('p','','اعتمد بلان غرفة متعامدة لعرض واجهاتها كلها.'));return;}
 const ws=walls(g),ps=window.kitchenPreview3D.inventory(),maxLen=Math.max(...ws.map(w=>w.len));
 const s=Math.min(278/maxLen,138/g.h);
 for(const [i,w] of ws.entries()){
  const button=el('button','',`حيطة ${i+1} · ${fmt(w.len)} مم`);button.type='button';button.dataset.overviewWall=i;button.setAttribute('aria-label',`افتح واجهة حيطة ${i+1} · ${fmt(w.len)} مم`);button.onclick=()=>onChoose(i);
  let tap=null;button.onpointerdown=e=>{if(e.pointerType==='touch')tap={id:e.pointerId,x:e.clientX,y:e.clientY};};button.onpointercancel=()=>{tap=null;};
  button.onpointerup=e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<10){e.preventDefault();onChoose(i);}tap=null;};
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 310 160');svg.setAttribute('aria-hidden','true');button.append(svg);container.append(button);
  const ex=(310-w.len*s)/2,ey=151,rect=(x,y,W,H,o)=>node(svg,'rect',{x:ex+x*s,y:ey-(y+H)*s,width:W*s,height:H*s,...o});
  rect(0,0,w.len,g.h,{fill:'#f3eadd',stroke:'#967b62','stroke-width':2});
  if(pendingMeasured||bound!==signature(g))continue;
  const labels=[];
  for(const [j,u] of placed.entries()){
   const model=elevationData(u,j,i,g,ws,ps);if(!model)continue;const {start,home,fronts,returnProjection}=model,[fill,stroke,dash]=color(u.t);
   rect(start,u.b,u.w,u.h,{fill,stroke,'stroke-width':1.6,'stroke-dasharray':dash,'data-overview-unit':j+1,...(!home?{'data-overview-return':'true'}:{})});
   for(const f of fronts)rect(f.start,f.b,f.w,f.h,{fill:f.kind==='fixture'?'#526a6c':f.kind==='plinth'?'#6b594a':'#83a99b',stroke,'stroke-width':.55});
   if(returnProjection)rect(u.o+returnProjection[0],u.b,returnProjection[2],u.h,{fill:'none',stroke:'#79522b','stroke-dasharray':'3 3','stroke-width':1});
   labels.push([svg,ex+(start+u.w/2)*s,ey-(u.b+u.h*.57)*s,home?'و'+(j+1):'رجل و'+(j+1),{fill:stroke,'font-size':10}]);
  }
  for(const l of labels)text(...l);
 }
}
function snapSide(u,g,i,x){
 const ws=walls(g),w=ws[u.wall];if(!w||u.w>w.len)return grid(x);
 const max=w.len-u.w, m=geom.mount(u,ws),start=Math.max(0,Math.min(max,x));
 if(m&&Math.abs(start-m.anchor)<65)return m.anchor;
 const levels=v=>overlaps(u.b,u.b+u.h,v.b,v.b+v.h)||isUpper(u)&&hasBase(v)||u.t==='top'&&v.t==='wall';
 const candidates=[0,max];for(const [j,v] of placed.entries()){if(i===j||!levels(v))continue;if(v.wall===u.wall)candidates.push(v.o,v.o-u.w,v.o+v.w,v.o+v.w-u.w);const q=geom.mount(v,ws);if(q?.other===u.wall&&q.gap<2)candidates.push(q.right?v.w:w.len-v.w-u.w);}
 const nearest=candidates.filter(n=>n>=0&&n<=max).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
 return Math.abs(nearest-x)<=45?nearest:Math.max(0,Math.min(max,grid(x)));
}
function sizeAlong(u,g,i,w){
 const ws=walls(g),wall=ws[u.wall],m=geom.mount(u,ws),right=m?.right,anchor=right?u.o+u.w:u.o, sign=right?-1:1;
 const actualSize=x=>(x-anchor)*sign,bounds=[0,wall.len,...placed.flatMap((v,j)=>j!==i&&v.wall===u.wall&&overlaps(u.b,u.b+u.h,v.b,v.b+v.h)?[v.o,v.o+v.w]:[])];
 let width=w;const best=bounds.map(actualSize).filter(n=>n>=120).sort((a,b)=>Math.abs(a-w)-Math.abs(b-w))[0];if(Math.abs(best-w)<=45)width=best;else if(measureLock)width=Math.round(w/50)*50;
 return {...u,w:width,o:right?anchor-width:u.o};
}
function resizeHeight(u,h){return {...u,h,...(u.stack?{stack:{...u.stack,total:u.stack.plinth+h+u.stack.top}}:{})};}
function dragError(u,g,i){
 if(u.stack){const max=g.h-u.stack.plinth-u.stack.top;if(u.h<120||u.h>max)return `ارتفاع الجسم المقترح ${fmt(u.h)} مم لا يناسب النعلة والسطح والسقف. المسموح من 120 إلى ${fmt(max)} مم. عدّل النعلة أو السطح من حقول إجمالي الارتفاع.`;}

 if(isUpper(u)&&u.inset>0&&u.inset>(placed[i]?.inset??0))return `العلوي لازم يفضل على الحيطة. البُعد المقترح ${fmt(u.inset)} مم.`;
 if(isUpper(u)&&u.b<(u.t==='top'?1500:900)&&u.b<(placed[i]?.b??Infinity))return `العلوي منخفض عند ${fmt(u.b)} مم؛ راجع الوحدة السفلية والخلوص قبل التعديل.`;
 const e=check(u,g,placed,i);if(e&&/تتداخل/.test(e)){
  const ws=walls(g),ids=blocks(u,ws[u.wall]),other=placed[Number(e.match(/(\d+)\./)?.[1])-1];
  if(other){const q=blocks(other,ws[other.wall]);const values=ids.flatMap(a=>q.map(b=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>EPS&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>EPS?Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0):0));const mm=Math.max(0,...values);return `${e} التداخل رأسيًا ${fmt(mm)} مم.`;}
 }
 return e;
}
function mountUpper(u){
 if(!isUpper(u))return;
 const lower=placed.filter(v=>v.wall===u.wall&&(u.t==='top'?v.t==='wall':hasBase(v))&&overlaps(u.o,u.o+u.w,v.o,v.o+v.w)).sort((a,b)=>Math.abs(a.o-u.o)-Math.abs(b.o-u.o))[0];
 if(lower&&u.t==='top')u.b=lower.b+lower.h;
 else if(lower&&u.t==='wall')u.b=Math.max(u.b,(lower.stack?.total??lower.b+lower.h)+500);
}
function fromCatalog(type){const [w,d,h,b]=(type==='top'&&recentTop)||standards[type]||defaults[type];const opts={t:type,w,d,h,b,wall:0,o:0,inset:0};if(['single','double','drawer','drawer3','sink','cooktop','wall','top','cornerL','fridge'].includes(type))opts.back=geom.back({...opts,legacyLayout:false});if(type==='cornerL')opts.cornerSide='right';return opts;}
function toPoint(svg,e){const matrix=svg.getScreenCTM();return matrix&&new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());}
function nearestWall(g,x,y,preferred=-1){const distances=g.ws.map((w,i)=>{const a=(x-w.a.x)*w.ux+(y-w.a.y)*w.uy, t=Math.max(0,Math.min(w.len,a));return {i,a,d:Math.hypot(x-w.a.x-t*w.ux,y-w.a.y-t*w.uy)};});const closest=[...distances].sort((a,b)=>a.d-b.d)[0],held=distances[preferred];return held&&held.d-closest.d<Math.min(120,Math.max(38,8/g.scale))?held:closest;}
function evaluateDrag(op,svg,e){
 const view=drawing.get(svg),pt=toPoint(svg,e);if(!view||!pt)return null;
 if(op.returnElevation)return {u:op.item,view,svg,error:'حرّك ركن L من الحيطة الرئيسية أو من المسقط العلوي.'};
 const {g,ws,current}=view,target=view.world(pt),old=op.item;let u={...old};
 if(op.handle==='w'||op.handle==='h'||op.handle==='d'){
  if(svg!==op.from||!op.start)return null;const oldPt=view.world(op.start),delta=op.handle==='h'?(target.y-oldPt.y):(svg===plan?(target.x-oldPt.x)*ws[old.wall].ux+(target.y-oldPt.y)*ws[old.wall].uy:target.x-oldPt.x);
  if(op.handle==='w')u=sizeAlong(old,g,op.i,grid(old.w+delta*(old.cornerSide==='right'?-1:1)));
  else if(op.handle==='d'){const w=ws[old.wall],d=old.d+(target.x-oldPt.x)*w.nx+(target.y-oldPt.y)*w.ny;u.d=measureLock?Math.round(d/50)*50:grid(d);}
  else u=resizeHeight(old,grid(old.h+delta));
 }else if(svg===plan){
  const wall=nearestWall(view,target.x,target.y,op.lastWall??(op.i>=0?old.wall:-1));u.wall=wall.i;op.lastWall=wall.i;
  const first=op.i<0||u.wall!==old.wall;u.o=snapSide(u,g,op.i,wall.a-(first?u.w/2:op.grab));
  if(first){u.inset=0;mountUpper(u);}
  if(u.t==='cornerL'){const options=first?assist.cornerAt(u,ws,u.wall,wall.a):null;if(options?.length)u=options[0];else if(first||!geom.mount(u,ws)?.valid)return {u,view,svg,error:'ركن L يحتاج زاوية داخلية قائمة.'};}
 }else{
  u.wall=current;u.o=snapSide(u,g,op.i,target.x-(op.start?op.grab:u.w/2));
  // Elevation placement is horizontal; height is an explicit grip or numeric field.
  if(u.t==='cornerL'&&u.cornerSide&&Math.abs(u.o-(geom.mount(u,ws)?.anchor??Infinity))<45)u.o=geom.mount(u,ws).anchor;
  if(op.i<0){if(u.t==='cornerL')u.cornerSide=target.x>=ws[u.wall].len/2?'right':'left';const m=geom.mount(u,ws);if(m)u.o=m.anchor;mountUpper(u);}
 }
 return {u,view,svg,error:dragError(u,g,op.i)};
}
function ghost(result){
 for(const svg of [plan,elevation])svg.querySelector('[data-ghost]')?.remove();
 if(!result)return;const {u,view,svg,error}=result,group=node(svg,'g',{'data-ghost':error?'invalid':'valid','pointer-events':'none'});
 for(const b of view.project(u))if(Number.isFinite(b.w)&&Number.isFinite(b.h)&&b.w>0&&b.h>0)node(group,'rect',{x:b.x,y:b.y,width:b.w,height:b.h,fill:error?'#b84a3e':'#3b946d','fill-opacity':.36,stroke:error?'#b1261c':'#1c6b51','stroke-width':2,'stroke-dasharray':'5 3'});
 const m=geom.mount(u,view.ws),q=assist.measure(u,placed,view.ws,blocks,result.i??gesture?.i??-1);
 if(!error&&q?.snap!==null&&q?.snap!==undefined){const [x1,y1,x2,y2]=view.guide(u,q.snap);node(group,'line',{x1,y1,x2,y2,'stroke-width':2.5,stroke:'#007780','stroke-dasharray':'3 2','data-snap-guide':''});const snapKey=u.wall+':'+q.snap;if(gesture?.touch&&gesture.lastSnap!==snapKey)navigator.vibrate?.(12);if(gesture)gesture.lastSnap=snapKey;}else if(gesture)gesture.lastSnap=null;
 live.dataset.error=String(!!error);live.textContent=`حيطة ${u.wall+1} · بداية ${fmt(u.o)} · نهاية ${fmt(u.o+u.w)} · عرض ${fmt(u.w)} · عمق ${fmt(u.d)} مم`+(gesture?.handle==='h'?` · ارتفاع الجسم ${fmt(u.h)} · عن الأرض ${fmt(u.b)} مم`+(u.stack?` · الارتفاع الإجمالي ${fmt(u.stack.total)} مم`:''):'')+(q?` · فراغ قبل ${fmt(q.before)} وبعد ${fmt(q.after)} مم`:'')+(m?(m.right?' · ركن يمين':' · ركن شمال'):'')+(error?' · '+error:'');
}
function hitView(e,op){if(op.from&&drawing.get(op.from)){const b=op.from.getBoundingClientRect();if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)return op.from;}for(const s of [plan,elevation]){const b=s.getBoundingClientRect();if(b.width&&b.height&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)return s;}return null;}
function begin(e,source,i,type,from){
 if(e.button!==0||!editingAllowed()||gesture||pinching)return;command=null;ghost(null);
 if(formDirty&&editing>=0){live.textContent='احفظ تعديل الوحدة المفتوح أو الغه قبل السحب.';return;}
 const item=i>=0?placed[i]:fromCatalog(type),start=from&&toPoint(from,e),view=from&&drawing.get(from);if(from&&(!view||!start))return;
 const world=start&&view.world(start),wall=view?.ws[item.wall],grab=world&&(from===plan?(world.x-wall.a.x)*wall.ux+(world.y-wall.a.y)*wall.uy:world.x)-item.o;
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,item,i,type,from,start,grab,handle:e.target.dataset.handle,returnElevation:from===elevation&&e.target.dataset.return==='true',source,moved:false,touch:e.pointerType==='touch'};
 source.setPointerCapture(e.pointerId);if(from)e.preventDefault();
}
function end(e,cancel=false){
 const op=gesture;if(!op||op.id!==e.pointerId)return;gesture=null;
 if(op.source.hasPointerCapture(e.pointerId))op.source.releasePointerCapture(e.pointerId);
 const target=!cancel&&op.moved&&hitView(e,op),res=target&&evaluateDrag(op,target,e);ghost(null);
 if(cancel)return;
 if(!op.moved){if(op.i>=0){dragSelection=op.i;signal('selection',op.i);if(e.target?.dataset?.handle)return;if(formDirty){pilotStart(op.i);return;}window.kitchenPreview3D.highlight(op.i);paint(roomState().room,+$('kpWall').value);}return;}
 if(!res){live.dataset.error='true';live.textContent='لم تُضف أو تتحرك الوحدة؛ أفلتها داخل المسقط أو الواجهة.';return;}
 if(res.error){repair(res.u,op.i,res.view.g,res.error);return;}
 if(op.i<0&&placed.length>=48){live.dataset.error='true';live.textContent='الحد الأقصى ٤٨ وحدة.';return;}
 if(op.i>=0&&JSON.stringify(op.item)===JSON.stringify(res.u)){live.textContent=summary(res.u);return;}
 if(op.i<0)placed.push(res.u);else placed[op.i]=res.u;
 if(res.u.t==='top')recentTop=[res.u.w,res.u.d,res.u.h,res.u.b];
 announce('');bound=signature(res.view.g);dragSelection=op.i>=0?op.i:placed.length-1;
 if(pilotOpen&&editing===op.i)edit(op.i);else if(pilotOpen){pilotClose();edit(-1);}
 $('kpWall').value=String(res.u.wall);render();signal('selection',dragSelection);signal('unit-placement',{added:op.i<0});placedStatus(res.u);
}
for(const svg of [plan,elevation]){
 svg.onpointerdown=e=>{let target=e.target.closest('[data-unit]');if(!target&&e.pointerType==='touch'&&!armed&&!command){let near=22;for(const n of svg.querySelectorAll('rect[data-unit]')){const b=n.getBoundingClientRect(),d=Math.hypot(Math.max(b.left-e.clientX,e.clientX-b.right,0),Math.max(b.top-e.clientY,e.clientY-b.bottom,0));if(d<near){near=d;target=n;}}}if(target&&!armed&&(!command||command.mode==='move'&&command.i===+target.dataset.unit-1))begin(e,svg,+target.dataset.unit-1,null,svg);};
 svg.addEventListener('click',e=>{if(pinching||e.defaultPrevented||!editingAllowed())return;if(command?.mode==='move'){const i=command.i,view=drawing.get(svg);if(!view)return;const p=evaluateDrag({i,item:placed[i],grab:placed[i].w/2,start:null},svg,e);if(p){command=null;propose(p.u,i,svg,'انقل الوحدة');}return;}if(armed){const type=armed,view=drawing.get(svg);if(!view)return;const p=evaluateDrag({i:-1,item:fromCatalog(type),start:null},svg,e);if(p){if(!p.error&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)&&assist.measure(p.u,placed,p.view.ws,blocks,-1)?.snap!=null)navigator.vibrate?.(12);arm(null);insertOrRepair(p.u,p.view.g,p.error);}return;}const wall=e.target.closest('[data-wall]');if(wall){$('kpWall').value=wall.dataset.wall;render();}});
 svg.addEventListener('click',e=>{if(e.detail===0&&e.target.closest('[data-unit]'))pilotStart(+e.target.closest('[data-unit]').dataset.unit-1);});
}
window.addEventListener('pointermove',e=>{const op=gesture;if(!op||e.pointerId!==op.id)return;if(!op.moved&&Math.hypot(e.clientX-op.x,e.clientY-op.y)<5)return;op.moved=true;const svg=hitView(e,op);ghost(svg?evaluateDrag(op,svg,e):null);});
window.addEventListener('pointerup',e=>end(e));window.addEventListener('pointercancel',e=>end(e,true));window.addEventListener('lostpointercapture',e=>{if(gesture?.source===e.target)end(e,true);});
for(const [,xs] of catalog.kitchen.groups)for(const [id,name] of xs){
 const labels={drawer:'درجين',drawer3:'٣ أدراج',single:'سفلي مفرد',double:'سفلي مزدوج',sink:'حوض',cooktop:'مسطح',pantry:'تخزين',oven:'فرن',cornerL:'ركن L',blind:'ركن أعمى',fridge:'ثلاجة',wall:'علوي',top:'فوق علوي'};
 const b=el('button','',labels[id]||name);b.type='button';b.dataset.catalogType=id;b.title=name;b.onpointerdown=e=>begin(e,b,-1,id,null);
 const icons={single:'▯',double:'◫',drawer:'☰',drawer3:'☰',sink:'▱',cooktop:'⊞',pantry:'▥',oven:'▣',cornerL:'┗',blind:'◧',fridge:'▤',wall:'▭',top:'▰'};const icon=el('span','',icons[id]);icon.className='kCatalogIcon';icon.setAttribute('aria-hidden','true');const label=el('strong','',labels[id]||name),width=el('small','',defaults[id][0]+' مم');b.replaceChildren(icon,label,width);b.setAttribute('aria-pressed','false');
 b.onclick=e=>{if(!e.detail||!b.dataset.ignoreClick){if(formDirty){live.textContent='احفظ التعديل المفتوح أو الغه أولًا.';return;}arm(armed===id?null:id);}};
 b.addEventListener('pointerup',()=>{if(gesture?.source===b&&gesture.moved){b.dataset.ignoreClick='true';setTimeout(()=>delete b.dataset.ignoreClick,100);}});catalogBar.append(b);
}
const migrateBox=el('section','kRoomMigration'),migrateText=el('p','kRoomMigrationNote'),migrateDetails=el('div','kRoomMigrationDetails'),migrateStart=el('button','kPreviewRoomMigration','راجع نقل الوحدات للمقاس الجديد'),migrateUndo=el('button','kRestoreRoomGeometry','ارجع لمقاسات الغرفة المعتمدة');
for(const button of [migrateStart,migrateUndo])button.type='button';migrateBox.setAttribute('aria-label','مراجعة تغيير الغرفة');migrateText.setAttribute('role','status');migrateBox.hidden=true;migrateBox.append(migrateText,migrateStart,migrateUndo,migrateDetails);$('rpStatus').after(migrateBox);
const cloneRoom=d=>d&&structuredClone(d);
function restoreApproved(){if(!approvedRoom||readOnly)return;const held=cloneRoom(approvedRoom);try{const cfg=root.kitchenReadRoom(held);migration=null;pendingMeasured=null;root.kitchenApplyRoom(cfg);if(formDirty)live.textContent='اترجعت الغرفة. تعديل الوحدة المفتوح ما اتطبّقش.';}catch{migrateText.textContent='ما قدرناش نرجع المقاسات المعتمدة. افتح المشروع المحفوظ قبل التعديل.';}}
function makePreview(){const {room:g,shape}=roomState();if(!approvedRoom||!bound||formDirty||g.error||shape==='custom'||pendingMeasured&&JSON.stringify(root.kitchenCaptureRoom())!==pendingMeasured.key)return null;return window.MihwarKitchenRoomMigration?.preview({before:approvedRoom,after:root.kitchenCaptureRoom()||{p:g.p,h:g.h,mode:shape},units:placed,validate:root.kitchenReadRoom});}
function geometryLine(row,g){const u=row.proposed||row.original,w=walls(g)[u.wall];return unitTitle(row.original,row.i)+' · بداية '+fmt(u.o)+' · نهاية '+fmt(u.o+u.w)+' مم'+(w?' · طول الحيطة '+fmt(w.len)+' مم':'');}
function migrationProblems(m,cfg){return m.units.map(row=>row.proposed?(cfg?check(row.proposed,cfg.g,m.units.map(x=>x.proposed).filter(Boolean),m.units.filter(x=>x.proposed&&x.i<row.i).length):'المقاسات الجديدة فيها سجل موقع محتاج مراجعة.'):'اختار حيطة وبداية للوحدة في البلان الجديد.');}
function showMigration(){const m=migration;if(!m||readOnly)return;const {room:g}=roomState();if(g.error||signature(g)!==m.key){migration=null;migrateDetails.replaceChildren();return;}
 let cfg=null;try{if(!m.siteErrors.length)cfg=root.kitchenReadRoom(m.candidate);}catch{}const problems=migrationProblems(m,cfg),list=el('ol','kRoomMigrationList');
 for(const row of m.units){const li=el('li','',geometryLine(row,g));if(problems[row.i])li.append(el('p','',problems[row.i]));const combo=el('select','');combo.setAttribute('aria-label','حيطة الوحدة '+(row.i+1)+' في المعاينة');for(const w of wallList(g))combo.append(new Option(w.label,String(w.value)));if(row.proposed)combo.value=String(row.proposed.wall);else combo.prepend(new Option('اختر حيطة','',true,true));const at=el('input','');at.type='number';at.min='0';at.step='any';at.value=String((row.proposed||row.original).o);at.setAttribute('aria-label','بداية الوحدة '+(row.i+1)+' مم');const set=el('button','', 'اضبط في المعاينة');set.type='button';set.onclick=()=>{if(combo.value===''||!Number.isFinite(at.valueAsNumber)||at.valueAsNumber<0){migrateText.textContent='اختار حيطة واكتب بداية صالحة بالمليمتر.';return;}row.proposed={...(row.proposed||row.original),wall:Number(combo.value),o:at.valueAsNumber};showMigration();};li.append(combo,at,set);list.append(li);}
 const save=el('button','kCommitRoomMigration','اعتمد المقاسات مع كل الوحدات');save.type='button';save.disabled=!cfg||problems.some(Boolean);save.onclick=async()=>{const candidate=pendingMeasured,units=JSON.stringify(m.units),unchanged=()=>m===migration&&candidate===pendingMeasured&&!readOnly&&!formDirty&&signature(roomState().room)===m.key&&JSON.stringify(placed)===m.original&&JSON.stringify(m.units)===units;if(!unchanged())return;if(candidate?.confirmCurrent){save.disabled=true;try{if(!await candidate.confirmCurrent()||!unchanged())return;}finally{save.disabled=false;}}const test=makePreview();if(!test||test.siteErrors.length||JSON.stringify(test.candidate)!==JSON.stringify(m.candidate))return;const prepared=root.kitchenReadRoom(test.candidate),errors=migrationProblems(m,prepared);if(errors.some(Boolean)){showMigration();return;}committingRoom=true;if(pilotOpen)pilotClose();placed=m.units.map(x=>structuredClone(x.proposed));bound=signature(prepared.g);migration=null;pendingMeasured=null;approvedRoom=cloneRoom(test.candidate);root.kitchenApplyRoom(prepared);edit(-1);committingRoom=false;render();live.textContent='اتعمدت المقاسات الجديدة مع '+placed.length+' وحدة.';};
 migrateDetails.replaceChildren(...m.siteErrors.map(x=>el('p','',x)),list,save);
}
 migrateStart.onclick=()=>{try{const m=makePreview();if(!m){migrateText.textContent=formDirty?'طبّق تعديل الوحدة الأول أو الغيه.':'اختار أبعاد غرفة متعامدة صالحة الأول.';return;}migration={...m,key:signature(roomState().room),original:JSON.stringify(placed)};showMigration();}catch(e){migrateText.textContent=e.message;}};migrateUndo.onclick=restoreApproved;
function render(){
 const {room:g,shape}=roomState();const valid=!g.error&&shape!=='custom',same=valid&&!pendingMeasured&&(!bound||bound===signature(g));const currentRoom=same&&root.kitchenCaptureRoom();if(currentRoom)approvedRoom=cloneRoom(currentRoom);const changed=!!bound&&!same&&!!approvedRoom&&!readOnly;if(!changed||migration&&migration.key!==signature(g)){migration=null;migrateDetails.replaceChildren();}migrateBox.hidden=!changed;migrateStart.disabled=!valid||formDirty;
 if(changed)migrateText.textContent=pendingMeasured?('مراجعة رفع المقاس: '+pendingMeasured.title+' · النسخة '+pendingMeasured.version.slice(0,8)+'، لم تُعتمد بعد.'):valid?'المقاسات الجديدة للمعاينة. الوحدات محفوظة على آخر بلان معتمد لحد ما تختار نقلها.':'البلان الجديد غير صالح أو غير متعامد. الوحدات الأصلية لم تتغير.';
 $('kpControls').hidden=!valid||readOnly;$('kpAdd').disabled=!same||readOnly;$('kpClear').hidden=true;
 $('kpSave').disabled=!same||!placed.length;$('kpStatus').textContent=!valid?(shape==='custom'?'الشكل الحر متاح للبلان وDXF فقط. لتوزيع الأثاث هنا اختار مستطيل أو شطرة ٩٠°.':'صحّح مقاسات البلان فوق الأول.'):(same?'التوزيع مرتبط بالبلان الحالي. احفظه كملف JSON قبل إغلاق الصفحة.':'مقاسات البلان اتغيّرت. افتح الغرفة وراجع نقل الوحدات أو ارجع لآخر بلان معتمد.');
 const list=$('kpList');list.replaceChildren();const select=$('kpWall'),prev=select.value;
 if(valid){
  const options=wallList(g);select.replaceChildren(...options.map(o=>new Option(o.label,o.value)));
  if(prev!==''&&options.some(o=>String(o.value)===prev))select.value=prev;
  if(same)placed.forEach((u,i)=>{const li=document.createElement('li');li.append((u.stock?u.stock.name+' · ':refLabel(u))+names[u.t]+' · حيطة '+(u.wall+1)+' · عرض '+fmt(u.w)+' مم · بداية '+fmt(u.o)+' مم · بُعد عن الحيطة '+fmt(u.inset)+' مم · عن الأرض '+fmt(u.b)+' مم'+(appliance.is(u)?' · عمق '+fmt(u.d)+' مم · ارتفاع '+fmt(u.h)+' مم':''));const button=(s,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=fn;li.append(b);};if(!readOnly){button('تعديل',()=>pilotStart(i));button('حذف',()=>ask('تحذف الوحدة دي من التوزيع؟',()=>{pilotClose();placed.splice(i,1);if(!placed.length)bound=null;dragSelection=-1;edit(-1);render();signal('selection',-1);}));}list.append(li);});
 }
 if(envEnabled)refreshEnvelopeOptions();catalogBar.hidden=!same||readOnly;layoutWarnings(same?g:null);const T=read('kbT'),sink=placed.find(u=>u.label==='DM02'&&u.t==='sink'),canTop=!!(same&&sink&&g.W===3340&&g.L===3794&&g.h===2780);$('dmTopToggle').disabled=!canTop;$('dmTopStatus').textContent=!canTop?'حمّل مخطط الدمام لإظهار السطح المرجعي.':!$('dmTopToggle').checked?'السطح المرجعي مخفي وغير موجود في STEP.':sink.o!==1235||sink.inset!==1||sink.wall!==0||sink.w!==850||sink.d!==597||sink.b!==100||sink.h!==759?'تنبيه: وحدة الحوض تغيّرت عن المرجع؛ الفتحة الأصلية ثابتة ولم تتحرك.':'الفتحة الأصلية ثابتة وتظهر في المعاينة وSTEP، ولا تدخل في حصر الألواح.';window.kitchenPreview3D.update(same&&T>=6&&T<=36?placed:[],valid?walls(g):[],valid?g:null,T,(u)=>refs(u)?.h===u.h?refs(u)?.faceH:undefined,canTop&&$('dmTopToggle').checked);paint(valid?g:{error:true},+select.value);board(same?placed:[]);pilotTable();projectParts();$('exportToAssembly').disabled=readOnly||!same||!window.kitchenPreview3D.inventory().some(p=>p.local&&!p.draft&&!['proxy','fixture'].includes(p.kind));document.dispatchEvent(new Event('kitchen-model-change'));
}
$('exportToAssembly').onclick=()=>{if(placed.some(appliance.is)){live.textContent='تجميع الورشة موقوف لحد مراجعة تركيب الأجهزة.';return;}const {room:g,shape}=roomState(),T=read('kbT');if(g.error||shape==='custom'||bound!==signature(g)||T<6||T>36)return;const ps=window.kitchenPreview3D.inventory(),defs=[],units=[],skipped=[],omitted=[],ws=walls(g);for(const [i,u] of placed.entries()){const all=ps.filter(p=>p.unit===i&&!p.draft&&!p.stockEnvelope&&p.kind!=='fixture'),name=u.label||u.stock?.name||names[u.t]||u.t;if(!all.length||!all.some(p=>p.local&&p.kind!=='proxy')){skipped.push(name);continue;}const usable=all.filter(p=>p.local&&p.kind!=='proxy'&&!p.routeRef&&(!p.profile||p.assemblyProfile));if(!usable.length||usable.length>32||defs.length>=20){skipped.push(name);continue;}const lost=all.filter(p=>!usable.includes(p));if(lost.length)omitted.push(`${name} (${lost.length})`);const id='D'+(defs.length+1),w=ws[u.wall],yaw=(Math.atan2(w.uy,w.ux)*180/Math.PI+360)%360;let widthDot=-w.uy*w.nx+w.ux*w.ny;if(widthDot<.99){skipped.push(name);continue;}const label=x=>String(x).slice(0,60);defs.push({id,name:label(name),dim:[u.w,u.d,u.h],parts:usable.map((p,k)=>({id:'P'+(k+1),name:label(p.partKey),at:p.local,size:p.boxSize,yaw:0,...p.assemblyProfile}))});units.push({id:'U'+defs.length,def:id,pose:[w.a.x+u.o*w.ux+u.inset*w.nx,w.a.y+u.o*w.uy+u.inset*w.ny,u.b,yaw]});}const addTop=$('dmTopToggle').checked&&!$('dmTopToggle').disabled&&defs.length<20;if(addTop){const w=window.dammamAssemblyWorktop;defs.push(w.definition);units.push(w.instance);}const note=`العناصر المنقولة ${units.length}. `+(addTop?'يشمل ألواح سطح الكوريان الثلاثة من المرجع. ':'')+(skipped.length?'وحدات لم تُنقل: '+skipped.join('، ')+'. ':'')+(omitted.length?'أجزاء خاصة مستبعدة (اسم الوحدة/العدد): '+omitted.join('، ')+'. ':'')+'راجع النسخة في التجميع، فملف البلان الأصلي لم يتغيّر.';$('bridgeStatus').textContent=note;if(!units.length)return;const doExport=()=>{const data={format:'kitchen-assembly-mm-v1',defs,units},a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download='kitchen-layout-to-assembly.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);};if(skipped.length||omitted.length)ask(note+' نزّل النسخة المدعومة فقط؟',doExport);else doExport();};
function projectParts(){const g=roomState(),T=read('kbT'),ok=g.shape!=='custom'&&!g.room.error&&(!bound||bound===signature(g.room))&&T>=6&&T<=36;window.kitchenProjectReview.collect(ok?placed:[],ok?window.kitchenPreview3D.inventory():[],key=>names[key],ok);}
document.addEventListener('kitchen-part-notes',projectParts);document.addEventListener('kitchen-panel-shape',render);
function cornerHint(){const t=$('kpType').value,w=read('kpWidth'),is=dmCorner(t);$('kpWidthCaption').textContent=is?'الطول الكلي للركن مم':'العرض مم';$('dmResizeHint').hidden=!is;$('dmResizeHint').textContent=!is?'':w<950||w>1150?'نطاق المراجعة: من ٩٥٠ إلى ١١٥٠ مم للطول الكلي، قبل فحص البلان.':'تثبيت السدّة عند طرفها الأصلي · عرض الضلفة المقترح '+fmt((t==='dmLeft'?580:418)+w-1050)+' مم · العمق والارتفاع ثابتان. المقاس للمراجعة، مش للقص.';}
$('kpWidth').addEventListener('input',()=>{cornerHint();if($('kpType').value==='cornerL')cornerAnchor();});
const envelopePanel=document.createElement('details'),envTitle=el('summary','','أبعاد الأجهزة ومكانها'),envHint=el('p','','أدخل المقاسات الفعلية من دليل جهازك. ده غلاف للتوزيع، مش اعتماد للتركيب ولا جزء من قائمة الألواح.'),envForm=el('div','kApplianceEditFields'),envFeedback=el('p','kApplianceFeedback');
envelopePanel.id='kApplianceEditor';envelopePanel.hidden=true;envFeedback.setAttribute('role','status');envForm.id='kApplianceFields';
const envSelect=el('select','kApplianceExisting'),envType=el('select','kApplianceType'),envWall=el('select','kApplianceWall');
const attachEnv=(label,field)=>{const l=el('label','',label+' ');l.setAttribute('for',field.id);l.append(field);envForm.append(l);};
attachEnv('الغلاف المحدد',envSelect);attachEnv('نوع الجهاز',envType);attachEnv('الحيطة',envWall);envType.append(...Object.entries(appliance.labels).map(([t,n])=>new Option(n,t)));
const envDims=Object.fromEntries(Object.entries({w:'العرض مم',d:'العمق مم',h:'الارتفاع مم',b:'عن الأرض مم',o:'من بداية الحيطة مم',inset:'البُعد عن الحيطة مم'}).map(([k,n])=>{const input=el('input','kApplianceDim-'+k);input.type='number';input.min='0';input.step='any';attachEnv(n,input);return [k,input];}));
const envApply=el('button','kApplianceApply','طبّق غلاف الجهاز'),envCancel=el('button','kApplianceCancel','ألغِ تعديل الغلاف');envApply.type=envCancel.type='button';envForm.append(envApply,envCancel,envFeedback);envelopePanel.append(envTitle,envHint,envForm);$('kpList').before(envelopePanel);
let envEnabled=false,envDirty=false,envIndex=-1;
function refreshEnvelopeOptions(){if(!envEnabled)return;const g=roomState().room,w=envWall.value;envWall.replaceChildren(...(g.error?[]:wallList(g).map(x=>new Option(x.label,x.value))));if([...envWall.options].some(x=>x.value===w))envWall.value=w;
 envSelect.replaceChildren(new Option('جهاز جديد','-1'),...placed.flatMap((u,i)=>appliance.is(u)?[new Option(appliance.labels[u.t]+' · '+(i+1),String(i))]:[]));if(!appliance.is(placed[envIndex]))envIndex=-1;envSelect.value=String(envIndex);}
function selectEnvelope(i){if(!envEnabled)return;const u=placed[i];envIndex=appliance.is(u)?i:-1;refreshEnvelopeOptions();if(envIndex>=0){envType.value=u.t;envWall.value=String(u.wall);}for(const [k,node] of Object.entries(envDims))node.value=envIndex<0?'':String(u[k]);envFeedback.textContent='';envDirty=false;}
function openEnvelope(i){if(!envEnabled||formDirty)return false;const change=()=>{selectEnvelope(i);envelopePanel.open=true;envelopePanel.scrollIntoView({block:'nearest'});envType.focus({preventScroll:true});};if(envDirty)ask('تلغي تعديل غلاف الجهاز المفتوح؟',change);else change();return true;}
envForm.addEventListener('input',e=>{if(e.target!==envSelect)envDirty=true;});envSelect.onchange=()=>{const next=+envSelect.value;if(envDirty){envSelect.value=String(envIndex);ask('تلغي تعديل غلاف الجهاز المفتوح؟',()=>selectEnvelope(next));}else selectEnvelope(next);};envCancel.onclick=()=>selectEnvelope(envIndex);
envApply.onclick=()=>{if(!envEnabled||readOnly||formDirty||pendingMeasured)return;const g=roomState().room;if(g.error||envWall.value===''||Object.values(envDims).some(x=>!x.value.trim()||!x.checkValidity())){envFeedback.textContent='اكتب المقاسات والموقع لكل الخانات بالمليمتر.';return;}
 const u={t:envType.value,wall:+envWall.value,...Object.fromEntries(Object.entries(envDims).map(([k,v])=>[k,v.valueAsNumber]))},i=envIndex,error=check(u,g,placed,i);
 if(error){envFeedback.textContent=error;return;}envDirty=false;if(!apply(u,i,g)){envFeedback.textContent='الغلاف ما اتضافش. راجع مكانه والمقاسات.';return;}
 selectEnvelope(i<0?placed.length-1:i);envFeedback.textContent='اتطبّق غلاف الجهاز في التوزيع. اضغط حفظ لتأكيده في المشروع.';
};
function setApplianceEditor(enabled){envEnabled=enabled===true;envelopePanel.hidden=!envEnabled;envelopePanel.open=false;envDirty=false;envIndex=-1;selectEnvelope(-1);}
function edit(i){pendingStock=null;formDirty=false;st.info(placed[i]);$('stFromPlaced').hidden=!st.allowed.includes(placed[i]?.t);$('stFromPlaced').textContent=placed[i]?.stock?'احفظ المقاسات الحالية في الستوك':'انسخ المقاسات الحالية إلى الستوك';if(pilotOpen&&!placed[i])pilotClose();editing=i;$('kpCancel').hidden=i<0;$('kpAdd').textContent=i<0?'أضف الوحدة':'طبّق تعديل الوحدة';setError('');$('khMode').value='carcass';heightUI();$('kpType').disabled=$('kpWall').disabled=$('kpWidth').readOnly=$('kpDepth').readOnly=false;if(i<0){preset();cornerHint();return;}const u=placed[i];tab(categories[u.t]);if(u.t==='customStock'){$('kpType').add(new Option(names[u.t],u.t));$('kpType').disabled=true;}if(dmCorner(u.t)){$('kpType').add(new Option(names[u.t],u.t));$('kpType').disabled=$('kpWall').disabled=$('kpDepth').readOnly=true;}$('kpType').value=u.t;$('kpWall').value=u.wall;$('kpOffset').value=u.o;$('kpInset').value=u.inset;ids.forEach((id,j)=>$(id).value=[u.w,u.d,u.h,u.b][j]);if(u.stack){$('khMode').value='installed';['khTotal','khPlinth','khTop'].forEach((id,j)=>$(id).value=[u.stack.total,u.stack.plinth,u.stack.top][j]);}heightUI();cornerHint();drFields(u.drawer);st.info(u);handleUI(u.t,u.handle);optionsUI(u);$('ksInsertOrigin').textContent='دي مقاسات الوحدة المضافة، مش مقاسات الستاندر.';render();}
const ksKey='kitchen-workshop-standards-v1',ksFormat='kitchen-workshop-standards-v1',ksIds=['ksWidth','ksDepth','ksHeight','ksBottom'];
const standardTypes=catalog.kitchen.groups.map(([label,units])=>[label,units.filter(([t])=>standardBases.includes(t)||t==='wall'||t==='top')]).filter(([,units])=>units.length);
const ksAllowed=new Set(standardTypes.flatMap(([,g])=>g.map(([id])=>id))),ksNote=t=>$('ksStatus').textContent=t;
const ksValid=(id,a)=>ksAllowed.has(id)&&Array.isArray(a)&&a.length===4&&a.every(v=>Number.isFinite(v)&&v<=50000)&&a[0]>=120&&a[1]>=60&&a[2]>=120&&a[3]>=0;
function ksParse(data){if(!data||data.format!==ksFormat||!data.units||typeof data.units!=='object'||Array.isArray(data.units))throw Error();const rows=Object.entries(data.units);if(rows.some(([id,d])=>!ksValid(id,d)))throw Error();return Object.fromEntries(rows);}
let recentTop=null,standards={};try{const raw=localStorage.getItem(ksKey);if(raw)standards=ksParse(JSON.parse(raw));}catch{ksNote('تعذّر قراءة الستاندر المحلي. المقاسات الظاهرة هي مقاسات التجربة.');}
const ksContent=data=>JSON.stringify({format:ksFormat,units:data},null,2);
function ksPersist(next){try{localStorage.setItem(ksKey,ksContent(next));}catch{ksNote('المتصفح لم يسمح بالحفظ المحلي. لم يتغيّر الستاندر.');return false;}standards=next;return true;}
function ksForm(){const id=$('ksType').value, own=Object.hasOwn(standards,id);ksIds.forEach((k,i)=>$(k).value=(own?standards[id]:defaults[id])[i]);$('ksOrigin').textContent=own?'مقاس ستاندر محفوظ لهذا النوع.':'مقاس تجربة غير محفوظ كستاندر.';$('ksUse').disabled=$('ksReset').disabled=!own;$('ksExport').disabled=!Object.keys(standards).length;}
function preset(event){pendingStock=null;st.info(null);const id=$('kpType').value;handleUI(id);const own=Object.hasOwn(standards,id),prior=recentTop&&id==='top'&&event?.standard!==true?recentTop:null;ids.forEach((k,i)=>$(k).value=(prior??(own?standards[id]:defaults[id]))[i]);optionsUI();cornerAnchor();$('ksInsertOrigin').textContent=own?'مقاسات البداية من الستاندر المحفوظ. تقدر تعدّل الوحدة دي لوحدها.':'مقاسات بداية تجريبية، وليست ستاندر محفوظ.';$('khMode').value='carcass';['khTotal','khPlinth','khTop'].forEach((k,j)=>$(k).value=[900,100,20][j]);heightUI();drFields();setError('');}
for(const [label,units] of standardTypes){const g=document.createElement('optgroup');g.label=label;for(const [id,name] of units)g.append(new Option(name,id));$('ksType').append(g);}
$('ksType').value='single';ksForm();$('ksType').onchange=()=>{ksForm();ksNote('');};
$('ksForm').onsubmit=e=>{e.preventDefault();const id=$('ksType').value,d=ksIds.map(read);if(!ksValid(id,d)){ksNote('راجع المقاسات بالمليمتر. لم يتغيّر الستاندر.');return;}if(ksPersist({...standards,[id]:d})){ksForm();ksNote('اتحفظ المقاس لهذا النوع. تقدر تستخدمه في الإضافات الجديدة؛ التوزيع الحالي لم يتغيّر.');}};
$('ksReset').onclick=()=>{const id=$('ksType').value;ask('ترجع لمقاس التجربة لهذا النوع فقط؟',()=>{const next={...standards};delete next[id];if(ksPersist(next)){ksForm();ksNote('رجع النوع لمقاس التجربة. الوحدات المضافة لم تتغيّر.');}});};
$('ksUse').onclick=()=>{if(editing>=0){ksNote('احفظ أو ألغِ تعديل الوحدة الحالية الأول.');return;}const scope=$('kpControls');if(scope.hidden||$('kpAdd').disabled){ksNote('اعتمد بلان صالح للإضافة الأول.');return;}$('kpType').value=$('ksType').value;preset({standard:true});$('kpType').focus();};
$('ksExport').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([ksContent(standards)],{type:'application/json'}));a.href=u;a.download='kitchen-workshop-standards.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
$('ksImport').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let next;try{if(f.size>20000)throw Error();next=ksParse(JSON.parse(await f.text()));}catch{ksNote('ملف الستاندر غير صالح. المقاسات المحفوظة لم تتغيّر.');return;}const imported=()=>{if(ksPersist(next)){ksForm();ksNote('اتحمّل الستاندر واتحفظ محليًا. التوزيع الحالي لم يتغيّر.');}};if(Object.keys(standards).length)ask('الاستيراد هيستبدل كل الستاندر المحفوظ. تكمّل؟',imported);else imported();};
st.setup({label:t=>names[t],preset:t=>standards[t]||defaults[t],use(u){if(editing>=0||$('kpControls').hidden||$('kpAdd').disabled){$('stStatus').textContent='احفظ أو ألغِ تعديل الوحدة الحالية واختر بلان صالح الأول.';return;}tab('kitchen');if(u.t==='customStock')$('kpType').add(new Option(names[u.t],u.t));$('kpType').value=u.t;preset();pendingStock=u;st.info({stock:u});handleUI(u.t,u.handle);ids.forEach((id,j)=>$(id).value=[u.w,u.d,u.h,u.b][j]);if(u.stack){$('khMode').value='installed';['khTotal','khPlinth','khTop'].forEach((id,j)=>$(id).value=[u.stack.total,u.stack.plinth,u.stack.top][j]);}heightUI();drFields(u.drawer);$('ksInsertOrigin').textContent='نسخة من مكتبة الستوك. حدّد الحيطة والمكان، ثم أضفها. المكتبة لن تتغيّر.';document.dispatchEvent(new Event('kitchenStockPlaced'));$('kpForm').scrollIntoView({block:'start'});}});
$('stFromPlaced').onclick=()=>{const u=placed[editing];if(!u||!st.allowed.includes(u.t))return;const [w,d,h,b]=ids.map(read),candidate={...u,w,d,h,b,handle:$('kpHandle').value,drawer:dg.count(u.t)?drRead():undefined,stack:standardBases.includes(u.t)&&$('khMode').value==='installed'?stackInput():undefined};if(check(candidate,roomState().room,[], -1)){setError('راجع أبعاد الوحدة والواجهات أو احفظ التعديل أولًا.');return;}st.from(candidate);};
$('kpType').addEventListener('change',preset);$('kpWall').addEventListener('change',()=>{if($('kpType').value==='cornerL')cornerAnchor();render();});$('kpCancel').onclick=()=>{if(pilotOpen){$('dmPilotClose').click();return;}edit(-1);preset();};
$('kpClear').onclick=restoreApproved;
$('kpForm').addEventListener('submit',ev=>{ev.preventDefault();if(readOnly)return;setError('');announce('');const {room:g,shape}=roomState();if(g.error||shape==='custom'||bound&&bound!==signature(g)){setError('راجع البلان الحالي أولًا. المقاسات أو نوع الغرفة لا تسمح بإضافة الوحدة.');return;}for(const [key,min] of [['kpWidth',120],['kpDepth',60],['kpHeight',120],['kpBottom',0],['kpOffset',0],['kpInset',0]]){if(!Number.isFinite(read(key))||read(key)<min){setError(`ادخل مقاسًا صحيحًا بالمليمتر، ${min} أو أكبر.`,key);return;}}if(!Object.hasOwn(names,$('kpType').value)){setError('اختار نوع الوحدة.', 'kpType');return;}if($('kpWall').value===''){setError('اختار الحيطة.', 'kpWall');return;}if(pilotOpen&&editing>=0&&$('kpType').value!==placed[editing].t){setError('نوع الوحدة ثابت داخل محرر المجسم. استخدم التوزيع العام لتغيير النوع.');return;}if(placed.length>=48&&editing<0){setError('الحد الأقصى ٤٨ وحدة في التوزيع.');return;}const [w,d,h,b]=ids.map(read);const stock0=pendingStock||(placed[editing]?.t===$('kpType').value?placed[editing]?.stock:null);const u={t:$('kpType').value,wall:+$('kpWall').value,o:read('kpOffset'),inset:read('kpInset'),w,d,h,b,...(dg.count($('kpType').value)?{drawer:drRead()}:{}),...(standardBases.includes($('kpType').value)&&$('khMode').value==='installed'?{stack:stackInput()}:{}),...(editing>=0&&placed[editing]?.t===$('kpType').value?{ref:placed[editing].ref,label:placed[editing].label,source:placed[editing].source,pr:placed[editing].pr,outline:placed[editing].outline,opening:placed[editing].opening,partShift:placed[editing].partShift}:{}),...(stock0?{stock:stock0}:{}),...(hf.includes($('kpType').value)&&$('kpHandle').value!=='none'?{handle:$('kpHandle').value}:{})}; if(u.label==='DM09'&&u.t==='oven'&&(u.d<180||u.h<=1612)){setError('دولاب الفرن يحتاج عمق ١٨٠ مم على الأقل وارتفاع أكبر من ١٦١٢ مم لاستيعاب نموذج الرفوف.');return;}
 if(u.t==='cornerL'&&side.value!=='legacy')u.cornerSide=side.value;
 if(editing>=0&&u.cornerSide==='right'&&u.wall===placed[editing]?.wall&&Math.abs(u.o-placed[editing].o)<EPS&&u.w!==placed[editing].w)u.o=placed[editing].o+placed[editing].w-u.w;
 if(!backLabel.hidden)u.back=backField.checked;
 if(u.label==='DM10'&&u.t==='fridge'&&(u.d<580||u.h<=1902)){setError('نطاق الثلاجة يحتاج عمق ٥٨٠ مم على الأقل وارتفاع أكبر من ١٩٠٢ مم لاستيعاب الخزانة العلوية.');return;}
const error=check(u,g);if(error){const k=fieldFor(error);setError(error,k);const v=nearest(u,editing,g,u.o);if(v){const fix=el('button','kFormRepair','اضبط البداية على '+fmt(v.o)+' مم');fix.type='button';fix.onclick=()=>{$('kpOffset').value=v.o;setError('');$('kpOffset').dispatchEvent(new Event('input',{bubbles:true}));};($(k+'Error')||$('kpError')).append(' ',fix);}return;}const wasEdit=editing>=0;const nextSel=wasEdit?editing:placed.length;live.textContent='';$('k3EditStatus').textContent='';if(!wasEdit)placed.push(u);else placed[editing]=u;if(u.t==='top')recentTop=[u.w,u.d,u.h,u.b];bound=signature(g);if(pilotOpen)pilotClose();edit(-1);dragSelection=nextSel;render();signal('selection',dragSelection);signal('unit-placement',{added:!wasEdit});announce(wasEdit?'اتحفظ تعديل الوحدة. اتحدّث الـ3D والـ2D وجدول القطع وكشف التقطيع.':'اتضافت '+names[u.t]+' بنجاح.');if(wasEdit)document.dispatchEvent(new Event('kitchen-unit-saved'));});
document.querySelectorAll('[data-kp-cat]').forEach(b=>b.onclick=()=>{edit(-1);tab(b.dataset.kpCat);});
$('kpSave').onclick=()=>{const {room:g,shape}=roomState();if(g.error||shape==='custom'||bound!==signature(g)||!placed.length)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:'step-tool-furniture-v1',room:{p:g.p,h:g.h},items:placed},null,2)],{type:'application/json'}));a.href=url;a.download='kitchen-layout-mm-reference.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function readItems(items,g){if(!Array.isArray(items)||items.length>48)throw Error('عدد وحدات المطبخ غير صالح.');const good=[];for(const a of items){if(!a||typeof a!=='object'||check(a,g,good,-1,{site:false}))throw Error('فيه وحدة غير صالحة في الملف. التوزيع الحالي لم يتغيّر.');const {t,wall,o,inset,w,d,h,b}=a;if(appliance.is(a)){good.push(structuredClone(a));continue;}const pr=window.kitchenPartReview.clean(a.pr),outline=window.kitchenPartReview.cleanOutline(a.outline),opening=window.kitchenPartReview.cleanOpenings(a.opening,outline),partShift=window.kitchenPartReview.cleanShifts(a.partShift),stock=st.clean(a.stock);good.push({t,wall,o,inset,w,d,h,b,...(a.cornerSide?{cornerSide:a.cornerSide}:{}),...(typeof a.back==='boolean'?{back:a.back}:{}),...(stock?{stock}:{}),...(hf.includes(t)&&hv.includes(a.handle)&&a.handle!=='none'?{handle:a.handle}:{}),...(pr?{pr}:{}),...(outline?{outline}:{}),...(opening?{opening}:{}),...(partShift?{partShift}:{}),...(refs(a)?{ref:a.ref}:{}),...(a.drawer?{drawer:{runner:a.drawer.runner,length:a.drawer.length,mode:a.drawer.mode,...(a.drawer.mode!=='auto'?{heights:a.drawer.heights}:{}),...(a.drawer.mode==='source'?{offsets:a.drawer.offsets}:{})}}:{}),...(/^DM\d{2}$/.test(a.label||'')&&typeof a.source==='string'?{label:a.label,source:a.source.slice(0,120)}:{}),...(a.stack?{stack:{total:a.stack.total,plinth:a.stack.plinth,top:a.stack.top}}:{})}); }return good;}
$('kpLoad').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||readOnly)return;try{if(f.size>200000)throw Error('الملف أكبر من الحد المسموح.');const {room:g,shape}=roomState(),j=JSON.parse(await f.text());if(j.format!=='step-tool-furniture-v1'||g.error||shape==='custom'||!j.room||JSON.stringify([j.room.p,j.room.h])!==signature(g))throw Error('ملف توزيع مختلف. افتحه من قائمة المشاريع أو أدخل نفس مقاسات الغرفة.');if(appliance.inLayout(j))throw Error('غلاف الأجهزة للمراجعة فقط؛ افتح ملف المشروع الكامل. لم يتغير التوزيع.');const good=readItems(j.items,g);const load=()=>{placed=good;bound=placed.length?signature(g):null;edit(-1);render();};if(placed.length||formDirty)ask('فتح الملف يستبدل التوزيع الحالي. تكمّل؟',load);else load();}catch(x){setError(x instanceof SyntaxError?'ملف توزيع الأثاث غير صالح.':x.message);}};
const limits={kbL:[500,6000],kbW:[400,3000],kbT:[6,36],kbGap:[0,15],kbTrim:[0,100]};
// Only explicitly dimensioned rectangular envelopes staged. Offsets and mounting heights are a review arrangement.
const ref={B1:{page:7,w:1000,h:760,d:598,t:'double',rail:70,faceW:497},B2:{page:8,w:900,h:760,d:598,t:'drawer',rail:70,faceH:347},B3:{page:9,w:500,h:760,d:598,t:'single',rail:70,shelfD:528},B5:{page:11,w:600,d:598,t:'drawer'},B6:{page:12,w:850,h:759,d:597,t:'sink',faceW:422},B7:{page:13,w:600,h:760,t:'drawer'},B9:{page:15,w:560,h:760,d:598,t:'drawer',faceH:347},C1:{page:16,w:600,h:2122,d:598,t:'oven'},U1:{page:17,w:950,h:780,d:348,t:'wall',shelfD:278,shelfW:913,shelfQ:2,faceW:472},U2:{page:18,w:950,h:460,d:348,t:'wall',faceW:472,faceH:456},U3:{page:19,w:800,h:778,d:348,t:'wall',shelfD:278,shelfW:763,shelfQ:2,faceW:397},U4:{page:20,w:750,h:778,d:348,t:'wall',asym:[396,350]},U5:{page:21,w:700,h:780,d:348,t:'wall'},U6:{page:22,w:850,h:780,d:348,t:'wall'},U7:{page:23,w:900,h:778,d:348,t:'wall'},UU2:{page:26,w:950,h:457,d:598,t:'top'},UU4:{page:28,w:1150,h:458,d:598,t:'top'},UU5:{page:29,w:1000,h:457,d:598,t:'top'},UU7:{page:31,w:1150,h:456,d:598,t:'top'},UU9:{page:33,w:600,h:455,d:598,t:'top'}};
function refs(u){const r=typeof u.ref==='string'&&Object.hasOwn(ref,u.ref)?ref[u.ref]:null;return r&&u.t===r.t?r:null;}
function refLabel(u){if(/^DM\d{2}$/.test(u.label||''))return u.label+' (STEP الدمام) · ';const r=refs(u);return r?u.ref+' (ص. '+r.page+') · ':'';}
function loadU(confirmed=false){
 if(readOnly)return;if(!confirmed){ask('تحميل مرجع U هيستبدل مقاسات الغرفة والوحدات الحالية.',()=>loadU(true));return;}
 const room=rectRoom(3340,3510,2800),g=room.g,put=(id,wall,o,b)=>{const {t,w,h,d}=ref[id];return {t,w,h,d,wall,o,b,inset:0,ref:id};};
 const trial=[put('B3',3,510,0),put('B2',3,1010,0),put('B1',3,1910,0),put('B6',0,1245,0),put('B3',1,600,0),put('B9',1,1100,0),put('U4',3,30,1420),put('U3',3,780,1420),put('U2',3,1580,upperBottom),put('U1',3,2530,1420),put('U5',0,605,1420),put('U6',0,2050,1420),put('U7',1,660,1420),put('UU2',3,1550,2280),put('UU5',0,605,2280),put('UU7',1,650,2280),put('UU9',1,1800,2280)];
 const good=[];for(const u of trial){const err=check(u,g,good,-1);if(err){$('kuStatus').textContent=refLabel(u)+err;return;}good.push(u);}applyExample(room,good,3);$('kuStatus').textContent=good.length+' وحدة مرجعية موزعة على ثلاث حيطان. الارتفاع والموضع للمعاينة، وليس تركيبًا معتمدًا.';
}
$('kuExample').onclick=()=>loadU();document.querySelectorAll('[data-ku-wall]').forEach(e=>e.onclick=()=>{if(Array.from($('kpWall').options).some(o=>o.value===e.dataset.kuWall)){$('kpWall').value=e.dataset.kuWall;render();}});

function board(items){
 const body=$('kbRows'),status=$('kbStatus');body.replaceChildren();status.classList.remove('warn');for(const k of ['model','total','packed','omitted','draft','sheets'])delete status.dataset[k];$('cutIntake').hidden=readOnly||!items.length;
 if(!items.length){status.textContent='أضف وحدات على البلان الحالي لعرض الحصر.';return;}
 const keys=Object.keys(limits),params=Object.fromEntries(keys.map(k=>[k,read(k)]));if(keys.some(k=>!(params[k]>=limits[k][0]&&params[k]<=limits[k][1]))){status.textContent='راجع إعدادات اللوح والسماكة والفواصل.';status.classList.add('warn');return;}
 const {kbL:L,kbW:W,kbT:T,kbGap:G,kbTrim:M}=params;
 const parts=window.kitchenPreview3D.inventory().filter(geom.counted), rows=new Map(),excluded={draft:0,back:0,custom:0,unknown:0,big:0};
 const captions={draft:'معاينة غير معتمدة، خارج الألواح',back:'ظهر ٨ مم، خامة منفصلة',custom:'شكل/تعديل خاص، خارج الألواح',unknown:'مرجع بدون مقاس قص معتمد',big:'أكبر من اللوح الصافي',included:'داخل ترتيب الألواح التجريبي'};
 const sheetParts=[];let area=0;
 for(const p of parts){
  const v=geom.dim(p),cut=v&&v.every(x=>Number.isFinite(x)&&x>0)?v:null;let group='included',size=null;
  if(p.draft)group='draft';else if(p.kind==='back')group='back';else if(p.profile||p.routeRef||p.shifted)group='custom';else if(!cut||p.mesh||Math.abs(cut[2]-T)>EPS)group='unknown';else{
   const orientations=[[cut[0],cut[1]],[cut[1],cut[0]]].filter(([a,b])=>a<=L-2*M+EPS&&b<=W-2*M+EPS);
   if(orientations.length)size=orientations.sort((a,b)=>a[1]-b[1])[0];else group='big';
  }
  if(group!=='included')excluded[group]++;
  else{sheetParts.push(size);area+=size[0]*size[1];}
  const desc=geom.caption(p),key=JSON.stringify([p.unit,desc,cut,group]),prev=rows.get(key);
  if(prev)prev.q++;else rows.set(key,{i:p.unit,name:desc,cut,group,q:1});
 }
 for(const p of rows.values()){
  const row=body.insertRow();row.dataset.layout=p.group;for(const value of [p.i+1,p.name,p.q,p.cut?p.cut.map(fmt).join(' × '):'غير معتمد',captions[p.group]])row.insertCell().textContent=value;row.cells[3].dir='ltr';
 }
 // Simple rectangular shelf estimate. It does not optimize grain, stock mix, defects, or machine cut sequence.
 const sheets=[];sheetParts.sort((a,b)=>b[1]-a[1]||b[0]-a[0]);for(const [l,w] of sheetParts){
  let packed=false;for(const sheet of sheets){const row=sheet.rows.find(r=>w<=r.h+EPS&&r.x+l<=L-M+EPS);if(row){row.x+=l+G;packed=true;break;}if(sheet.y+w<=W-M+EPS){sheet.rows.push({x:M+l+G,h:w});sheet.y+=w+G;packed=true;break;}}
  if(!packed)sheets.push({rows:[{x:M+l+G,h:w}],y:M+w+G});
 }
 const n=parts.length,packed=sheetParts.length;
 const explain=Object.entries(excluded).filter(([,n])=>n).map(([k,n])=>`${n} ${captions[k]}`).join('؛ ');
 status.textContent=`${n} قطعة هندسية = ${n} قطعة في حصر المعاينة. ${packed} قطعة موزعة على ${sheets.length} لوح تقديري${explain?'؛ المستبعد: '+explain:''}. مساحة القطع الداخلة ${fmt(area/1e6)} م². العدد يُحسب بالقطع، واللوح يجمع عدة قطع. ليست خطة قص: لا تشمل عروق الخامة أو الهالك أو قواعد تجميع الركن والتهوية أو الأجزاء غير المرسومة مثل صناديق الأدراج. المقابض والأجهزة والأغلفة وصفوف الستوك اليدوية منفصلة.`;
 Object.assign(status.dataset,{model:n,total:n,packed,omitted:n-packed,draft:excluded.draft,sheets:sheets.length});status.classList.toggle('warn',!!excluded.big);
}
for(const id of Object.keys(limits))$(id).addEventListener('input',render);
const rectRoom=(w,d,h)=>root.kitchenReadRoom({p:[{x:0,y:0},{x:w,y:0},{x:w,y:d},{x:0,y:d}],h,mode:'rect'});
function applyExample(room,items,wall=0){if(pilotOpen)pilotClose();placed=[];bound=null;root.kitchenApplyRoom(room);placed=items;bound=signature(room.g);edit(-1);$('kpWall').value=wall;render();}
$('kExample').onclick=()=>{
 if(readOnly)return;const b=read('kExampleUpper');if(!Number.isInteger(b)||b<850||b>1565){$('kExampleError').textContent='أدخل ارتفاعًا من ٨٥٠ إلى ١٥٦٥ مم حتى تتسع الوحدات فوق العلوية داخل غرفة المثال.';$('kExampleUpper').setAttribute('aria-invalid','true');$('kExampleUpper').focus();return;}
 const room=rectRoom(4200,3300,2800), mk=(t,o,w,d,h,b)=>({t,o,w,d,h,b,wall:0,inset:0}),top=Math.max(2200,b+780);
 const list=[mk('double',0,1000,598,760,0),mk('drawer',1000,900,598,760,0),mk('single',1900,500,598,760,0),mk('sink',2400,900,598,760,0),mk('wall',0,950,348,780,b),mk('wall',950,950,348,460,b),mk('wall',1900,800,348,760,b),mk('top',0,950,598,455,top),mk('top',950,950,598,455,top),mk('top',1900,800,598,455,top)];
 const good=[];for(const u of list){const err=check(u,room.g,good,-1);if(err){$('kExampleError').textContent=err;return;}good.push(u);}
 ask('تحميل المثال التجريبي هيستبدل مقاسات الغرفة وتفاصيل الموقع والوحدات الحالية. بيانات المشروع المحفوظ لن تتغيّر إلا لو حفظت من جديد.',()=>applyExample(room,good),undefined,'حمّل المثال');
};
$('kExampleUpper').oninput=()=>{$('kExampleError').textContent='';$('kExampleUpper').removeAttribute('aria-invalid');};

$('dmView').hidden=!['http:','https:'].includes(location.protocol);if($('dmView').hidden)$('dmView').style.display='none';
$('dmLoad').onclick=()=>{if(!readOnly)ask('تحميل مرجع الدمام هيستبدل البلان والوحدات الحالية. النسخة المحفوظة لن تتغيّر إلا لو حفظت.',loadDammam);};
function loadDammam(){const room=rectRoom(3340,3794,2780),g=room.g,staged=[];for(const u of window.dammamLayout){const error=check(u,g,staged,-1);if(error){$('dmStatus').textContent=u.label+' · '+error;return;}staged.push({...u});}applyExample(room,staged);$('dmStatus').textContent=staged.length+' وحدة قابلة للتعديل، منها ركنان مستوردان من STEP بالهندسة الأصلية، مع تعديل الطول من جهة الضلفة. البلان للمعاينة، مش رفع موقع.';};
$('dmTopToggle').addEventListener('change',render);
function arm(t){armed=t;command=null;ghost(null);catalogBar.querySelectorAll('[data-catalog-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.catalogType===t)));signal('catalog-armed',t);if(t){live.dataset.error='false';live.textContent='اضغط على مكان الوحدة على الحيطة أو اختار «أضف في أول مكان مناسب».';}else live.textContent='';}
function nearest(u,i,g,near=null){const ws=walls(g);const candidates=u.t==='cornerL'?assist.cornerAt(u,ws,u.wall,near??0):[u];for(const v of candidates){const q=assist.placement(v,{ws,g,units:placed,blocks,skip:i,error:dragError,near});if(q)return q;}return null;}
function autoPlace(t){if(!editingAllowed()||formDirty)return;const g=roomState().room,u={...fromCatalog(t),wall:+$('kpWall').value};mountUpper(u);const v=nearest(u,-1,g);if(v){if(isUpper(v)){mountUpper(v);if(dragError(v,g,-1))return repair(v,-1,g,dragError(v,g,-1));}arm(null);apply(v,-1,g);}else repair(u,-1,g,'مفيش مكان مناسب على الحيطة دي للمقاس الحالي. جرّب حيطة تانية أو مقاس أصغر.');}
function apply(u,i,g){if(readOnly||dragError(u,g,i))return false;if(i<0&&placed.length>=48){live.textContent='الحد الأقصى ٤٨ وحدة.';return false;}if(i<0){placed.push(u);dragSelection=placed.length-1;}else{placed[i]=u;dragSelection=i;}bound=signature(g);$('kpWall').value=String(u.wall);if(pilotOpen&&editing===i)edit(i);else if(pilotOpen){pilotClose();edit(-1);}render();window.kitchenPreview3D.highlight(dragSelection);signal('selection',dragSelection);signal('unit-placement',{added:i<0});placedStatus(u);return true;}
let successTimer;function placedStatus(u){clearTimeout(successTimer);live.dataset.error='false';live.textContent=`حيطة ${u.wall+1} · بداية ${fmt(u.o)} مم · عرض ${fmt(u.w)} مم`;const text=live.textContent;successTimer=setTimeout(()=>{if(live.textContent===text)live.textContent='';},2200);}
function repair(u,i,g,error){live.dataset.error='true';live.replaceChildren(error+' لم يتغير التوزيع. ');const v=nearest(u,i,g,u.o);if(v){const b=el('button','kApplyRepair','التصق بأقرب مكان صالح: '+fmt(v.o)+' مم');b.type='button';b.onclick=()=>{ghost(null);apply(v,i,g);};live.append(b);}}
function insertOrRepair(u,g,error){if(error)repair(u,-1,g,error);else apply(u,-1,g);}
function propose(u,i,svg,label){const view=drawing.get(svg);if(!view)return;if(!u){live.dataset.error='true';live.textContent='ملقيناش زاوية داخلية مناسبة على الحيطة دي.';return;}command=null;const error=dragError(u,view.g,i);ghost({u,i,view,svg,error});if(error){repair(u,i,view.g,error);return;}const controls=el('span','','');for(const [t,fn] of [[label,()=>{ghost(null);apply(u,i,view.g);}],['متابعة التعديل',()=>{ghost(null);live.textContent='لم يتغير التوزيع.';}]]){const b=el('button','',t);b.type='button';b.onclick=fn;controls.append(b);}live.append(controls);}
function action(k,svg=plan){const i=dragSelection,u=placed[i];if(!u||!editingAllowed())return;if(k!=='size'&&formDirty){live.textContent='احفظ تعديل الوحدة الحالي أو الغه الأول.';return;}const g=roomState().room,ws=walls(g);arm(null);if(k==='size'){pilotStart(i);return;}if(k==='move'){command={mode:'move',i};live.textContent='اسحب الوحدة، أو اضغط على المكان الجديد للمعاينة.';return;}if(k==='flip'){const mirrored=assist.flipCorner(u,ws);if(!mirrored){live.textContent='قلب الركن في نفس مكانه مش صالح مع الحيطة دي. الوحدة الأصلية لم تتغيّر.';return;}propose(mirrored,i,svg,'اقلب الركن في مكانه');return;}if(k==='rotate'){const wall=(u.wall+1)%ws.length;if(u.t==='cornerL'){propose(assist.turnCorner(u,ws),i,svg,'ثبّت الدوران حول الركن');return;}const at={...u,wall,o:0,inset:0};propose(at,i,svg,'ثبّت الدوران للحيطة '+(wall+1));return;}if(k==='duplicate'){const v={...structuredClone(u)};delete v.label;delete v.ref;delete v.source;const q=nearest(v,-1,g);if(q)propose(q,-1,svg,'أضف النسخة هنا');else repair(v,-1,g,'مفيش مكان لنسخة على الحيطة دي.');return;}if(k==='delete')ask('تحذف الوحدة المختارة من التوزيع؟',()=>{pilotClose();placed.splice(i,1);if(!placed.length)bound=null;dragSelection=-1;edit(-1);render();signal('selection',-1);},undefined,'احذف الوحدة');}
function widthPreset(w,svg=plan){const i=dragSelection,u=placed[i];if(!u||!editingAllowed())return;if(formDirty&&editing===i){$('kpWidth').value=String(w);$('kpWidth').dispatchEvent(new Event('input',{bubbles:true}));return;}if(formDirty){live.textContent='طبّق تعديل الوحدة المفتوحة أو الغه الأول.';return;}const g=roomState().room;const a={...u,w,o:u.cornerSide==='right'?u.o+u.w-w:u.o};const error=dragError(a,g,i);if(error)repair(a,i,g,error);else apply(a,i,g);}
for(const [field,key] of [['kpWidth','w'],['kpDepth','d'],['kpOffset','o'],['kpInset','inset'],['kpHeight','h'],['kpBottom','b']])$(field).addEventListener('input',()=>{
 if(editing<0||readOnly)return;const prior=placed[editing],g=roomState().room,svg=plan.getClientRects().length?plan:elevation,view=drawing.get(svg);if(!prior||g.error||!view)return;
 const u={...prior,w:read('kpWidth'),d:read('kpDepth'),o:read('kpOffset'),inset:read('kpInset'),h:read('kpHeight'),b:read('kpBottom')};if(prior.cornerSide==='right'&&u.o===prior.o&&u.w!==prior.w)u.o=prior.o+prior.w-u.w;if(prior.stack)u.stack={...u.stack,total:u.stack.plinth+u.h+u.stack.top};
 if(![u.w,u.d,u.o,u.inset,u.h,u.b].every(Number.isFinite)){ghost(null);return;}const msg=dragError(u,g,editing);ghost({u,i:editing,view,svg,error:msg});if(msg){const near=nearest(u,editing,g,u.o);if(near){const b=el('button','kNumericRepair',`اضبط البداية على ${fmt(near.o)} مم`);b.type='button';b.onclick=()=>{$('kpOffset').value=near.o;$('kpOffset').dispatchEvent(new Event('input',{bubbles:true}));};live.append(b);}}
});
function capture(){const {room:g}=roomState();return {format:'step-tool-furniture-v1',room:!pendingMeasured&&(!bound||bound===signature(g))?root.kitchenCaptureRoom():null,items:structuredClone(placed),settings:Object.fromEntries(Object.keys(limits).map(k=>[k,read(k)])),referenceTop:$('dmTopToggle').checked};}
const defaultSettings=Object.fromEntries(Object.keys(limits).map(k=>[k,read(k)]));
function parse(data){if(!data||data.format!=='step-tool-furniture-v1'||!data.room)throw Error('كمّل مقاسات الغرفة أو ارجع للبلان المرتبط بالوحدات قبل الحفظ.');const room=root.kitchenReadRoom(data.room);if(room.mode==='custom'&&data.items?.length)throw Error('توزيع الوحدات يحتاج غرفة متعامدة.');const items=readItems(data.items,room.g),settings={...defaultSettings};if(data.settings!==undefined){for(const [k,[lo,hi]] of Object.entries(limits)){const n=data.settings?.[k];if(!Number.isFinite(n)||n<lo||n>hi)throw Error('راجع إعدادات اللوح والفواصل قبل الحفظ.');settings[k]=n;}}return {room,items,settings,referenceTop:data.referenceTop===true};}
function restore(data,{review=false}={}){recentTop=null;approvedRoom=null;migration=null;pendingMeasured=null;dragSelection=-1;arm(null);signal('selection',-1);live.textContent='';$('k3EditStatus').textContent='';readOnly=review;document.body.classList.toggle('kReviewMode',review);if(pilotOpen)pilotClose();placed=[];bound=null;const config=data?.settings||defaultSettings;for(const k of Object.keys(limits)){$(k).value=config[k];$(k).readOnly=review;}$('dmTopToggle').checked=!!data?.referenceTop;$('kExampleUpper').value=upperBottom;$('kExampleUpper').oninput();$('kpOffset').value=0;$('kpInset').value=0;if(data){root.kitchenApplyRoom(data.room);placed=data.items;bound=placed.length?signature(data.room.g):null;const last=placed.findLast(u=>u.t==='top');if(last)recentTop=[last.w,last.d,last.h,last.b];}else root.kitchenBlankRoom();edit(-1);announce('');render();}
// Focus editing uses the established kitchen model and never writes or saves remotely.
function focusData(i){const u=placed[i];if(!u||!editingAllowed()||pendingMeasured||appliance.is(u))return null;const heights=dg.fronts(u,read('kbT'),refs(u)?.faceH);return {i,label:unitTitle(u,i),w:u.w,h:u.h,t:u.t,fronts:heights,source:u.drawer?.mode==='source',customFronts:Object.keys(u.outline||{}).concat(Object.keys(u.opening||{}),Object.keys(u.partShift||{})).some(k=>/^DrawerFront_/.test(k)),stamp:JSON.stringify([signature(roomState().room),u])};}
function focusSelect(i){if(!focusData(i)||formDirty||envDirty||pilotOpen)return false;dragSelection=i;signal('selection',i);window.kitchenPreview3D.highlight(i,true);return true;}
function focusEdit(i,stamp,type,value){const d=focusData(i),u=placed[i],g=roomState().room;if(!d||i!==dragSelection||stamp!==d.stamp||pilotOpen||formDirty||envDirty||g.error)return {error:'الوحدة أو البلان اتغيّر. اقفل التعديل واختار الوحدة من جديد.'};let next;
 if(type==='width'){if(!Number.isFinite(value)||value<120)return {error:'أدخل عرضًا صالحًا لا يقل عن ١٢٠ مم.'};if(value===u.w)return {ok:true};next={...u,w:value,o:u.cornerSide==='right'?u.o+u.w-value:u.o};}
 else if(type==='fronts'){if(d.source||d.customFronts||!Array.isArray(value)||!d.fronts.length||value.length!==d.fronts.length||value.some(v=>!Number.isFinite(v)||v<=0))return {error:'مقاسات الواجهات غير صالحة لهذا النوع من الوحدة.'};if(value.every((v,j)=>Math.abs(v-d.fronts[j].h)<.00001))return {ok:true};next={...u,drawer:{mode:'custom',runner:u.drawer?.runner||'',length:u.drawer?.length??null,heights:value}};}
 else return {error:'التعديل غير معروف.'};const error=dragError(next,g,i);if(error)return {error};if(!apply(next,i,g))return {error:'لم يتغيّر التوزيع.'};window.kitchenPreview3D.highlight(i,true);return {ok:true};}
window.MihwarKitchenModel=Object.freeze({capture,parse,restore,focusData,focusSelect,focusEdit,setApplianceEditor,hasAppliances:()=>placed.some(appliance.is),shopReady:()=>!placed.some(appliance.is)&&!!placed.length&&!pendingMeasured&&!formDirty&&bound===signature(roomState().room)&&!!root.kitchenCaptureRoom(),stageMeasured(source,confirmCurrent){if(readOnly||formDirty||pendingMeasured||!capture().room||!source?.room?.survey)return false;const cfg=root.kitchenReadRoom(source.room);if(cfg.mode==='custom')return false;approvedRoom=cloneRoom(capture().room);bound=signature(roomState().room);pendingMeasured={title:source.title,version:source.version,key:null,confirmCurrent};committingRoom=true;root.kitchenApplyRoom(cfg);pendingMeasured.key=JSON.stringify(root.kitchenCaptureRoom());committingRoom=false;render();migrateStart.click();return true;},layoutStatus,live,undoBtn,overview,autoPlace,action,widthPreset,activeUnit:()=>placed[dragSelection]||null,cancelGesture(){if(gesture)end({pointerId:gesture.id},true);ghost(null);},setPinching(v){pinching=v;},setMeasureLock(v){measureLock=v;},repaint:()=>paint(roomState().room,+$('kpWall').value),formDirty:()=>formDirty||envDirty,discardForm:()=>{if(envDirty)selectEnvelope(envIndex);if(pilotOpen)pilotClose();edit(-1);},setLayer(k,on){if(Object.hasOwn(layerState,k)){layerState[k]=on;paint(roomState().room,+$('kpWall').value);}}});
root.addEventListener('room-plan-change',()=>{if(committingRoom)return;setError('');live.textContent='';render();});tab('kitchen');render();
})();
