(()=>{'use strict';
const $=id=>document.getElementById(id),root=$('t6')||$('rpStandalone');if(!root?.roomPlanSnapshot)return;
const catalogs={bedroom:{title:'غرف النوم',groups:[['الأسرّة',[['bed1','سرير فردي',1200,2000,450,0],['bed2','سرير مزدوج',1800,2000,450,0]]],['الخزائن',[['ward2','دولاب بدرفتين',1000,580,2200,0],['ward3','دولاب ثلاث درف',1500,580,2200,0],['ward4','دولاب أربع درف',2000,580,2400,0]]],['كومودينو وتسريحة',[['night','كومودينو بدرج',450,400,500,0],['dresser','تسريحة ثلاث أدراج',1200,480,800,0]]]]},niche:{title:'النيش والبوفيه',groups:[['النيش',[['niche2','نيش بدرفتين',1000,450,2000,0],['niche3','نيش ثلاث درف',1500,450,2000,0]]],['البوفيه',[['buffet','وحدة بوفيه',1600,500,900,0]]]]}};
const catKey=document.body.dataset.catalog==='niche'?'niche':'bedroom',catalog={[catKey]:catalogs[catKey]};
const names={},defaults={},categories={};for(const [key,c] of Object.entries(catalog))for(const [,items] of c.groups)for(const [id,label,...dims] of items){names[id]=label;defaults[id]=dims;categories[id]=key;}
let category=catKey;
function tab(key){category=key;$('kpCategoryTitle').textContent=catalog[key].title;$('kpType').replaceChildren();for(const [label,items] of catalog[key].groups){const group=document.createElement('optgroup');group.label=label;for(const [id,label] of items)group.append(new Option(label,id));$('kpType').append(group);}document.querySelectorAll('[data-kp-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kpCat===key)));preset();}
const ids=['kpWidth','kpDepth','kpHeight','kpBottom'];const read=id=>$(id).value.trim()===''?NaN:Number($(id).value);
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});const EPS=1e-7;const roomState=()=>root.roomPlanSnapshot();
let placed=[],bound=null,editing=-1;
const Site=window.MihwarSite;
const canPlace=g=>!g.error&&(Site?Site.axisAligned(g.p):roomState().shape!=='custom');
const BOX=mark=>({x0:mark.x0,y0:mark.y0,x1:mark.x1,y1:mark.y1,z0:mark.z0,z1:mark.z1});
function zoneHits(u,ws,marks){const seen=new Map();for(const b of blocks(u,ws[u.wall]))for(const m of Site?.hits(marks,BOX(b))||[])seen.set(m.id,m);return [...seen.values()];}

const setError=s=>$('kpError').textContent=s;
function signature(g){return JSON.stringify([g.p,g.h]);}
function walls(g){
 const p=g.p;const sign=Math.sign(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a.x*b.y-b.x*a.y;},0));
 return p.map((a,i)=>{const b=p[(i+1)%p.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);return {a,b,len,ux:dx/len,uy:dy/len,nx:-dy/len*sign,ny:dx/len*sign};});
}
const wallList=g=>walls(g).map((w,i)=>({value:i,label:'حيطة '+(i+1)+' · '+fmt(w.len)+' مم'}));
function blocks(u,w){
 const local=u.t==='sectional'?[[0,0,u.w,Math.min(u.d,u.d*.56)],[0,u.d*.56,u.w*.39,u.d]]:[[0,0,u.w,u.d]];
 return local.map(([a,b,c,d])=>block(u,w,a,b,c,d));
}
function block(u,w,x0,y0,x1,y1){
 const p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>({x:w.a.x+w.ux*(u.o+x)+w.nx*(u.inset+y),y:w.a.y+w.uy*(u.o+x)+w.ny*(u.inset+y)}));
 return {x0:Math.min(...p.map(a=>a.x)),x1:Math.max(...p.map(a=>a.x)),y0:Math.min(...p.map(a=>a.y)),y1:Math.max(...p.map(a=>a.y)),z0:u.b,z1:u.b+u.h};
}
function inside(x,y,p){let hit=false;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(a.x===b.x&&Math.abs(x-a.x)<EPS&&y>=Math.min(a.y,b.y)-EPS&&y<=Math.max(a.y,b.y)+EPS||a.y===b.y&&Math.abs(y-a.y)<EPS&&x>=Math.min(a.x,b.x)-EPS&&x<=Math.max(a.x,b.x)+EPS)return true;if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;}
const overlaps=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>EPS;
function fits(q,g){
 if(![[q.x0,q.y0],[q.x0,q.y1],[q.x1,q.y0],[q.x1,q.y1],[(q.x0+q.x1)/2,(q.y0+q.y1)/2]].every(([x,y])=>inside(x,y,g.p)))return false;
 // A notch can cut through a cabinet without covering any of its four corners.
 return !walls(g).some(({a,b})=>a.x===b.x?a.x>q.x0+EPS&&a.x<q.x1-EPS&&overlaps(q.y0,q.y1,Math.min(a.y,b.y),Math.max(a.y,b.y)):a.y>q.y0+EPS&&a.y<q.y1-EPS&&overlaps(q.x0,q.x1,Math.min(a.x,b.x),Math.max(a.x,b.x)));
}
function check(u,g,others=placed,skip=editing){
 const ws=walls(g),w=ws[u.wall];if(!w||!Object.hasOwn(names,u.t)||!Number.isInteger(u.wall)||![u.o,u.w,u.d,u.h,u.b,u.inset].every(Number.isFinite)||u.o<0||u.b<0||u.inset<0||Math.min(u.w,u.d,u.h)<=0)return 'راجع البيانات. العرض والعمق والارتفاع أكبر من صفر.';
 if(u.o+u.w>w.len+EPS)return 'الوحدة تتخطى نهاية الحيطة المختارة.';
 if(u.b+u.h>g.h+EPS)return 'الوحدة أعلى من سقف الغرفة.';
 if(u.w<120||u.h<120||u.d<60)return 'مقاس الوحدة أصغر من نطاق نموذج الألواح.';
 const q=blocks(u,w);if(q.some(box=>!fits(box,g)))return 'الوحدة بتدخل في الشطرة أو بتخرج عن حدود الغرفة.';
 const hit=others.findIndex((a,i)=>i!==skip&&blocks(a,ws[a.wall]).some(p=>q.some(b=>overlaps(b.x0,b.x1,p.x0,p.x1)&&overlaps(b.y0,b.y1,p.y0,p.y1)&&overlaps(b.z0,b.z1,p.z0,p.z1))));
 return hit<0?'':'الوحدة بتتداخل مع الوحدة رقم '+(hit+1)+'.';
}
const color=t=>t==='wall'?['#d7eaf4','#25628b','7 4']:t==='top'?['#efe0f7','#725184','2 3']:categories[t]===catKey?['#cde9db','#28664e','none']:['#f1e0c8','#865d2d','none'];
function node(svg,n,o,txt){const el=document.createElementNS('http://www.w3.org/2000/svg',n);for(const [k,v] of Object.entries(o))el.setAttribute(k,v);if(txt!=null)el.textContent=txt;svg.append(el);return el;}
const text=(svg,x,y,label)=>node(svg,'text',{x,y,fill:'#342b24','font-size':13,'text-anchor':'middle','paint-order':'stroke','stroke':'#fffdf9','stroke-width':2,'pointer-events':'none'},label);
function paint(g,current,marks){
 const p=$('kpPlan'),e=$('kpElevation');p.replaceChildren();e.replaceChildren();if(g.error)return;
 const s=Math.min(354/g.W,220/g.L),x=(420-g.W*s)/2,y=(280-g.L*s)/2;
 const X=a=>x+(a-g.x)*s,Y=b=>y+(g.L-b+g.y)*s;
 node(p,'polygon',{points:g.p.map(a=>X(a.x)+','+Y(a.y)).join(' '),fill:'#f3eadd',stroke:'#967b62','stroke-width':2});
 const ws=walls(g),wN=i=>ws[i];
 ws.forEach(({a,b},i)=>{const active=i===current;node(p,'line',{x1:X(a.x),y1:Y(a.y),x2:X(b.x),y2:Y(b.y),stroke:active?'#8a491d':'#967b62','stroke-width':active?4:2});const tx=X(a.x)-wN(i).nx*12,ty=Y(a.y)+wN(i).ny*12;node(p,'circle',{cx:tx,cy:ty,r:9,fill:'#725135'});node(p,'text',{x:tx,y:ty+4,fill:'#fff','font-size':11,'text-anchor':'middle'},i+1);});
 const w=ws[current]; if(!w)return;
 const r=Math.min(354/w.len,200/g.h),ex=(420-w.len*r)/2,ey=(260+g.h*r)/2;
 node(e,'rect',{x:ex,y:ey-g.h*r,width:w.len*r,height:g.h*r,fill:'#f3eadd',stroke:'#967b62','stroke-width':2});
 text(e,210,Math.max(14,ey-g.h*r-9),'حيطة '+(current+1)+' · '+fmt(w.len)+' مم');
 text(e,210,ey+19,'البداية عند الركن '+(current+1)+' · النهاية عند الركن '+((current+1)%ws.length+1));
 const drawUnit=(svg,t,xx,yy,ww,hh,i)=>{const [bg,fg,dash]=color(t);node(svg,'rect',{x:xx,y:yy,width:ww,height:hh,fill:bg,'fill-opacity':svg===p&&t!=='wall'&&t!=='top'?1:0.68,stroke:fg,'stroke-width':2,'stroke-dasharray':dash,'data-unit':i+1,tabindex:0,role:'button','aria-label':'عدّل الوحدة '+(i+1)});const hit=svg.lastChild;hit.style.cursor='pointer';hit.onclick=()=>edit(i);hit.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();edit(i);}};if(svg===e&&/^niche/.test(t)){const layout=frontsAndShelves(t);for(let j=1;j<layout.doors;j++)node(svg,'line',{x1:xx+ww*j/layout.doors,x2:xx+ww*j/layout.doors,y1:yy,y2:yy+hh,stroke:'#28664e','stroke-width':1,'pointer-events':'none','data-front':j});for(let j=1;j<=layout.shelves;j++)node(svg,'line',{x1:xx,x2:xx+ww,y1:yy+hh*j/(layout.shelves+1),y2:yy+hh*j/(layout.shelves+1),stroke:'#28664e','stroke-dasharray':'3 3','pointer-events':'none','data-shelf':j});}if(ww>=18&&hh>=15)text(svg,xx+ww/2,yy+hh/2+5,svg===e&&refs(placed[i])?placed[i].ref:i+1);};
 if(bound===signature(g)){
  [...placed.keys()].sort((a,b)=>placed[a].b-placed[b].b).forEach(i=>{const u=placed[i];blocks(u,ws[u.wall]).forEach(q=>drawUnit(p,u.t,X(q.x0),Y(q.y1),(q.x1-q.x0)*s,(q.y1-q.y0)*s,i));});
  placed.forEach((u,i)=>{if(u.wall===current&&u.inset===0)drawUnit(e,u.t,ex+u.o*r,ey-(u.b+u.h)*r,u.w*r,u.h*r,i);});
 }
 for(const m of marks){if(!m.p)continue;const style={fill:m.opening?'none':m.color,'fill-opacity':.27,stroke:m.color,'stroke-width':m.opening?4:2,'pointer-events':'none','data-site-shape':m.id};
  if(m.opening)node(p,'line',{...style,x1:X(m.p[0].x),y1:Y(m.p[0].y),x2:X(m.p[1].x),y2:Y(m.p[1].y)});
  else node(p,'polygon',{...style,points:m.p.map(q=>`${X(q.x)},${Y(q.y)}`).join(' ')});
  if(m.wall===current)node(e,'rect',{...style,x:ex+m.offset*r,y:ey-m.top*r,width:m.width*r,height:(m.top-m.bottom)*r});
 }

}
function render(){
 const {room:g,siteStale,survey}=roomState(),valid=canPlace(g),same=valid&&!siteStale&&(!bound||bound===signature(g)),marks=Site?.marks(survey)||[];
 $('kpControls').hidden=!valid;$('kpAdd').disabled=!same;$('kpClear').hidden=!valid||same||siteStale;
 $('kpSave').disabled=!same||!placed.length;$('kpStatus').textContent=g.error?'صحّح مقاسات البلان فوق الأول.':!valid?'البلان المائل محفوظ بمقاساته الدقيقة للمعاينة. رصّ الأثاث هنا متاح للحيطان الموازية لمحاور X/Y فقط.':siteStale?'المقاسات اتغيّرت بعد رفع المقاس. ارجع لنفس البلان أو افصل سجل الموقع قبل متابعة التوزيع.':same?'التوزيع مرتبط بالبلان الحالي. احفظه كملف JSON قبل إغلاق الصفحة.':'مقاسات البلان اتغيّرت. ارجع للمقاسات الأصلية أو ابدأ توزيع جديد.';
 $('kExample').hidden=!!(survey||siteStale);const summary=$('kpSiteSummary'),readWall=$('kpSiteWall'),list=$('kpList'),select=$('kpWall'),prev=select.value;
 if(summary){summary.hidden=!survey;summary.textContent=survey?`رفع المقاس: ${g.p.length} حيطان · ${marks.length} سجل موقع. العلامات حسب القياس؛ التحذير لتداخل الحدود فقط (من غير اتجاه فتح أو مساحة حركة).`:'';}
 if(readWall){$('kpSiteWallLabel').hidden=!!g.error||valid;const old=readWall.value;readWall.replaceChildren(...(!g.error?wallList(g).map(o=>new Option(o.label,o.value)):[]));if(old!==''&&+old<readWall.options.length)readWall.value=old;}
 list.replaceChildren();
 if(valid){
  const options=wallList(g);select.replaceChildren(...options.map(o=>new Option(o.label,o.value)));
  if(prev!==''&&options.some(o=>String(o.value)===prev))select.value=prev;
  const ws=walls(g);
  if(same)placed.forEach((u,i)=>{const li=document.createElement('li');li.append(refLabel(u)+names[u.t]+' · حيطة '+(u.wall+1)+' · عرض '+fmt(u.w)+' مم · بداية '+fmt(u.o)+' مم · بُعد عن الحيطة '+fmt(u.inset)+' مم · عن الأرض '+fmt(u.b)+' مم');const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;li.append(b);};button('تعديل',()=>edit(i));button('حذف',()=>{placed.splice(i,1);if(!placed.length)bound=null;edit(-1);render();});for(const m of zoneHits(u,ws,marks)){const warning=document.createElement('div');warning.dataset.siteConflict=m.id;warning.style.color='#93371e';warning.textContent=Site.warn(m);li.append(warning);}list.append(li);});
 }
 paint(g,+(valid?select.value:readWall?.value||0),marks);board(same?placed:[]);
}
function edit(i){editing=i;$('kpCancel').hidden=i<0;$('kpAdd').textContent=i<0?'أضف الوحدة':'احفظ التعديل';setError('');if(i<0)return;const u=placed[i];tab(categories[u.t]);$('kpType').value=u.t;$('kpWall').value=u.wall;$('kpOffset').value=u.o;$('kpInset').value=u.inset;ids.forEach((id,j)=>$(id).value=[u.w,u.d,u.h,u.b][j]);render();}
function preset(){ids.forEach((id,i)=>$(id).value=defaults[$('kpType').value][i]);setError('');}
$('kpType').addEventListener('change',preset);$('kpWall').addEventListener('change',render);$('kpSiteWall')?.addEventListener('change',render);$('kpCancel').onclick=()=>{edit(-1);preset();};
$('kpClear').onclick=async()=>{const note='مسح توزيع الأثاث الحالي والبدء من جديد؟';if(!(Site?await Site.approve(note):confirm(note)))return;placed=[];bound=null;edit(-1);render();};
$('kpForm').addEventListener('submit',ev=>{ev.preventDefault();const {room:g,siteStale}=roomState();if(!canPlace(g)||siteStale||bound&&bound!==signature(g)){setError('راجع مقاسات الغرفة أو احفظ التوزيع القديم قبل تغيير البلان.');return;}if(placed.length>=48&&editing<0){setError('الحد الأقصى ٤٨ وحدة في التوزيع.');return;}const [w,d,h,b]=ids.map(read);const u={t:$('kpType').value,wall:+$('kpWall').value,o:read('kpOffset'),inset:read('kpInset'),w,d,h,b,...(editing>=0&&placed[editing]?.t===$('kpType').value?{ref:placed[editing].ref}:{})};const error=check(u,g);if(error){setError(error);return;} if(editing<0)placed.push(u);else placed[editing]=u;bound=signature(g);edit(-1);render();});
document.querySelectorAll('[data-kp-cat]').forEach(b=>b.onclick=()=>{edit(-1);tab(b.dataset.kpCat);});
$('kpSave').onclick=()=>{const {room:g,survey,siteStale}=roomState();if(!canPlace(g)||siteStale||bound!==signature(g)||!placed.length)return;const doc={format:survey?'step-tool-furniture-v2':'step-tool-furniture-v1',room:{p:g.p,h:g.h},items:placed,...(survey?{survey}:{})};const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));a.href=url;a.download='furniture-layout-mm-reference.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
root.furnitureCapture=()=>{const {room:g,survey,siteStale}=roomState();if(!canPlace(g)||siteStale||(bound&&bound!==signature(g)))return null;return {format:survey?'step-tool-furniture-v2':'step-tool-furniture-v1',room:{p:g.p,h:g.h},items:placed.map(v=>({...v})),...(survey?{survey}:{})};};
root.furnitureRestore=j=>{if(!j||!['step-tool-furniture-v1','step-tool-furniture-v2'].includes(j.format)||!Array.isArray(j.room?.p)||!Array.isArray(j.items)||j.items.length>48)throw Error('المشروع المحفوظ غير صالح.');
 const validation=Site.read(j.survey||{format:'step-tool-survey-v1',room:{p:j.room.p,h:j.room.h,mode:'custom'},features:[]});
 if(!Site.matches(validation,j.room.p,j.room.h))throw Error('مقاسات المشروع غير متطابقة.');
 const g={p:validation.room.p,h:validation.room.h},good=[];for(const item of j.items){const why=check(item,g,good,-1);if(why)throw Error(why);good.push({...item});}
 root.applySurveyReference(validation);const actual=roomState().room;placed=good;bound=good.length?signature(actual):null;edit(-1);render();};
