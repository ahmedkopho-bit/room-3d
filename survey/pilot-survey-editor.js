/* Account-backed survey editor. The signed-in portal owns HTTP and never sends an access token into this frame. */
(()=>{'use strict';
const focusCss=document.createElement('link');focusCss.rel='stylesheet';focusCss.href=new URL('pilot-survey-layout-r1.css',document.currentScript.src).href;document.head.append(focusCss);
const $=id=>document.getElementById(id),M=window.MihwarSurveyModel,C=window.MihwarSurveyExports,Site=window.MihwarSite;
const clone=M.clone,opt=(v,t)=>new Option(t,v),fmt=(x,k=1)=>Number(x.toFixed(k)).toLocaleString('en-GB',{maximumFractionDigits:k}), modeAr={rect:'مستطيل',L:'L',U:'U',orth:'شطرة متعامدة',free:'حر / مائل'},modeFilename={rect:'rectangle',L:'L',U:'U',orth:'orthogonal',free:'freeform'};
const insetLabel=document.createElement('label'),insetInput=document.createElement('input');insetLabel.dataset.field='inset';insetLabel.append('البعد للداخل من الحيطة مم ',insetInput);insetInput.id='inset';insetInput.type='number';insetInput.min='0';insetInput.step='any';document.querySelector('[data-field=depth]').after(insetLabel);
const parkedBox=document.createElement('section');parkedBox.className='survey-parked';parkedBox.hidden=true;$('itemList').after(parkedBox);
const suCreate=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const planCard=$('plan').closest('.canvasCard'),elevCard=$('elev').closest('.canvasCard'),geo=$('geometryTitle').closest('.box'),site=$('featureTitle').closest('.box'),fields=$('featureType').closest('.featureForm');
const focusSurvey=suCreate('section','','box suFocus'),suGrid=suCreate('div','','suGrid'),suSide=suCreate('aside','','suSide'),suMain=suCreate('div','','suMain'),suInputs=suCreate('div','','suInputs'),suWalls=suCreate('div','','suWalls'),suTypes=suCreate('div','','suTypes'),suItems=suCreate('div','','suItems'),suTag=suCreate('span','','suTag'),suAdvanced=suCreate('details','','suAdvanced');
const suTitle=elevCard.querySelector('h3');suTitle.id='suElevTitle';focusSurvey.setAttribute('aria-labelledby',suTitle.id);
const suButton=(label,fn,active=false)=>{const b=suCreate('button',label,'light');b.type='button';b.onclick=fn;b.setAttribute('aria-pressed',String(active));return b;};
planCard.querySelector('h3').textContent='اختيار الحيطة';planCard.querySelector('.canvasHead span').hidden=true;planCard.querySelector('p').hidden=true;
elevCard.querySelector('.canvasHead').append(suTag);$('wallChoice').hidden=true;suAdvanced.append(suCreate('summary','نوع العنصر وموقعه'));elevCard.querySelector('p').hidden=true;
for(const key of ['offset','itemWidth','itemHeight','bottom','depth','inset'])suInputs.append($(key).closest('label'));
for(const key of ['applyFeature','cancelFeature'])suInputs.append($(key));suInputs.append($('siteStatus'));
const safePick=fn=>{if(pendingFields.size){note('اعتمد القيم الحالية أو الغِ تعديل العنصر قبل اختيار عنصر أو حيطة تانية.',true,'siteStatus');return;}fn();};
suAdvanced.append(fields);suSide.append(planCard,suWalls,suCreate('h3','عناصر على الحيطة'),suTypes,suItems,suAdvanced);suMain.append(elevCard,suInputs);suGrid.append(suSide,suMain);focusSurvey.append(suGrid);geo.before(focusSurvey);site.querySelector('p').textContent='العناصر المسجلة على الحيطان، والعناصر التي تحتاج مراجعة بعد تغيير شكل الغرفة.';
$('offset').closest('label').firstChild.textContent='من الركن (مم)';$('itemWidth').closest('label').firstChild.textContent='عرض العنصر (مم)';$('itemHeight').closest('label').firstChild.textContent='ارتفاع العنصر (مم)';
function startSurveyFeature(type){safePick(()=>{feature=parkedFeature=null;$('featureType').value=type;paint();suAdvanced.open=type==='socket';const input=type==='none'?$('applyFeature'):$('offset');input.focus({preventScroll:true});});}
function paintSurveyFocus(w,f,pending){const chosen=w.find(x=>x.id===wall);suTitle.textContent=`واجهة الحيطة ${wall}`;if(pending)suAdvanced.open=true;suTag.textContent=pending?`${pending.item.id} · يحتاج ربطًا`:f?`${M.kinds[f.t][0]} · ${f.id}`:`${fmt(chosen.len)} مم`;suWalls.replaceChildren(...w.map(x=>suButton(x.id,()=>safePick(()=>setWall(x.id)),x.id===wall)));
 const t=$('featureType').value;suTypes.replaceChildren(...[['door','+ باب'],['window','+ شباك'],['socket','+ خدمة']].map(([kind,label])=>{const b=suButton(label,()=>startSurveyFeature(kind),!f&&!pending&&(kind==='socket'? !['door','window','none'].includes(t):t===kind));b.disabled=!!pending;return b;}));
 const found=d.items.filter(x=>x.wallId===wall);suItems.replaceChildren(...found.map(x=>suButton(`${x.id} · ${M.kinds[x.t][0]}`,()=>safePick(()=>setFeature(x.id)),x.id===feature)));suItems.hidden=!found.length;const byDoor=t==='door';$('itemWidth').closest('label').firstChild.textContent=byDoor?'عرض الباب (مم)':t==='window'?'عرض الشباك (مم)':'عرض العنصر (مم)';$('itemHeight').closest('label').firstChild.textContent=byDoor?'ارتفاع الباب (مم)':t==='window'?'ارتفاع الشباك (مم)':'ارتفاع العنصر (مم)'; }
const pendingFields=new Set(), stagedGeometry=['width','length','height','thickness','slab','wallLength','coords'], stagedFeature=['offset','itemWidth','itemHeight','depth','bottom','inset'];
for(const id of [...stagedGeometry,...stagedFeature])$(id).addEventListener('input',()=>{pendingFields.add(id);if(stagedFeature.includes(id))$('cancelFeature').hidden=false;});
function requireApplied(){if(!pendingFields.size)return;const id=pendingFields.values().next().value;throw Error(stagedFeature.includes(id)?'في قيم عنصر لسه ما اتعمدتش. اضغط سجّل أو اعتمد تعديل العنصر أو الغِ التعديل قبل الحفظ أو التصدير.':'في مقاسات لسه ما اتعمدتش. اضغط زر الاعتماد المقابل قبل الحفظ أو التصدير.');}
let d=M.empty(),prior=[],next=[],wall=d.walls[0],corner=0,feature=null,parkedFeature=null,drag=null,pendingCoords=null,api=null,active=null,baseline='',versionConflict=false,timer=0,job=null,online=false,loadingList=false,cursor=null;
const snapshot=()=>JSON.stringify(M.exportJSON(d));
function note(s='',error=false,target='notice'){$(target).textContent=s;$(target).classList.toggle('error',error);}
function dialog(message,details=[],yes='اعتمد'){const box=$('confirm');if(box.open)box.close('no');$('dialogMessage').textContent=message;$('dialogDetails').replaceChildren(...details.map(s=>{const q=document.createElement('li');q.textContent=s;return q;}));$('confirmYes').textContent=yes;return new Promise(resolve=>{box.addEventListener('close',()=>resolve(box.returnValue==='yes'),{once:true});box.showModal();$('confirmNo').focus();});}
$('confirmYes').onclick=()=>$('confirm').close('yes');$('confirmNo').onclick=()=>$('confirm').close('no');
function commit(value,msg){if(JSON.stringify(value)===JSON.stringify(d)){paint();note('القيم دي مطابقة للنسخة المعتمدة.');return false;}prior.push(d);if(prior.length>120)prior.shift();next=[];d=value;pendingCoords=null;paint();note(msg);schedule();return true;}
function history(reapply){const from=reapply?next:prior,to=reapply?prior:next;if(!from.length||drag)return;to.push(d);d={...from.pop(),name:d.name};pendingCoords=null;paint();note(reapply?'تمت إعادة التعديل.':'تم التراجع عن آخر تعديل.');schedule();}
function guarded(fn,target='notice'){return (...a)=>{try{return fn(...a);}catch(e){note(e.message,true,target);}};}
function geometryOnly(v){M.geometry(v);return v;}
function check(v){geometryOnly(v);const hits=M.issues(v);if(hits.length)throw Error(hits[0].message);return v;}
async function migrate(v,unmapped=[],msg='اتحدّث البلان.'){try{geometryOnly(v);const before=d,{out,warnings}=M.quarantine(before,v),list=[...unmapped,...warnings];
 if(list.length){if(!await dialog('فيه عناصر مكانها ما بقاش صالح على البلان الجديد. هنحتفظ بأبعادها ومكانها السابق في قائمة المراجعة بدل حذفها. تقدر تربط كل عنصر في مكان جديد بعد الاعتماد.',list.map(x=>x.message),'اعتمد واحتفظ بالعناصر')||before!==d){paint();return false;}}
 check(out);commit(out,list.length?`${msg} فيه ${list.length} عنصر محفوظ للمراجعة.`:msg);return true;}catch(e){note(e.message,true);syncShape();return false;}}

const syncShape=()=>{$('shape').value=d.mode;};
$('shape').onchange=async()=>{const mode=$('shape').value;syncShape();if(mode===d.mode)return;if(mode==='free'){commit({...clone(d),mode},'الشكل نفسه محفوظ. تقدر تحرّك أي ركن بحرية.');return;}if(mode==='orth'){
 if(!Site.axisAligned(d.p)){note('البلان فيه حيطة مائلة. اضبط الإحداثيات أو استمر في الشكل الحر.',true);return;}
 commit({...clone(d),mode},'اتحفظت نفس الإحداثيات كشطرة متعامدة.');return;}
 const {W,L}=Site.extent(d.p),p=M.preset(mode,W,L);const {out,dropped}=M.alter(d,p,mode);await migrate(out,dropped,`تم اعتماد شكل ${modeAr[mode]} وتحديث قائمة الحيطان والأبعاد.`);};
$('undo').onclick=()=>history(false);$('redo').onclick=()=>history(true);
window.addEventListener('keydown',e=>{if($('work').hidden||$('confirm').open||e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey||!['z','y'].includes(e.key.toLowerCase()))return;e.preventDefault();
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement){paint();note('اتلغت قيمة الحقل غير المعتمدة. اختار تراجع أو إعادة لتغيير هندسة المشروع.');return;}
 history(e.shiftKey||e.key.toLowerCase()==='y');});
$('applyDims').onclick=guarded(()=>{const W=$('width').valueAsNumber,L=$('length').valueAsNumber,h=$('height').valueAsNumber,thickness=$('thickness').valueAsNumber,slab=$('slab').valueAsNumber;
 if(!M.validNumber(thickness,30,600)||!M.validNumber(slab,30,600))throw Error('سمك الحيطة والبلاطة بين 30 و600 مم.');
 const v={...clone(d),h,thickness,slab};if(v.mode==='rect')v.p=M.preset('rect',W,L);return migrate(v,[],'تم اعتماد الأبعاد بالمليمتر.');});
for(const id of ['width','length','height','thickness','slab'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter')$('applyDims').click();});
for(const key of ['floor','ceiling'])$(key).onchange=()=>commit({...clone(d),[key]:$(key).checked},'اتحدّث اختيار أجسام STEP.');
$('applyWall').onclick=guarded(()=>{const i=d.walls.indexOf(wall);return migrate(M.changeLength(d,i,$('wallLength').valueAsNumber),[],`تم تعديل طول ${wall}.`);});
$('wallLength').addEventListener('keydown',e=>{if(e.key==='Enter')$('applyWall').click();});
$('addCorner').onclick=()=>{try{const i=d.walls.indexOf(wall);if(d.p.length>=24)throw Error('الحد الأقصى 24 حيطة.');const w=M.walls(d)[i],p=w.at(w.len/2,Math.min(250,w.len/5)),pts=d.p.slice();pts.splice(i+1,0,M.pt(M.snap(p.x),M.snap(p.y)));const {out,dropped}=M.alter(d,pts,'free');corner=i+1;migrate(out,dropped,'تمت إضافة نقطة على الحيطة. اسحبها لتعديل مكانها.');}catch(e){note(e.message,true);}};
$('removeCorner').onclick=()=>{try{const {out,dropped}=M.remove(d,corner);migrate(out,dropped,'اتحذف الركن واتدمجت الحيطتان المتجاورتان.');}catch(e){note(e.message,true);}};
$('applyCoords').onclick=()=>{try{const fields=$('coords').value.trim().split(/[;\n]+/u),p=fields.map(s=>{const a=s.trim().split(/\s*,\s*/);if(a.length!==2||a.some(x=>!x.trim()||!Number.isFinite(Number(x))))throw Error('كل ركن يحتاج قيمتين X,Y، وبين الأركان فاصلة منقوطة.');return M.pt(Number(a[0]),Number(a[1]));});
 let mode=d.mode;if(mode==='rect'&&!(p.length===4&&Site.axisAligned(p)))mode='orth';if((mode==='L'&&p.length!==6)||(mode==='U'&&p.length!==8))mode='orth';if(mode!=='free'&&!Site.axisAligned(p)){pendingCoords=p;$('applyFree').hidden=false;throw Error('فيه حيطة مائلة. اضغط «اعتمد نفس الإحداثيات كشكل حر» عشان ما تعيدش الإدخال.');}
 const result=M.alter(d,p,mode);if(mode==='rect'){try{M.geometry(result.out);}catch{const moved=M.alter(d,p,'orth');migrate(moved.out,moved.dropped);return;}}migrate(result.out,result.dropped);
 }catch(e){note(e.message,true);}};
$('applyFree').onclick=()=>{if(!pendingCoords)return;const {out,dropped}=M.alter(d,pendingCoords,'free');migrate(out,dropped,'اتعمدت نفس الإحداثيات كشكل حر.');};
$('coords').oninput=()=>{pendingCoords=null;$('applyFree').hidden=true;};
$('wallChoice').onchange=()=>setWall($('wallChoice').value);$('cornerChoice').onchange=()=>{corner=Number($('cornerChoice').value);draw(d);};
function setWall(id,focus=false){wall=id;parkedFeature=null;feature=d.items.find(f=>f.id===feature&&f.wallId===id)?.id||null;paint();if(focus){$('wallLength').focus({preventScroll:true});$('wallLength').select();}}
function setupFeatures(){for(const [v,t] of Object.entries(M.kinds))$('featureType').append(opt(v,t[0]));}
function featureFields(reset=false){const t=$('featureType').value,f=M.kinds[t],item=d.items.find(f=>f.id===feature)||d.parked?.find(p=>p.item.id===parkedFeature)?.item;if(!f)return;
 if(reset){$('offset').value=item?.offset??200;$('itemWidth').value=item?.width??f[2]??'';$('itemHeight').value=item?.height??f[3]??'';$('bottom').value=item?.bottom??Math.max(0,Math.min(d.h-100,f[4]??0));$('depth').value=item?.depth??f[5]??'';$('inset').value=item?.inset??f[6]??0;}
 for(const key of ['offset','itemWidth','bottom','itemHeight','depth','inset'])document.querySelector(`[data-field=${key}]`).hidden=t==='none'||key==='inset'&&!M.offsetKind(t)||key==='itemHeight'&&t==='gypsum'||key==='depth'&&M.opening(t)||key==='bottom'&&['door','skirting'].includes(t);
 $('applyFeature').textContent=parkedFeature?`اربط ${parkedFeature} في الموقع الجديد`:item?`اعتمد تعديل ${item.id}`:'+ سجّل العنصر';$('cancelFeature').hidden=!item;
}
$('featureType').onchange=()=>{if(parkedFeature){$('featureType').value=d.parked.find(p=>p.item.id===parkedFeature).item.t;return;}if(feature){const prev=feature;feature=null;featureFields(true);feature=prev;featureFields(false);}else featureFields(true);paintSurveyFocus(M.walls(d),d.items.find(x=>x.id===feature),null);};
$('cancelFeature').onclick=()=>{feature=parkedFeature=null;paint();note('',false,'siteStatus');};
$('applyFeature').onclick=guarded(()=>{const v=clone(d),t=$('featureType').value,id=parkedFeature||feature||'S'+v.featureSeq++,wallId=$('featureWall').value;if(!d.walls.includes(wallId))throw Error('اختار الحيطة الجديدة للعنصر الأول.');
 if(!feature&&!parkedFeature&&d.items.length+(d.parked?.length||0)>=48)throw Error('الحد الأقصى 48 عنصرًا.');const value={id,t,wallId};
 if(t!=='none'){value.offset=$('offset').valueAsNumber;value.width=$('itemWidth').valueAsNumber;value.bottom=['door','skirting'].includes(t)?0:$('bottom').valueAsNumber;value.depth=M.opening(t)?1:$('depth').valueAsNumber;if(t!=='gypsum')value.height=$('itemHeight').valueAsNumber;if(M.offsetKind(t))value.inset=$('inset').valueAsNumber;}
 const j=v.items.findIndex(x=>x.id===id);if(j<0)v.items.push(value);else v.items[j]=value;if(parkedFeature)v.parked=v.parked.filter(p=>p.item.id!==parkedFeature);check(v);wall=wallId;parkedFeature=null;feature=id;commit(v,`تم تسجيل ${id} على ${wallId}.`);note('',false,'siteStatus');},'siteStatus');
for(const id of ['offset','itemWidth','itemHeight','depth','bottom','inset'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter')$('applyFeature').click();});
function setFeature(id){const f=d.items.find(f=>f.id===id);if(!f)return;parkedFeature=null;feature=id;wall=f.wallId;paint();note('',false,'siteStatus');}
const el=(tag,v,attrs={},s)=>{const o=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,n] of Object.entries(attrs))o.setAttribute(k,n);if(s!==undefined)o.textContent=s;v.append(o);return o;};
const text=(v,x,y,s,cls='svg-text',a='middle')=>el('text',v,{x,y,class:cls,'text-anchor':a},s);
const line=(v,a,b,cl,x={})=>el('line',v,{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:cl,...x});
const xy=M.pt, coords=p=>p.map(q=>`${q.x},${q.y}`).join(' '),topOf=(f,d)=>f.t==='gypsum'?d.h:f.bottom+f.height;
function planT(p){const ax=Math.min(...p.map(q=>q.x)),ay=Math.min(...p.map(q=>q.y)),{W,L}=Site.extent(p),scale=Math.min(510/W,304/L),x0=(640-W*scale)/2,y0=(420+L*scale)/2;return {scale,map:q=>xy(x0+(q.x-ax)*scale,y0-(q.y-ay)*scale),back:q=>xy(ax+(q.x-x0)/scale,ay+(y0-q.y)/scale)};}
function elevT(w,h){const scale=Math.min(450/w.len,300/h),x0=(540-w.len*scale)/2,y0=(420+h*scale)/2;return {scale,map:q=>xy(x0+q.x*scale,y0-q.y*scale),back:q=>xy((q.x-x0)/scale,(y0-q.y)/scale)};}
let transforms={};
const narrowDiagram=matchMedia('(max-width: 460px)');
narrowDiagram.addEventListener('change',()=>{if(api&&!drag)draw(d);});
function draw(a){const narrow=narrowDiagram.matches, p=$('plan'),v=$('elev'),ws=M.walls(a),T=drag?.pt||planT(a.p),w=ws.find(w=>w.id===wall)||ws[0],U=drag?.et||elevT(w,a.h),q=T.map;
 transforms={pt:T,et:U};p.replaceChildren();v.replaceChildren();
 el('polygon',p,{points:coords(a.p.map(q)),class:'outline'});
 for(const z of ws){const A=q(z.a),B=q(z.b),m=q(z.at(z.len/2,-200)),hat=z.id===wall;line(p,A,B,hat?'selected-wall':'guide');
  const width=narrow?63:82,mx=Math.max(38,Math.min(602,m.x-(Math.abs(z.n.x)>.55?20*z.n.x:0))), x=mx-width/2,height=narrow?34:20,y=m.y-(narrow?16:8);el('rect',p,{x,y,width,height,rx:7,class:`wall-label${hat?' sel':''}`,'data-handle':'label','data-id':z.id});text(p,mx,m.y+(narrow?9:6),narrow?z.id:`${z.id} · ${fmt(z.len,1)}`,'svg-small');}
 for(const z of ws)line(p,q(z.a),q(z.b),'wall-hit',{'data-handle':'wall','data-id':z.id});
 for(const f of a.items){if(f.t==='none')continue;const z=ws.find(w=>w.id===f.wallId);if(!z)continue;const color=M.kinds[f.t][1],inset=f.inset||0,A=q(z.at(f.offset,inset)),B=q(z.at(f.offset+f.width,inset));
  if(M.opening(f.t)){line(p,A,B,'feature-opening',{stroke:color,'stroke-width':7});line(p,A,B,'feature-hit',{stroke:'transparent','stroke-width':22,'data-handle':'feature','data-id':f.id});}
  else{const P=[z.at(f.offset,inset),z.at(f.offset+f.width,inset),z.at(f.offset+f.width,inset+f.depth),z.at(f.offset,inset+f.depth)].map(q);el('polygon',p,{points:coords(P),fill:color,stroke:color,class:'svg-feature','data-handle':'feature','data-id':f.id});line(p,A,B,'feature-hit',{stroke:'transparent','stroke-width':16,'data-handle':'feature','data-id':f.id});}
  if(feature===f.id)el('rect',p,{x:B.x-(narrow?14:7),y:B.y-(narrow?14:7),width:narrow?28:14,height:narrow?28:14,rx:2,stroke:color,class:'svg-grip','data-handle':'itemSize','data-id':f.id});
 }
 const center=xy(a.p.reduce((s,x)=>s+x.x,0)/a.p.length,a.p.reduce((s,x)=>s+x.y,0)/a.p.length);
 a.p.forEach((z,i)=>{const A=q(z),B=q(center),dx=B.x-A.x,dy=B.y-A.y,r=Math.hypot(dx,dy)||1;el('circle',p,{cx:A.x,cy:A.y,r:narrow?9:6.5,class:`corner${corner===i?' active':''}`});el('circle',p,{cx:A.x,cy:A.y,r:narrow?27:14,class:'corner-hit','data-handle':'corner','data-id':i});const t=narrow?33:19;text(p,A.x+t*dx/r,A.y+t*dy/r+(narrow?8:3),`P${i+1}`,'svg-small');});
 const A=U.map(xy(0,0)),B=U.map(xy(w.len,a.h));el('rect',v,{x:A.x,y:B.y,width:B.x-A.x,height:A.y-B.y,class:'outline'});
 for(let k=narrow?1000:500;k<a.h;k+=narrow?1000:500){const tick=U.map(xy(0,k));line(v,tick,xy(B.x,tick.y),'guide');const inward=narrow&&tick.x<65;text(v,tick.x+(inward?7:-6),tick.y+(narrow?7:4),String(k),'svg-small',inward?'start':'end');}
 text(v,(A.x+B.x)/2,B.y-(narrow?16:10),`${w.id} · ${fmt(w.len,1)} × ${fmt(a.h,1)} mm`);
 for(const f of a.items.filter(f=>f.wallId===w.id&&f.t!=='none')){const P=U.map(xy(f.offset,f.bottom)),Q=U.map(xy(f.offset+f.width,topOf(f,a))),color=M.kinds[f.t][1],wid=Q.x-P.x,hei=P.y-Q.y;
  el('rect',v,{x:P.x,y:Q.y,width:wid,height:hei,fill:color,stroke:color,class:feature===f.id?'svg-feature suSelected':'svg-feature','data-handle':'feature','data-id':f.id});
  if(wid<15||hei<15)el('rect',v,{x:P.x-5,y:Q.y-5,width:Math.max(10,wid+10),height:Math.max(10,hei+10),fill:'transparent','data-handle':'feature','data-id':f.id});
  text(v,(P.x+Q.x)/2,Q.y-(narrow?10:6),f.id,'svg-small');if(feature===f.id){const base=A.y,dx=(P.x+Q.x)/2,dy=base+18;line(v,xy(A.x,dy),xy(Q.x,dy),'suDimension');for(const x of [A.x,P.x,Q.x])line(v,xy(x,base),xy(x,dy+4),'suDimension');if(f.offset>=w.len*.08)text(v,(P.x+A.x)/2,dy+(narrow?19:13),fmt(f.offset)+' mm','suDimensionText');if(f.width>=w.len*.08)text(v,dx,dy+(narrow?19:13),fmt(f.width)+' mm','suDimensionText');const y=f.t==='gypsum'?P.y:Q.y;el('rect',v,{x:Q.x-(narrow?14:8),y:y-(narrow?14:8),width:narrow?28:16,height:narrow?28:16,rx:2,stroke:color,class:'svg-grip','data-handle':'itemSize','data-id':f.id});}
 }
}
function asPoint(e,svg){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());}
function stats(a,live=''){const ws=M.walls(a),w=ws.find(w=>w.id===wall)||ws[0];$('area').textContent=`المساحة ${fmt(Math.abs(M.signed(a.p))/1e6,4)} م²`;$('perimeter').textContent=`المحيط ${fmt(ws.reduce((s,w)=>s+w.len,0),2)} مم`;$('measureLive').textContent=live||`${w.id} · ${fmt(w.len,2)} مم · زاوية P${w.i+1} ${fmt(M.angle(a,w.i),2)}°`;}
for(const svg of [$('plan'),$('elev')]){
 svg.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-handle]');if(!el||e.button!==0||drag)return;const {handle,id}=el.dataset;if(handle==='label'){e.preventDefault();setWall(id,true);return;}
  parkedFeature=null;if(handle==='wall'){wall=id;feature=null;}else if(handle==='corner'){corner=Number(id);wall=d.walls[corner];feature=null;}else {const f=d.items.find(f=>f.id===id);if(!f)return;wall=f.wallId;feature=id;note('',false,'siteStatus');}
  const initial=asPoint(e,svg);drag={handle,id,base:d,start:initial,px:[e.clientX,e.clientY],pt:transforms.pt,et:svg.id==='elev'?transforms.et:null,pointer:e.pointerId,didMove:false};svg.setPointerCapture(e.pointerId);svg.classList.add('dragging');draw(d);e.preventDefault();});
 svg.addEventListener('pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;const {handle,id,base,start,pt,et}=drag;if(Math.hypot(e.clientX-drag.px[0],e.clientY-drag.px[1])<3&&!drag.didMove)return;drag.didMove=true;
  try{const pos=asPoint(e,svg),current=(et||pt).back(pos),before=(et||pt).back(start),delta=M.minus(current,before),idx=base.walls.indexOf(wall),w=M.walls(base)[idx];let v,live='';
   if(handle==='corner'){v=M.resized(base,Number(id),xy(base.p[Number(id)].x+delta.x,base.p[Number(id)].y+delta.y));}
   else if(handle==='wall'){v=M.resized(base,idx,xy(w.a.x+delta.x,w.a.y+delta.y),true);}
   else {v=clone(base);const f=v.items.find(f=>f.id===id),dx=et?delta.x:M.dot(delta,w.u);if(handle==='itemSize'){
       f.width=M.snap(f.width+dx);if(et&&f.t==='gypsum')f.bottom=M.snap(f.bottom+delta.y);else if(et)f.height=M.snap(f.height+delta.y);
     }else {f.offset=M.snap(f.offset+dx);if(!et&&M.offsetKind(f.t))f.inset=M.snap((f.inset||0)+M.dot(delta,w.n));if(et&&!['door','skirting'].includes(f.t))f.bottom=M.snap(f.bottom+delta.y);}
     live=`${f.id} · بداية ${fmt(f.offset)} · عرض ${fmt(f.width)} مم · منسوب ${fmt(f.bottom)} مم`;}
   geometryOnly(v);const issues=M.issues(v);drag.value=issues.length&&!['corner','wall'].includes(handle)?null:v;drag.error=issues[0]?.message;stats(v,live);draw(v);note(drag.error||'قراءة مباشرة. ارفع الإصبع أو زر الماوس لاعتماد التعديل.',!!drag.error);
  }catch(e){drag.value=null;drag.error=e.message;note(e.message,true);} });
 function release(e,cancel){if(!drag||drag.pointer!==e.pointerId)return;const old=drag;drag=null;svg.classList.remove('dragging');if(cancel||!old.value){paint();if(cancel)note('اتلغى السحب.');else if(old.error)note(old.error+' التعديل لم يُعتمد.',true);else if(old.handle==='wall')setWall(old.id,true);return;}
  if(['corner','wall'].includes(old.handle))void migrate(old.value,[],'تم اعتماد تعديل البلان.');else commit(old.value,'تم اعتماد تعديل العنصر.');}
 svg.addEventListener('pointerup',e=>release(e,false));svg.addEventListener('pointercancel',e=>release(e,true));svg.addEventListener('lostpointercapture',e=>release(e,true));
}
function paint(){pendingFields.clear();syncShape();const w=M.walls(d);if(!d.walls.includes(wall))wall=d.walls[0];if(corner>=w.length)corner=w.length-1;
 const {W,L}=Site.extent(d.p);for(const [id,v] of Object.entries({width:W,length:L,height:d.h,thickness:d.thickness,slab:d.slab,wallLength:Number(w.find(x=>x.id===wall).len.toFixed(3))}))$(id).value=v;
 $('width').readOnly=$('length').readOnly=d.mode!=='rect';$('floor').checked=d.floor;$('ceiling').checked=d.ceiling;$('name').value=d.name;
 $('undo').disabled=!prior.length;$('redo').disabled=!next.length;$('removeCorner').disabled=w.length<4;$('addCorner').disabled=w.length>=24;
 for(const id of ['wallChoice','featureWall']){$(id).replaceChildren(...w.map(v=>opt(v.id,`${v.id} · ${fmt(v.len,1)} مم`)));$(id).value=wall;}
 $('cornerChoice').replaceChildren(...w.map((_,i)=>opt(i,`P${i+1}`)));$('cornerChoice').value=corner;
 $('coords').value=d.p.map(q=>`${q.x},${q.y}`).join('; ');$('applyFree').hidden=!pendingCoords;
 $('wallRows').replaceChildren(...w.map(x=>{const r=document.createElement('tr'),label=document.createElement('td'),btn=document.createElement('button');btn.type='button';btn.textContent=x.id;btn.onclick=()=>setWall(x.id,true);label.append(btn);r.append(label);
  for(const txt of [fmt(x.len,4),`${fmt(M.angle(d,x.i),2)}°`]){const c=document.createElement('td');c.textContent=txt;r.append(c);}return r;}));
 const pending=d.parked?.find(p=>p.item.id===parkedFeature);if(!pending)parkedFeature=null;const f=d.items.find(f=>f.id===feature);if(!f)feature=null;if(pending){$('featureType').value=pending.item.t;$('featureWall').prepend(opt('','اختر الحيطة الجديدة'));$('featureWall').value='';}else if(f) {$('featureType').value=f.t;$('featureWall').value=f.wallId;}
 $('featureType').disabled=!!parkedFeature;featureFields(true);paintSurveyFocus(w,f,pending);
 $('itemList').replaceChildren(...d.items.map(f=>{const li=document.createElement('li'),txt=document.createElement('span'),b=document.createElement('button'),del=document.createElement('button');
  txt.textContent=`${f.id} · ${M.kinds[f.t][0]} · ${f.wallId}`+(f.t==='none'?'':` · بداية ${fmt(f.offset,3)} · ${fmt(f.width,3)} × ${fmt(topOf(f,d)-f.bottom,3)} مم · منسوب ${fmt(f.bottom,3)}`);
  b.textContent='تعديل';b.setAttribute('aria-label',`تعديل ${f.id}`);b.onclick=()=>setFeature(f.id);del.textContent='حذف';del.setAttribute('aria-label',`حذف ${f.id}`);del.onclick=()=>{commit({...clone(d),items:d.items.filter(x=>x.id!==f.id)},`اتحذف ${f.id}. تقدر ترجّعه بالتراجع.`);};li.append(txt,b,del);return li;}));
 parkedBox.hidden=!d.parked?.length;parkedBox.replaceChildren();if(!parkedBox.hidden){const heading=document.createElement('h3'),details=document.createElement('p'),rows=document.createElement('ul');heading.textContent='عناصر محتفظ بها للمراجعة';details.textContent='العناصر دي وأبعادها محفوظة مع المشروع، لكنها مش مرسومة على البلان الجديد. اربط كل عنصر بموقع مناسب قبل تصدير CAD أو نقل المقاسات للتصميم.';for(const p of d.parked){const f=p.item,li=document.createElement('li'),go=document.createElement('button');go.type='button';go.textContent='اختر موقعًا جديدًا لـ '+f.id;go.onclick=()=>{feature=null;parkedFeature=f.id;paint();$('featureWall').focus();};li.append(`${f.id} · ${M.kinds[f.t][0]} · ${f.wallId} · ${M.parkReasons[p.reason]}`+(f.t==='none'?'':` · ${fmt(f.width)} مم`),' ',go);rows.append(li);}parkedBox.append(heading,details,rows);}
 const hits=M.issues(d);let cadWarn='';try{if(d.parked?.length)throw Error('عناصر محفوظة تحتاج ربط بموقع جديد.');if(hits.length)throw Error(hits.map(x=>x.message).join(' · '));C.wallShapes(d);}catch(e){cadWarn=e.message;}
 $('cadWarning').hidden=!cadWarn;$('cadWarning').textContent=cadWarn?`DXF وSTEP متوقفين إلى أن تراجع: ${cadWarn}`:'';
 $('exportDXF').disabled=$('exportSTEP').disabled=!!cadWarn;$('furniture').disabled=!Site.axisAligned(d.p)||Boolean(hits.length||d.parked?.length);
 stats(d);draw(d);updateAccountButtons();
}
let pilotBlocked=false;
const pilotNote=Object.freeze({new_project_capacity_reached:'وصلت لحد ٤ مشاريع أو سعة التخزين. التعديلات لسه مفتوحة. نزّل JSON أو احذف مشروعًا مش محتاجه.',new_project_daily_limit:'وصلت لحد الحفظ اليومي. التعديلات لسه مفتوحة. نزّل JSON أو جرّب بعد ٣ صباحًا بتوقيت السعودية.',new_project_writes_paused:'الحفظ الجديد متوقف مؤقتًا. آخر نسخة مؤكدة محفوظة، وتقدر تنزّل تعديلاتك JSON.'});
const knownStop=e=>Object.hasOwn(pilotNote,e?.code);
const friendlyError=e=>knownStop(e)?pilotNote[e.code]:e.status===409?'في نسخة أحدث من نافذة ثانية. افتحها أو احفظ تعديلاتك كنسخة جديدة؛ ما اتكتبش فوقها.':e.status===401||e.status===403?'انتهى الدخول. نزّل نسخة JSON قبل ما تعيد تسجيل الدخول.':'حفظ الحساب مش متاح الآن. نزّل نسخة JSON أو جرّب تاني.';
const eraseSurvey=document.createElement('button');eraseSurvey.type='button';eraseSurvey.id='deleteNewSurvey';eraseSurvey.hidden=true;eraseSurvey.textContent='احذف المشروع نهائيًا';$('save').after(eraseSurvey);
let eraseAttempt=null,eraseConfirm=false;
eraseSurvey.onclick=async()=>{
 if(!api?.erase||!online||job||!active||versionConflict||eraseConfirm)return;
 eraseConfirm=true;clearTimeout(timer);const seen=active;
 try{
  if(!await dialog('هتحذف «'+d.name+'» وروابطه من الحساب فورًا. ما تقدرش ترجّعه من داخل محور.',[],'احذف نهائيًا'))return;
  if(!online||job||active!==seen||versionConflict)return;
  if(eraseAttempt?.id!==seen.id||eraseAttempt?.version!==seen.version)eraseAttempt={...seen,requestId:crypto.randomUUID().replaceAll('-','')};
  job=api.erase(seen.id,{version:seen.version,requestId:eraseAttempt.requestId});updateAccountButtons();
  const ack=await job;if(ack?.deleted!==true||ack.id!==seen.id)throw Error();
  eraseAttempt=null;replace(M.empty());await library().catch(()=>{});note('اتحذف المشروع وروابطه.',false,'saveStatus');
 }catch(e){note(e.code==='survey_required_by_kitchen'?'المقاسات دي مرتبطة بمطبخ محفوظ. ما حذفناش أي مشروع.':e.status===409?'في نسخة أحدث. افتح أحدث نسخة قبل الحذف.':'الحذف ما اتأكدش. جرّب نفس الطلب تاني.',true,'saveStatus');}
 finally{job=null;eraseConfirm=false;updateAccountButtons();}
};
const validId=x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x);
const validRow=x=>validId(x?.id)&&validId(x?.version)&&typeof x?.title==='string';
function updateAccountButtons(){eraseSurvey.hidden=!(api?.erase&&active&&validId(active.id)&&validId(active.version));eraseSurvey.disabled=!!job||!online||versionConflict||eraseConfirm;$('save').disabled=!!job||!online||versionConflict||!d.name.trim();$('save').textContent=active?'احفظ الآن':'حفظ في الحساب';$('copy').hidden=!versionConflict;$('copy').disabled=!!job||!online||!d.name.trim();$('openProject').disabled=!!job||!online||!$('projectList').value;$('refreshProjects').disabled=loadingList||!!job;$('moreProjects').hidden=!cursor;$('moreProjects').disabled=loadingList||!!job;}
$('projectList').onchange=updateAccountButtons;
function schedule(){clearTimeout(timer);if(!active||!online||pilotBlocked||versionConflict||eraseConfirm||snapshot()===baseline)return;note('تغييرات في الانتظار للحفظ التلقائي.',false,'saveStatus');timer=setTimeout(()=>save(false),1000);}
function setName(){const name=$('name').value.trim();if(/[\u0000-\u001f\u007f]/.test(name)){note('اسم المشروع فيه علامة غير مسموحة.',true,'saveStatus');$('name').value=d.name;return;}if(d.name!==name){d={...d,name};schedule();}updateAccountButtons();}
$('name').oninput=()=>{setName();};$('name').onchange=setName;
async function library(more=false){if(loadingList)return;loadingList=true;updateAccountButtons();try{const res=await api.list(more?cursor:null);if(!Array.isArray(res.items)||!res.items.every(validRow)||!(res.next===null||validId(res.next)))throw Error('storage');const keep=$('projectList').value;cursor=res.next;if(!more)$('projectList').replaceChildren(opt('','اختر مشروعًا محفوظًا'));for(const x of res.items)if(!Array.from($('projectList').options).some(o=>o.value===x.id))$('projectList').append(opt(x.id,x.title));$('projectList').value=active?.id||keep;online=true;}finally{loadingList=false;updateAccountButtons();}}
$('refreshProjects').onclick=async()=>{try{await library();note('اتحدّثت قائمة مشاريع الحساب.',false,'saveStatus');schedule();}catch(e){note(friendlyError(e),true,'saveStatus');}};
$('moreProjects').onclick=async()=>{try{await library(true);}catch(e){note(friendlyError(e),true,'saveStatus');}};
async function save(manual,copy=false){if(manual){try{requireApplied();}catch(e){note(e.message,true,'saveStatus');return false;}}setName();clearTimeout(timer);if(!online||job||eraseConfirm||versionConflict&&!copy||!d.name.trim()||!manual&&(!active||pilotBlocked))return false;
 const before=active,doc=M.exportJSON(d),fresh=JSON.stringify(doc);if(!copy&&before&&fresh===baseline){if(manual)note('أحدث نسخة محفوظة في الحساب.',false,'saveStatus');return true;}
 try{geometryOnly(d);const blocks=M.issues(d);if(blocks.length)throw Error(blocks[0].message);}catch(e){note(`${e.message} نزّل JSON كنسخة قبل التصحيح إذا لزم.`,true,'saveStatus');return false;}
 note('جاري الحفظ في حسابك…',false,'saveStatus');job=api.save({id:copy?null:before?.id||null,version:copy?null:before?.version||null,title:doc.mihwarEditor.name,draft:doc});updateAccountButtons();
 let ok=false,error=null;try{const x=await job;if(!validRow(x)||x.title!==doc.mihwarEditor.name)throw Error('save');active={id:x.id,version:x.version};baseline=fresh;versionConflict=pilotBlocked=false;ok=true;note(manual?'اتحفظ المشروع في حسابك.':'تم الحفظ التلقائي في حسابك.',false,'saveStatus');if(!before||copy){try{await library();}catch{if(!Array.from($('projectList').options).some(o=>o.value===x.id))$('projectList').append(opt(x.id,x.title));}}else {const option=Array.from($('projectList').options).find(o=>o.value===x.id);if(option)option.textContent=x.title;}$('projectList').value=x.id;
 }catch(e){error=e;pilotBlocked=knownStop(e);versionConflict=!pilotBlocked&&e.status===409;note(friendlyError(e),true,'saveStatus');}finally{job=null;updateAccountButtons();if(ok&&snapshot()!==baseline)schedule();}return ok;
}
function state(){return {d:clone(d),prior:clone(prior),next:clone(next),active:active&&{...active},baseline,wall,corner,feature,versionConflict};}
function restore(s){if(!s)return;({d,prior,next,active,baseline,wall,corner,feature,versionConflict}=s);}
function replace(v,rec=null){clearTimeout(timer);parkedFeature=null;d=v;active=rec&&{id:rec.id,version:rec.version};prior=[];next=[];wall=d.walls[0];feature=null;corner=0;pendingCoords=null;versionConflict=pilotBlocked=false;baseline=rec?snapshot():'';paint();}
async function mayLeave(){if(job){try{await job;}catch{}if(job)return false;}
 if(active&&snapshot()===baseline||!active&&!d.name&&!prior.length)return true;
 if(active&&online&&!versionConflict&&await save(false))return true;
 return dialog('النسخة الحالية فيها تعديلات لم تُحفظ في الحساب. نزّل JSON لو محتاجها، أو وافق على فتح نسخة أخرى.',[],'اترك النسخة الحالية');}
