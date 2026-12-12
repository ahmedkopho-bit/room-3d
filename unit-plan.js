(()=>{'use strict';
const $=id=>document.getElementById(id),root=$('t6')||$('rpStandalone');if(!root?.roomPlanSnapshot)return;
const catalogs={bedroom:{title:'غرف النوم',groups:[['الأسرّة',[['bed1','سرير فردي',1200,2000,450,0],['bed2','سرير مزدوج',1800,2000,450,0]]],['الخزائن',[['ward2','دولاب بدرفتين',1000,580,2200,0],['ward3','دولاب ثلاث درف',1500,580,2200,0],['ward4','دولاب أربع درف',2000,580,2400,0]]],['كومودينو وتسريحة',[['night','كومودينو بدرج',450,400,500,0],['dresser','تسريحة ثلاث أدراج',1200,480,800,0]]]]},niche:{title:'النيش والبوفيه',groups:[['النيش',[['niche2','نيش بدرفتين',1000,450,2000,0],['niche3','نيش ثلاث درف',1500,450,2000,0]]],['البوفيه',[['buffet','وحدة بوفيه',1600,500,900,0]]]]}};
const catKey=document.body.dataset.catalog==='niche'?'niche':'bedroom',catalog={[catKey]:catalogs[catKey]};
const names={},defaults={},categories={};for(const [key,c] of Object.entries(catalog))for(const [,items] of c.groups)for(const [id,label,...dims] of items){names[id]=label;defaults[id]=dims;categories[id]=key;}
let category=catKey;
function tab(key){category=key;$('kpCategoryTitle').textContent=catalog[key].title;$('kpType').replaceChildren();for(const [label,items] of catalog[key].groups){const group=document.createElement('optgroup');group.label=label;for(const [id,label] of items)group.append(new Option(label,id));$('kpType').append(group);}document.querySelectorAll('[data-kp-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kpCat===key)));preset();}
const ids=['kpWidth','kpDepth','kpHeight','kpBottom'];const read=id=>$(id).value.trim()===''?NaN:Number($(id).value);
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});const EPS=1e-7;const roomState=()=>root.roomPlanSnapshot();
let placed=[],bound=null,editing=-1;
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
function paint(g,current){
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
 const drawUnit=(svg,t,xx,yy,ww,hh,i)=>{const [bg,fg,dash]=color(t);node(svg,'rect',{x:xx,y:yy,width:ww,height:hh,fill:bg,'fill-opacity':svg===p&&t!=='wall'&&t!=='top'?1:0.68,stroke:fg,'stroke-width':2,'stroke-dasharray':dash,'data-unit':i+1,tabindex:0,role:'button','aria-label':'عدّل الوحدة '+(i+1)});const hit=svg.lastChild;hit.style.cursor='pointer';hit.onclick=()=>edit(i);hit.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();edit(i);}};if(ww>=18&&hh>=15)text(svg,xx+ww/2,yy+hh/2+5,svg===e&&refs(placed[i])?placed[i].ref:i+1);};
 if(bound===signature(g)){
  [...placed.keys()].sort((a,b)=>placed[a].b-placed[b].b).forEach(i=>{const u=placed[i];blocks(u,ws[u.wall]).forEach(q=>drawUnit(p,u.t,X(q.x0),Y(q.y1),(q.x1-q.x0)*s,(q.y1-q.y0)*s,i));});
  placed.forEach((u,i)=>{if(u.wall===current&&u.inset===0)drawUnit(e,u.t,ex+u.o*r,ey-(u.b+u.h)*r,u.w*r,u.h*r,i);});
 }
}
function render(){
 const {room:g,shape}=roomState();const valid=!g.error&&shape!=='custom',same=valid&&(!bound||bound===signature(g));
 $('kpControls').hidden=!valid;$('kpAdd').disabled=!same;$('kpClear').hidden=!valid||same;
 $('kpSave').disabled=!same||!placed.length;$('kpStatus').textContent=!valid?(shape==='custom'?'الشكل الحر متاح للبلان وDXF فقط. لتوزيع الأثاث هنا اختار مستطيل أو شطرة ٩٠°.':'صحّح مقاسات البلان فوق الأول.'):(same?'التوزيع مرتبط بالبلان الحالي. احفظه كملف JSON قبل إغلاق الصفحة.':'مقاسات البلان اتغيّرت. ارجع للمقاسات السابقة لاسترجاع التوزيع، أو ابدأ توزيعًا جديدًا.');
 const list=$('kpList');list.replaceChildren();const select=$('kpWall'),prev=select.value;
 if(valid){
  const options=wallList(g);select.replaceChildren(...options.map(o=>new Option(o.label,o.value)));
  if(prev!==''&&options.some(o=>String(o.value)===prev))select.value=prev;
  if(same)placed.forEach((u,i)=>{const li=document.createElement('li');li.append(refLabel(u)+names[u.t]+' · حيطة '+(u.wall+1)+' · عرض '+fmt(u.w)+' مم · بداية '+fmt(u.o)+' مم · بُعد عن الحيطة '+fmt(u.inset)+' مم · عن الأرض '+fmt(u.b)+' مم');const button=(s,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=fn;li.append(b);};button('تعديل',()=>edit(i));button('حذف',()=>{placed.splice(i,1);if(!placed.length)bound=null;edit(-1);render();});list.append(li);});
 }
 paint(valid?g:{error:true},+select.value);board(same?placed:[]);
}
function edit(i){editing=i;$('kpCancel').hidden=i<0;$('kpAdd').textContent=i<0?'أضف الوحدة':'احفظ التعديل';setError('');if(i<0)return;const u=placed[i];tab(categories[u.t]);$('kpType').value=u.t;$('kpWall').value=u.wall;$('kpOffset').value=u.o;$('kpInset').value=u.inset;ids.forEach((id,j)=>$(id).value=[u.w,u.d,u.h,u.b][j]);render();}
function preset(){ids.forEach((id,i)=>$(id).value=defaults[$('kpType').value][i]);setError('');}
$('kpType').addEventListener('change',preset);$('kpWall').addEventListener('change',render);$('kpCancel').onclick=()=>{edit(-1);preset();};
$('kpClear').onclick=()=>{if(!confirm('مسح توزيع الأثاث الحالي والبدء من جديد؟'))return;placed=[];bound=null;edit(-1);render();};
$('kpForm').addEventListener('submit',ev=>{ev.preventDefault();const {room:g,shape}=roomState();if(g.error||shape==='custom'||bound&&bound!==signature(g))return;if(placed.length>=48&&editing<0){setError('الحد الأقصى ٤٨ وحدة في التوزيع.');return;}const [w,d,h,b]=ids.map(read);const u={t:$('kpType').value,wall:+$('kpWall').value,o:read('kpOffset'),inset:read('kpInset'),w,d,h,b,...(editing>=0&&placed[editing]?.t===$('kpType').value?{ref:placed[editing].ref}:{})};const error=check(u,g);if(error){setError(error);return;} if(editing<0)placed.push(u);else placed[editing]=u;bound=signature(g);edit(-1);render();});
document.querySelectorAll('[data-kp-cat]').forEach(b=>b.onclick=()=>{edit(-1);tab(b.dataset.kpCat);});
$('kpSave').onclick=()=>{const {room:g,shape}=roomState();if(g.error||shape==='custom'||bound!==signature(g)||!placed.length)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:'step-tool-furniture-v1',room:{p:g.p,h:g.h},items:placed},null,2)],{type:'application/json'}));a.href=url;a.download='furniture-layout-mm-reference.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('kpLoad').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const {room:g,shape}=roomState();try{if(f.size>200000||g.error||shape==='custom')throw Error('ملف غير صالح أو البلان الحالي غير متعامد.');const j=JSON.parse(await f.text());if(j.format!=='step-tool-furniture-v1'||!j.room||!Array.isArray(j.items)||j.items.length>48)throw Error('ملف توزيع الأثاث غير صالح.');if(JSON.stringify([j.room.p,j.room.h])!==signature(g)||signature(roomState().room)!==signature(g)||roomState().shape!==shape)throw Error('الملف لغرفة مختلفة. أدخل نفس الزوايا والارتفاع أولًا.');const good=[];for(const a of j.items){if(!a||check(a,g,good,-1))throw Error('فيه وحدة غير صالحة في الملف. التوزيع الحالي لم يتغيّر.');const {t,wall,o,inset,w,d,h,b}=a;good.push({t,wall,o,inset,w,d,h,b,...(refs(a)?{ref:a.ref}:{})});}if(placed.length&&!confirm('فتح الملف يستبدل التوزيع الحالي. تكمّل؟'))return;placed=good;bound=placed.length?signature(g):null;edit(-1);render();}catch(x){setError(x instanceof SyntaxError?'ملف توزيع الأثاث غير صالح.':x.message);}};
const limits={kbL:[500,6000],kbW:[400,3000],kbT:[6,36],kbGap:[0,15],kbTrim:[0,100]};