let restoreJob=0;
$('kpLoad').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const job=++restoreJob;try{
 if(f.size>240000)throw Error('ملف الأثاث أكبر من المسموح.');const j=JSON.parse(await f.text());if(job!==restoreJob)return;
 if(!['step-tool-furniture-v1','step-tool-furniture-v2'].includes(j.format)||!j.room||!Array.isArray(j.items)||j.items.length>48)throw Error('ملف توزيع الأثاث غير صالح.');
 const current=roomState(),survey=j.format==='step-tool-furniture-v2'?Site.read(j.survey):null;
 let g=current.room;
 if(survey){if(!Site.matches(survey,j.room.p,j.room.h)||!Site.axisAligned(survey.room.p))throw Error('ملف الأثاث لا يطابق رفع المقاس أو الحيطان مائلة.');g={p:survey.room.p,h:survey.room.h};}
 else if(!canPlace(g)||current.siteStale||JSON.stringify([j.room.p,j.room.h])!==signature(g))throw Error('الملف لغرفة مختلفة. أدخل نفس الزوايا والارتفاع أولًا.');
 const good=[];for(const a of j.items){if(!a||check(a,g,good,-1))throw Error('فيه وحدة غير صالحة في الملف. التوزيع الحالي لم يتغيّر.');const {t,wall,o,inset,w,d,h,b}=a;good.push({t,wall,o,inset,w,d,h,b,...(refs(a)?{ref:a.ref}:{})});}
 const note='فتح الملف يستبدل البلان أو التوزيع الحالي. تكمّل؟';if((placed.length||survey&&current.survey)&&!(Site?await Site.approve(note):confirm(note)))return;if(job!==restoreJob)return;
 if(survey){if(!root.applySurveyReference)throw Error('استيراد رفع المقاس مش متاح في الصفحة دي.');root.applySurveyReference(survey);}
 placed=good;bound=placed.length?signature(g):null;edit(-1);render();
 }catch(x){if(job===restoreJob)setError(x instanceof SyntaxError?'ملف توزيع الأثاث غير صالح.':x.message);}};