$('save').onclick=()=>void save(true);$('copy').onclick=()=>void save(true,true);
$('openProject').onclick=async()=>{const id=$('projectList').value;if(!validId(id)||!await mayLeave())return;try{const x=await api.get(id);if(!validRow(x)||x.id!==id)throw Error('project');const v=M.read(x.draft);if(v.name!==x.title)throw Error('mismatch');replace(v,x);note('اتفتح المشروع المحفوظ من الحساب.',false,'saveStatus');note(`اتفتح «${d.name}».`);}catch(e){note(friendlyError(e),true,'saveStatus');}};
$('newProject').onclick=async()=>{if(await mayLeave()){replace(M.empty());note('نسخة جديدة، من غير تغيير أي مشروع محفوظ.',false,'saveStatus');note('ابدأ بقياس الغرفة.');$('name').focus();}};
$('importJSON').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>160000)throw Error('الملف أكبر من 160 كيلوبايت.');const v=M.read(JSON.parse(await f.text()));if(!await mayLeave())return;replace(v);note(`تم استيراد JSON: ${d.walls.length} حيطان و${d.items.length} عناصر. دي نسخة غير مرتبطة بأي مشروع محفوظ.`);note('اتفتح ملف JSON كنسخة مستقلة؛ مفيش مشروع محفوظ اتغيّر.',false,'saveStatus');}catch(e){note(e instanceof SyntaxError?'الملف مش JSON صالح. لم يتغيّر المشروع المفتوح.':e.message,true);}};
function filename(ext){const typed=d.name.trim()||'room-survey',safe=typed.replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^[-_]+|[-_]+$/g,'').slice(0,75)||'room-survey',date=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());return `${safe}-${modeFilename[d.mode]}-${date}.${ext}`;}
function download(bytes,type,name){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([bytes],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2500);}
$('exportJSON').onclick=guarded(()=>{requireApplied();download(JSON.stringify(M.exportJSON(d),null,2),'application/json',filename('json'));});
$('exportDXF').onclick=guarded(()=>{requireApplied();if(d.parked?.length)throw Error('راجع مواقع العناصر المحتفظ بها أولًا.');check(d);download(C.dxf(d),'application/dxf',filename('dxf'));note('تم تنزيل DXF كامل: المسقط والحوائط والأبعاد والفتحات والواجهات، بالمليمتر.');});
$('exportSTEP').onclick=guarded(()=>{requireApplied();if(d.parked?.length)throw Error('راجع مواقع العناصر المحتفظ بها أولًا.');check(d);download(C.step(d,filename('step').slice(0,-5)),'application/step',filename('step'));note('تم تنزيل STEP بمقاس مم، المسقط XY والارتفاع +Z.');});
$('ar').addEventListener('click',e=>{e.preventDefault();if(job){note('استنى لحظة لحد ما الحفظ يخلص.',true,'saveStatus');return;}clearTimeout(timer);api.ar(state());});
$('furniture').onclick=guarded(()=>{if(d.parked?.length)throw Error('راجع مواقع العناصر المحتفظ بها أولًا.');check(d);if(job)return;clearTimeout(timer);api.furniture(state(),M.legacy(d));});
async function init(bridge){if(api||typeof bridge?.list!=='function')return;api=bridge;restore(bridge.returnState);setupFeatures();$('gate').hidden=true;$('work').hidden=false;paint();
 if(bridge.context){const {id,version,expectedVersion,current,revision,returnURL,retryCurrent}=bridge.context,back=document.createElement('a');back.href=returnURL;back.target='_top';back.textContent='ارجع للمشروع الخاص';back.className='btn';$('work').before(back);
  if(version){
   const card=document.createElement('section'),title=document.createElement('h2'),status=document.createElement('p');card.className='box survey-pinned';card.append(back,title,status);$('work').before(card);$('work').hidden=true;title.textContent='معاينة نسخة مثبتة · قراءة فقط';status.setAttribute('role','status');
   async function load(){status.textContent='جاري تحميل النسخة…';try{const result=await revision();if(result.mode!=='review'||result.section!=='survey'||result.version!==version||!validId(result.version))throw Error('bad revision');replace(M.read(result.draft));
    const bounds=Site.extent(d.p);status.textContent=`${d.name} · ${fmt(bounds.W)} × ${fmt(bounds.L)} مم · ارتفاع ${fmt(d.h)} مم${d.parked?.length?' · '+d.parked.length+' عنصر محفوظ بلا موقع':''}`;
    for(const [node,label] of [['plan','المسقط'],['elev','واجهة '+d.walls[0]]]){const figure=document.createElement('figure'),labelled=document.createElement('figcaption'),copy=$(node).cloneNode(true);copy.removeAttribute('id');copy.setAttribute('role','img');copy.setAttribute('aria-label',label);copy.querySelectorAll('[tabindex]').forEach(n=>n.removeAttribute('tabindex'));labelled.textContent=label;figure.append(copy,labelled);card.append(figure);}
   }catch(e){status.textContent=e.status===404?'النسخة دي مش متاحة للحساب ده.':'تعذّر عرض النسخة المثبتة.';if(![401,403,404].includes(e.status)){const retry=document.createElement('button');retry.type='button';retry.textContent='حاول مرة أخرى';retry.onclick=()=>{retry.remove();void load();};status.append(' ',retry);}}}
   bridge.registerLeave?.(()=>true);void load();return;
  }
  back.addEventListener('click',async e=>{e.preventDefault();if(await mayLeave())window.top.location.assign(returnURL);});
  $('work').hidden=true;
  try{if(!validId(id)||!validId(expectedVersion)||typeof current!=='function')throw Error('bad binding');const x=await current();if(x.id!==id||!validRow(x)||x.version!==expectedVersion)throw Error('bad record');const v=M.read(x.draft);if(v.name!==x.title)throw Error('mismatch');replace(v,x);$('work').hidden=false;}
  catch(e){const error=document.createElement('p'),changed=e.status===409&&e.code==='current_asset_changed';error.textContent=changed?'الملف اتغيّر أثناء الفتح. ما اتفتحش أي ملف.':'تعذّر فتح الملف الحالي. ارجع للمشروع وحاول مرة تانية.';error.setAttribute('role','status');back.after(error);if(changed){const retry=document.createElement('button');retry.type='button';retry.textContent='افتح أحدث نسخة محفوظة';retry.className='btn';retry.onclick=()=>retryCurrent?.();error.after(retry);}return;}
 }
 bridge.registerLeave?.(mayLeave);
 if(bridge.measure){try{const newRoom=M.fromAR(bridge.measure),{out,dropped}=M.alter(d,newRoom.p,newRoom.mode);out.h=newRoom.h;await migrate(out,dropped,'تم نقل المقاسات. راجعها بالمتر في الموقع قبل التصدير.');}catch(e){note(e.message,true);}}
 try{await library();online=true;note(active?'المشروع الحالي مرتبط بالحساب.':'اكتب اسمًا واحفظ أول نسخة، وبعدها التعديلات تتحفظ تلقائيًا.',false,'saveStatus');schedule();}catch(e){note(friendlyError(e),true,'saveStatus');}updateAccountButtons();}
// Parent binds only this exact authenticated section. Direct navigation or a failed portal script keeps the editor shut.
if(window.top!==window.self)window.addEventListener('mihwar-survey-bind',e=>{if(e.detail)void init(e.detail);},{once:true});
})();