function refs(){return null;}
function refLabel(){return '';}

function board(items){
 const body=$('kbRows'),status=$('kbStatus');body.replaceChildren();status.classList.remove('warn');
 if(!items.length){status.textContent='أضف وحدات على البلان الحالي لعرض الحصر.';return;}
 const keys=Object.keys(limits),params=Object.fromEntries(keys.map(k=>[k,read(k)]));if(keys.some(k=>!(params[k]>=limits[k][0]&&params[k]<=limits[k][1]))){status.textContent='راجع إعدادات اللوح والسماكة والفواصل.';status.classList.add('warn');return;}
 const {kbL:L,kbW:W,kbT:T,kbGap:G,kbTrim:M}=params,parts=[];
 for(const [i,u] of items.entries()){
  if(u.t==='bed1'||u.t==='bed2')continue;
  const add=(name,q,l,w)=>parts.push({i,name,q,l,w});const drawerish=u.t==='night'||u.t==='dresser';const fronts=u.t==='night'?1:u.t==='dresser'?3:['ward3','niche3'].includes(u.t)?3:['ward4'].includes(u.t)?4:2;
  const gap=3,inner=u.w-2*T,bodyDepth=u.d-T;
  add('جنب هيكل افتراضي',2,u.h,bodyDepth);add('قاعدة وسقف افتراضيان',2,inner,bodyDepth);
  if(!drawerish)add('رف افتراضي',u.t.startsWith('niche')?3:2,inner,Math.max(60,bodyDepth-20));
  add(drawerish?'واجهة درج تقديرية':'واجهة باب تقديرية',fronts,u.w-2*gap,(u.h-(fronts+1)*gap)/fronts);
 }
 if(parts.some(p=>!(p.l>0&&p.w>0))){status.textContent='في وحدة لا تقبل السُّمك الحالي. عدّل المقاس أو السُّمك.';status.classList.add('warn');return;}
 for(const p of parts){const row=body.insertRow();for(const value of [p.i+1,p.name,p.q,fmt(p.l)+' × '+fmt(p.w)])row.insertCell().textContent=value;}
 const expanded=parts.flatMap(p=>Array.from({length:p.q},()=>p)).sort((a,b)=>b.w-a.w||b.l-a.l),endX=L-M,endY=W-M;const sheets=[],oversized=[];
 for(const p of expanded){
  if(p.l>L-2*M+EPS||p.w>W-2*M+EPS){oversized.push(p);continue;}
  let used=false;for(const s of sheets){const row=s.rows.find(r=>p.w<=r.h+EPS&&r.x+p.l<=endX+EPS);if(row){row.x+=p.l+G;used=true;break;}if(s.y+p.w<=endY+EPS){s.rows.push({x:M+p.l+G,h:p.w});s.y+=p.w+G;used=true;break;}}
  if(!used)sheets.push({rows:[{x:M+p.l+G,h:p.w}],y:M+p.w+G});
 }
 const area=expanded.reduce((a,p)=>a+p.l*p.w,0)/1e6;
 status.textContent=expanded.length+' قطعة محسوبة · مساحة صافية '+fmt(area)+' م² · '+(oversized.length?'لم يُحسب عدد الألواح: '+oversized.length+' قطعة أكبر من المساحة المتاحة باللوح.':sheets.length+' لوح في ترتيب تجريبي (غير محسّن)');
 status.classList.toggle('warn',!!oversized.length);
}
for(const id of Object.keys(limits))$(id).addEventListener('input',render);
$('kExample').onclick=()=>{
 if(placed.length&&!confirm('تحميل المثال يستبدل توزيع المطبخ الحالي. تكمّل؟'))return;
 const mode=$('rpShape');mode.value='rect';mode.dispatchEvent(new Event('change'));if(mode.value!=='rect')return;
 for(const [id,v] of [['t6w',4200],['t6l',3300],['t6h',2800]]){$(id).value=v;$(id).dispatchEvent(new Event('input',{bubbles:true}));}
 const {room:g}=roomState(),mk=(t,wall,o,w,d,h,b)=>({t,wall,o,w,d,h,b,inset:0});
 const examples={bedroom:[mk('ward3',0,0,1500,580,2200,0),mk('night',0,1700,450,400,500,0),mk('bed2',1,300,1800,2000,450,0),mk('dresser',2,1200,1200,480,800,0)],niche:[mk('niche3',0,300,1500,450,2000,0),mk('buffet',2,900,1600,500,900,0)]};
 const list=examples[catKey];
 const good=[];for(const u of list){const err=check(u,g,good,-1);if(err){setError(err);return;}good.push(u);}placed=good;bound=signature(g);edit(-1);$('kpWall').value='0';render();
};

root.addEventListener('room-plan-change',()=>{setError('');render();});tab(catKey);render();
})();