const limits={kbL:[500,6000],kbW:[400,3000],kbT:[6,36],kbGap:[0,15],kbTrim:[0,100]};

function refs(){return null;}
function refLabel(){return '';}

function frontsAndShelves(t){return {doors:['ward3','niche3'].includes(t)?3:t==='ward4'?4:2,shelves:t.startsWith('niche')?3:2};}
function board(items){
 const body=$('kbRows'),status=$('kbStatus'),quote=$('kbQuote');body.replaceChildren();status.classList.remove('warn');if(quote)quote.textContent='';
 if(!items.length){status.textContent='أضف وحدات على البلان الحالي لعرض الحصر.';return;}
 const keys=Object.keys(limits),params=Object.fromEntries(keys.map(k=>[k,read(k)]));if(keys.some(k=>!(params[k]>=limits[k][0]&&params[k]<=limits[k][1]))){status.textContent='راجع إعدادات اللوح والسماكة والفواصل.';status.classList.add('warn');return;}
 const {kbL:L,kbW:W,kbT:T,kbGap:G,kbTrim:M}=params,parts=[];
 for(const [i,u] of items.entries()){
  const add=(name,q,l,w)=>parts.push({i,name,q,l,w});
  if(u.t==='bed1'||u.t==='bed2'){
   const rail=Math.min(250,u.h),net=u.w-2*T;
   add('جنب سرير تقديري',2,u.d-2*T,rail);add('لوح رأس السرير تقديري',1,u.w,u.h);add('لوح قدم السرير تقديري',1,u.w,rail);add('عارضة أفقية تقديرية، بدون شرائح',1,net,90);continue;
  }
  const drawerish=u.t==='night'||u.t==='dresser',profile=frontsAndShelves(u.t),fronts=drawerish?(u.t==='night'?1:3):profile.doors;
  const gap=3,inner=u.w-2*T,bodyDepth=u.d-T;
  add('جنب هيكل تقديري',2,u.h,bodyDepth);add('قاعدة وسقف تقديريان',2,inner,bodyDepth);
  if(!drawerish)add('رف تقديري',profile.shelves,inner,Math.max(60,bodyDepth-20));
  if(drawerish){add('واجهة درج تقديرية',fronts,(u.h-(fronts+1)*gap)/fronts,u.w-2*gap);const h=Math.min(140,(u.h-(fronts+1)*gap)/fronts-15),dw=inner-25,dd=bodyDepth-35;add('جنب صندوق درج تقديري',fronts*2,dd,h);add('ظهر وأمام صندوق الدرج',fronts*2,dw-2*T,h);add('قاع صندوق درج تقديري',fronts,dw,dd);}
  else add('ضلفة رأسية تقديرية',fronts,u.h-2*gap,(u.w-fronts*gap)/fronts);
 }
 if(parts.some(p=>!(p.l>0&&p.w>0))){status.textContent='في وحدة لا تقبل السُّمك الحالي. عدّل المقاس أو السُّمك.';status.classList.add('warn');return;}
 for(const [idx,p] of parts.entries()){const row=body.insertRow(),numbers=Array.from({length:p.q},(_,copy)=>'P'+(idx+1)+'-'+(copy+1)).join('، ');for(const [j,value] of [String(p.i+1)+' · '+numbers,p.name,p.q,fmt(p.w)+' × '+fmt(p.l)].entries()){const cell=row.insertCell();if(j===3)cell.dir='ltr';cell.textContent=value;}}
 const expanded=parts.flatMap(p=>Array.from({length:p.q},()=>p)).sort((a,b)=>b.w-a.w||b.l-a.l),endX=L-M,endY=W-M;const sheets=[],oversized=[];
 for(const p of expanded){
  if(p.l>L-2*M+EPS||p.w>W-2*M+EPS){oversized.push(p);continue;}
  let used=false;for(const s of sheets){const row=s.rows.find(r=>p.w<=r.h+EPS&&r.x+p.l<=endX+EPS);if(row){row.x+=p.l+G;used=true;break;}if(s.y+p.w<=endY+EPS){s.rows.push({x:M+p.l+G,h:p.w});s.y+=p.w+G;used=true;break;}}
  if(!used)sheets.push({rows:[{x:M+p.l+G,h:p.w}],y:M+p.w+G});
 }
 const area=expanded.reduce((a,p)=>a+p.l*p.w,0)/1e6;
 status.textContent=expanded.length+' قطعة محسوبة · مساحة صافية '+fmt(area)+' م² · '+(oversized.length?'لم يُحسب عدد الألواح: '+oversized.length+' قطعة أكبر من المساحة المتاحة باللوح.':sheets.length+' لوح في ترتيب تجريبي (غير محسّن)');
 status.classList.toggle('warn',!!oversized.length);if(quote){const n=read('kbPrice'),c=$('kbCurrency').value.trim().slice(0,20)||'ريال';if(oversized.length)quote.textContent='التقدير متوقف: فيه قطع أكبر من اللوح.';else if(!Number.isFinite(n)||n<0)quote.textContent='أدخل سعر اللوح لحساب تكلفة الخشب التقديرية.';else {const cost=document.createElement('bdi');cost.textContent=fmt(sheets.length*n)+' '+c;quote.replaceChildren('الألواح فقط: ',cost,' ('+sheets.length+' ألواح). الزجاج والعدة والتشطيب غير محسوبين.');}}
}
for(const id of [...Object.keys(limits),'kbPrice','kbCurrency'])$(id)?.addEventListener('input',render);
$('kExample').onclick=async()=>{
 const message='تحميل المثال هيستبدل أبعاد الغرفة بأبعاد 4200 × 3300 × 2800 مم، ويستبدل أي توزيع حالي. تكمّل؟';if(!(Site?await Site.approve(message):confirm(message)))return;
 const mode=$('rpShape');mode.value='rect';mode.dispatchEvent(new Event('change'));if(mode.value!=='rect')return;
 for(const [id,v] of [['t6w',4200],['t6l',3300],['t6h',2800]]){$(id).value=v;$(id).dispatchEvent(new Event('input',{bubbles:true}));}
 const {room:g}=roomState(),mk=(t,wall,o,w,d,h,b)=>({t,wall,o,w,d,h,b,inset:0});
 const examples={bedroom:[mk('ward3',0,0,1500,580,2200,0),mk('night',0,1700,450,400,500,0),mk('bed2',1,300,1800,2000,450,0),mk('dresser',2,1200,1200,480,800,0)],niche:[mk('niche3',0,300,1500,450,2000,0),mk('buffet',2,900,1600,500,900,0)]};
 const list=examples[catKey];
 const good=[];for(const u of list){const err=check(u,g,good,-1);if(err){setError(err);return;}good.push(u);}placed=good;bound=signature(g);edit(-1);$('kpWall').value='0';render();
};

root.addEventListener('room-plan-change',()=>{setError('');render();});tab(catKey);render();
})();
