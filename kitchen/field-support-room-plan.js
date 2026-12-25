(()=>{
'use strict';
const $=id=>document.getElementById(id), root=$('t6')||$('rpStandalone'); if(!root)return;
const svg=$('rpSketch'), inputs=$('rpCorners'), shape=$('rpShape'), count=$('rpCount'), status=$('rpStatus'), exportBtn=$('rpExport');
const mm=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
const EPS=1e-7;
const surveyView=false;
let site=[],siteBound=null;
const orient=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const on=(a,b,c)=>Math.abs(orient(a,b,c))<EPS&&c.x>=Math.min(a.x,b.x)-EPS&&c.x<=Math.max(a.x,b.x)+EPS&&c.y>=Math.min(a.y,b.y)-EPS&&c.y<=Math.max(a.y,b.y)+EPS;
const crosses=(a,b,c,d)=>{const p=orient(a,b,c),q=orient(a,b,d),r=orient(c,d,a),s=orient(c,d,b);return (p>EPS&&q< -EPS||q>EPS&&p< -EPS)&&(r>EPS&&s< -EPS||s>EPS&&r< -EPS)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);};
function validate(p,w,l,h,checkBounds=true){
 if(!(Number.isFinite(h)&&h>=1800&&h<=4000))return {error:'أدخل ارتفاعًا بين ١٨٠٠ و٤٠٠٠ مم.'};
 if(checkBounds&&!(w>=1000&&w<=12000&&l>=1000&&l<=12000))return {error:'أدخل عرضًا وطولًا بين ١٠٠٠ و١٢٠٠٠ مم.'};
 if(p.length<3||p.length>24||p.some(a=>!Number.isFinite(a.x)||!Number.isFinite(a.y)||Math.abs(a.x)>12000||Math.abs(a.y)>12000))return {error:'راجع إحداثيات الزوايا بالمليمتر. املأ كل الزوايا بالترتيب حول الغرفة.'};
 const n=p.length;
 if(new Set(p.map(a=>a.x+','+a.y)).size!==n)return {error:'فيه زاوية متكررة. لا تكرر أول ركن في آخر صف.'};
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n],c=p[(i+2)%n];
  if(Math.abs(orient(a,b,c))<EPS)return {error:'ثلاث زوايا متتالية على خط واحد. احذف الركن الزائد حتى يطابق العدد الحيطات الفعلية.'};
  for(let j=i+2;j<n;j++)if(!(i===0&&j===n-1)&&crosses(a,b,p[j],p[(j+1)%n]))return {error:'الحيطات بتتقاطع أو بتلمس بعضها. رتّب الزوايا على محيط الغرفة.'};
 }
 const area=Math.abs(p.reduce((s,a,i)=>s+a.x*p[(i+1)%n].y-a.y*p[(i+1)%n].x,0))/2;
 if(area<250000)return {error:'مساحة المخطط صغيرة جدًا. راجع المقاسات والترتيب.'};
 const x=Math.min(...p.map(a=>a.x)),y=Math.min(...p.map(a=>a.y)),W=Math.max(...p.map(a=>a.x))-x,L=Math.max(...p.map(a=>a.y))-y;
 if(!(W>=1000&&W<=12000&&L>=1000&&L<=12000))return {error:'أبعاد حدود المخطط خارج نطاق ١٠٠٠ إلى ١٢٠٠٠ مم.'};
 if(checkBounds&&(Math.abs(W-w)>EPS||Math.abs(L-l)>EPS))return {error:'حدود المخطط من الزوايا '+mm(W)+' × '+mm(L)+' مم، ولا تطابق العرض والطول المدخلين. صحّح المقاسات أو الزوايا؛ الرسم لن يتمدّد تلقائيًا.'};
 return {p,W,L,h,area,x,y,lengths:p.map((a,i)=>Math.hypot(p[(i+1)%n].x-a.x,p[(i+1)%n].y-a.y))};
}
const raw=(id)=>{const v=$(id).value.trim();return v===''?NaN:Number(v);};
const corners=()=>Array.from(inputs.querySelectorAll('tr'),(r)=>Array.from(r.querySelectorAll('input'),i=>i.value.trim()===''?NaN:+i.value)).map(([x,y])=>({x,y}));
function rows(n,p=corners()){
 inputs.replaceChildren();
 for(let i=0;i<n;i++){
  const row=inputs.insertRow(),heading=document.createElement('th');heading.scope='row';heading.textContent=i+1;row.append(heading);
  for(const ax of ['x','y']){const c=row.insertCell(),v=document.createElement('input');v.type='number';v.setAttribute('aria-label','الزاوية '+(i+1)+'، '+ax.toUpperCase()+' مم');v.step='any';v.inputMode='decimal';if(Number.isFinite(p[i]?.[ax]))v.value=p[i][ax];c.append(v);}
 }
}
function draw(g){
 svg.replaceChildren();svg.hidden=!!g.error;svg.style.display=g.error?'none':'block'; if(g.error)return;
 const node=(name,attrs)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);return el;};
 const s=Math.min(344/g.W,224/g.L),ox=(420-g.W*s)/2,oy=(300-g.L*s)/2;
 const points=g.p.map(({x,y})=>[ox+(x-g.x)*s,oy+(g.L-(y-g.y))*s]);
 node('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:'#e3eee9',stroke:'#245949','stroke-width':3,'stroke-linejoin':'round'});
 siteBoxes(g).forEach(b=>{node('polygon',{points:b.p.map(a=>[ox+(a.x-g.x)*s,oy+(g.L-a.y+g.y)*s].join(',')).join(' '),fill:'#d48948','fill-opacity':.45,stroke:'#9a461c','stroke-width':1.4,'data-site':b.name}); const q=b.p.reduce((t,a)=>[t[0]+a.x/4,t[1]+a.y/4],[0,0]);node('text',{x:ox+(q[0]-g.x)*s,y:oy+(g.L-q[1]+g.y)*s-4,fill:'#8b3f22','font-size':12,'text-anchor':'middle'}).textContent=b.label;});
 points.forEach(([x,y],i)=>{node('circle',{cx:x,cy:y,r:10,fill:'#245949'});node('text',{x,y:y+4,fill:'#fff','font-size':12,'text-anchor':'middle'}).textContent=i+1;});
}
function footprint(){
 const w=raw('t6w'),l=raw('t6l'),h=raw('t6h');
 if(shape.value==='custom')return validate(corners(),w,l,h);
 if(shape.value==='jog'){
  const parts=$('t6poly').value.trim().split(/[\n;]+/).filter(Boolean).map(part=>part.trim().split(/\s*,\s*/));
  const p=parts.map(a=>({x:a.length===2&&a[0]!==''?+a[0]:NaN,y:a.length===2&&a[1]!==''?+a[1]:NaN}));
  if(p.length>1&&p[0].x===p.at(-1).x&&p[0].y===p.at(-1).y)p.pop();
  if(p.some((a,i)=>a.x!==p[(i+1)%p.length].x&&a.y!==p[(i+1)%p.length].y))return {error:'وضع الشطرة يقبل الحيطات المتعامدة فقط. للحيطة المائلة اختار «شكل حر».'};
  return validate(p,w,l,h,false);
 }
 return validate([{x:0,y:0},{x:w,y:0},{x:w,y:l},{x:0,y:l}],w,l,h);
}
function render(){
 const g=footprint();draw(g);exportBtn.disabled=!!g.error;$('rpStep').disabled=!!g.error||!!(siteBound&&siteBound!==siteSig(g));siteUI(g);status.classList.toggle('rpError',!!g.error);
 root.dispatchEvent(new CustomEvent('room-plan-change'));
 status.textContent=g.error||g.p.length+' حيطات • العرض '+mm(g.W)+' مم • الطول '+mm(g.L)+' مم • الارتفاع '+mm(g.h)+' مم • المساحة '+mm(g.area/1000000)+' م²';
 $('rpWalls').replaceChildren();if(g.error)return;
 for(const [i,len] of g.lengths.entries()){const it=document.createElement('li');it.textContent='حيطة '+(i+1)+': '+mm(len)+' مم'; $('rpWalls').append(it);}
}
function sync(){
 const m=shape.value, legacy=$('t6roommode');$('rpCustom').hidden=m!=='custom';if($('rpLegacy'))$('rpLegacy').hidden=m==='custom';$('rpJogNote').hidden=m!=='jog';$('t6w').readOnly=$('t6l').readOnly=m==='jog'; $('t6polybox').hidden=m!=='jog';
 if(m!=='custom'){
  const v=m==='jog'?'poly':'rect';if(legacy.value!==v){legacy.value=v;legacy.dispatchEvent(new Event('change'));}
 }
 const g=m==='jog'?footprint():null;if(g&&!g.error){$('t6w').value=g.W;$('t6l').value=g.L;}
 render();
}
function dxf(g){
 // Editable, connected LINE entities, XY = entered X/Y, no model scale or furniture.
 const t=[],add=(...v)=>t.push(...v),section=n=>add(0,'SECTION',2,n),end=()=>add(0,'ENDSEC');
 const f=n=>Object.is(n,-0)?'0':String(n);
 section('HEADER');add(9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,9,'$LUNITS',70,2);end();
 section('ENTITIES');g.p.forEach((a,i)=>{const b=g.p[(i+1)%g.p.length];add(0,'LINE',5,(256+i).toString(16),100,'AcDbEntity',8,'0',100,'AcDbLine',10,f(a.x),20,f(a.y),30,0,11,f(b.x),21,f(b.y),31,0);});end();add(0,'EOF');return t.join('\r\n')+'\r\n';
}
const siteTypes={socket:'فيشة',ac:'تكييف',gypsum:'جبس',skirting:'نعلة / وزرة',column:'عمود',plumbing:'سباكة',obstacle:'عائق',window:'فتحة شباك إنشائية',door:'فتحة باب إنشائية',none:'بدون كهرباء'};
const siteSig=g=>g.error?'':JSON.stringify([g.p,g.h]);
const additionalInset=t=>['column','plumbing','obstacle'].includes(t);
const siteFields=['rsOffset','rsWidth','rsDepth','rsBottom','rsHeight','rsInset'];
function siteWall(g,i){const a=g.p[i],b=g.p[(i+1)%g.p.length],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),signed=g.p.reduce((s,q,j)=>s+q.x*g.p[(j+1)%g.p.length].y-q.y*g.p[(j+1)%g.p.length].x,0),sign=Math.sign(signed);return {a,l,ux:dx/l,uy:dy/l,nx:-dy/l*sign,ny:dx/l*sign};}
const opening=t=>t==='door'||t==='window';
function siteBox(r,g,i){const w=siteWall(g,r.wall),p=[[0,0],[r.width,0],[r.width,r.depth],[0,r.depth]].map(([x,y])=>({x:w.a.x+w.ux*(r.offset+x)+w.nx*(y+(r.inset||0)),y:w.a.y+w.uy*(r.offset+x)+w.ny*(y+(r.inset||0))}));const label={socket:'S',ac:'AC',gypsum:'G',skirting:'B',window:'WIN',door:'D',column:'COL',plumbing:'PL',obstacle:'OBS'}[r.t]+(i+1);return {p,z:r.bottom,top:r.t==='gypsum'?g.h:r.bottom+r.height,name:r.t.toUpperCase()+'_WALL_'+(r.wall+1)+'_ITEM_'+(i+1),label};}
function siteBoxes(g){return g.error||siteSig(g)!==siteBound?[]:site.flatMap((r,i)=>r.t==='none'?[]:[siteBox(r,g,i)]);}
function validateSite(r,g,others){
 if(!r||!Object.hasOwn(siteTypes,r.t)||!Number.isInteger(r.wall)||r.wall<0||r.wall>=g.p.length)return 'اختار نوع عنصر ورقم حيطة صالحين.';
 const conflict=(a,b)=>a.wall===b.wall&&(a.t==='none'&&['none','socket'].includes(b.t)||b.t==='none'&&a.t==='socket');
 if(others.some(o=>conflict(r,o)))return 'على الحيطة سجل فيشة أو تأكيد بدون كهرباء متعارض. احذف السجل القديم أولًا.';
 if(r.t==='none')return '';
 const inset=r.inset??0;if(!Number.isFinite(inset)||inset<0||inset>24000||!additionalInset(r.t)&&inset!==0)return 'المسافة من الحيطة غير صالحة.';
 if(![r.offset,r.width,r.depth,r.bottom].every(Number.isFinite)||r.offset<0||r.width<=0||r.depth<=0||r.bottom<0)return 'املأ الأبعاد الفعلية والموقع. العرض والعمق أكبر من صفر.';
 const w=siteWall(g,r.wall);if(r.offset+r.width>w.l+EPS)return 'العنصر بيتعدى نهاية الحيطة.';
 if(r.t==='gypsum'?r.bottom>=g.h:!Number.isFinite(r.height)||r.height<=0||r.bottom+r.height>g.h+EPS)return 'راجع ارتفاع العنصر. لازم يكون بين الأرض والسقف.';
 const box=siteBox(r,g,0);
 const inside=q=>{let hit=false;for(let i=0;i<g.p.length;i++){const a=g.p[i],b=g.p[(i+1)%g.p.length];if(on(a,b,q))return true;if((a.y>q.y)!==(b.y>q.y)&&q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;};
 const local=q=>({x:(q.x-w.a.x)*w.ux+(q.y-w.a.y)*w.uy-r.offset,y:(q.x-w.a.x)*w.nx+(q.y-w.a.y)*w.ny-inset});
 const cuts=(a,b)=>{let lo=0,hi=1;for(const [axis,end] of [['x',r.width],['y',r.depth]]){if(end<=2*EPS)return false;const v=b[axis]-a[axis];if(Math.abs(v)<EPS){if(a[axis]<=EPS||a[axis]>=end-EPS)return false;continue;}const t0=(EPS-a[axis])/v,t1=(end-EPS-a[axis])/v;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(hi<=lo)return false;}return true;};
 if(!box.p.every(inside)||g.p.map(local).some((a,i,p)=>cuts(a,p[(i+1)%p.length])))return 'العنصر بيخرج عن حدود الغرفة أو يدخل في الشطرة.';
 return '';
}
function siteUI(g){
 const list=$('rsList'),wall=$('rsWall'),prev=wall.value,valid=!g.error,same=valid&&(!siteBound||siteBound===siteSig(g));
 list.replaceChildren();wall.replaceChildren();if(valid){g.lengths.forEach((len,i)=>wall.add(new Option('حيطة '+(i+1)+' · '+mm(len)+' مم',String(i))));if(prev!==''&&+prev<g.lengths.length)wall.value=prev;}
 $('rsCeiling').value=valid?g.h:'';$('rsAdd').disabled=!same;$('rsSave').disabled=!same;$('rsReset').hidden=!siteBound||same;
 $('rsStatus').classList.toggle('rpError',!same);$('rsStatus').textContent=!valid?'صحّح البلان الأول.':!same?'مقاسات الغرفة اتغيّرت. ارجع لنفس المقاسات أو امسح سجل الموقع. STEP متوقف لحد ما تختار.':site.length?'الأبعاد حسب القياس المدخل. راجعها قبل التصدير.':'مفيش تسجيلات للموقع لسه. ده مش معناه إن مفيش كهرباء أو تكييف.';
 if(same)site.forEach((r,i)=>{const li=document.createElement('li');const text=siteTypes[r.t]+' · حيطة '+(r.wall+1);const z=r.t==='gypsum'?' · من الأرض للجبس '+mm(r.bottom)+' مم · للسقف '+mm(g.h)+' مم · النزول '+mm(g.h-r.bottom)+' مم':' · من الأرض لأسفل العنصر '+mm(r.bottom)+' مم · ارتفاع '+mm(r.height)+' مم';li.append(r.t==='none'?text:text+' · بداية '+mm(r.offset)+' مم · عرض '+mm(r.width)+(opening(r.t)?' مم · علامة فتحة إنشائية':' مم · عمق '+mm(r.depth)+(r.inset?' مم · بعيد عن الحيطة '+mm(r.inset):'')+' مم')+z);const b=document.createElement('button');b.type='button';b.textContent='حذف';b.onclick=()=>{site.splice(i,1);if(!site.length)siteBound=null;render();};li.append(b);list.append(li);});
}
function attachSite(){
 const type=$('rsType');for(const t of ['column','plumbing','obstacle'])type.add(new Option(siteTypes[t],t));const label=document.createElement('label'),inset=document.createElement('input');inset.id='rsInset';inset.type='number';inset.min='0';inset.step='any';inset.value='0';label.append('البعد للداخل من الحيطة مم ',inset);$('rsDepth').closest('label').after(label);const show=()=>{const t=type.value;$('rsCeilingLabel').hidden=t!=='gypsum';siteFields.forEach(id=>{const hide=t==='none'||id==='rsInset'&&!additionalInset(t)||t==='gypsum'&&id==='rsHeight'||opening(t)&&id==='rsDepth'||['door','skirting'].includes(t)&&id==='rsBottom';$(id).closest('label').hidden=hide;$(id).disabled=hide;});$('rsWidthText').textContent=opening(t)?'عرض الفتحة الإنشائية مم':'العرض على الحيطة مم';$('rsHeightText').textContent=opening(t)?'ارتفاع الفتحة الإنشائية مم':'ارتفاع العنصر مم';$('rsBottomLabel').querySelector('span').textContent=t==='gypsum'?'من الأرض لأسفل الجبس مم':'من الأرض لأسفل العنصر مم';};show();type.onchange=show;
 function warn(m){$('rsStatus').textContent=m;$('rsStatus').classList.add('rpError');}
 $('rpSiteForm').onsubmit=e=>{e.preventDefault();const g=footprint(),t=type.value;if(g.error||siteBound&&siteBound!==siteSig(g))return;if(site.length>=48){warn('الحد الأقصى ٤٨ سجلًا للموقع.');return;}const wall=+$('rsWall').value;let [offset,width,depth,bottom,height,inset]=siteFields.map(raw);if(opening(t))depth=1;if(['door','skirting'].includes(t))bottom=0;const r=t==='none'?{t,wall}:t==='gypsum'?{t,wall,offset,width,depth,bottom}:{t,wall,offset,width,depth,bottom,height,...(additionalInset(t)?{inset}:{})};const error=validateSite(r,g,site);if(error){warn(error);return;}site.push(r);siteBound=siteSig(g);siteFields.forEach(id=>$(id).value='');render();};
 $('rsReset').onclick=()=>window.MihwarKitchenUI.ask('تمسح تفاصيل الموقع المسجّلة؟',()=>{site=[];siteBound=null;render();});
 $('rsSave').onclick=()=>{const g=footprint();if(g.error||siteBound&&siteBound!==siteSig(g))return;download(JSON.stringify({format:'step-tool-survey-v1',room:{p:g.p,h:g.h,mode:shape.value},features:site},null,2),'application/json','room-survey-mm-reference.json');};
 $('rpImportOpen').onclick=()=>{$('rpSite').open=true;$('rsLoad').click();};
 $('rsLoad').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
  if(f.size>160000)throw Error('ملف رفع المقاس أكبر من المسموح.');const j=JSON.parse(await f.text());if(j?.mihwarEditor?.parked?.length)throw Error('الرفع فيه عناصر محتفظ بها بلا موقع. افتحه في رفع المقاسات وراجعها الأول.');const old=j.format==='step-tool-site-v1';if(!old&&j.format!=='step-tool-survey-v1'||!Array.isArray(j.features)||j.features.length>48||!Array.isArray(j.room?.p))throw Error('ملف رفع المقاس غير صالح.');
  const pts=j.room.p.map(q=>({x:q?.x,y:q?.y})),g=validate(pts,0,0,j.room.h,false);if(g.error)throw Error(g.error);
  const orth=pts.every((a,i)=>a.x===pts[(i+1)%pts.length].x||a.y===pts[(i+1)%pts.length].y);const rect=JSON.stringify(pts)===JSON.stringify([{x:0,y:0},{x:g.W,y:0},{x:g.W,y:g.L},{x:0,y:g.L}]);
  const m=old?(rect?'rect':orth?'jog':'custom'):j.room.mode;if(!['rect','jog','custom'].includes(m)||m==='rect'&&!rect||m==='jog'&&!orth)throw Error('شكل الغرفة في ملف رفع المقاس غير صالح.');
  const ok=[];for(const r of j.features){const err=validateSite(r,g,ok);if(err)throw Error(err);const {t,wall,offset,width,depth,bottom,height,inset}=r;if(opening(t)&&depth!==1||['door','skirting'].includes(t)&&bottom!==0)throw Error('قياس الفتحة أو النعلة غير صالح.');ok.push(t==='none'?{t,wall}:t==='gypsum'?{t,wall,offset,width,depth,bottom}:{t,wall,offset,width,depth,bottom,height,...(additionalInset(t)?{inset:inset??0}:{})});}
  window.MihwarKitchenUI.ask('استيراد رفع المقاس يستبدل البلان وتفاصيل الموقع الحالية. تكمّل؟',()=>{
  $('t6w').value=g.W;$('t6l').value=g.L;$('t6h').value=g.h;shape.value=m;
  if(m==='custom'){count.value=pts.length;rows(pts.length,pts);}if(m==='jog')$('t6poly').value=pts.map(q=>q.x+','+q.y).join('; ');
  site=ok;siteBound=site.length?siteSig(g):null;sync();
  if($('t6')&&m==='jog')$('t6polyapply').click();else if($('t6')&&m==='rect')$('t6h').dispatchEvent(new Event('change'));
  $('rsStatus').textContent='تم استيراد البلان وتفاصيل الموقع. راجعها وابدأ التصميم على نفس المقاسات.';if(surveyView)$('kpSection').hidden=false;});
 }catch(x){warn(x instanceof SyntaxError?'ملف رفع المقاس غير صالح.':x.message);}};
}
function roomStep(g){
 const out=[],add=x=>(out.push('#'+(out.length+1)+'='+x+';'), '#'+out.length),n=x=>{if(Math.abs(x)<1e-12)x=0;const v=x.toFixed(10).replace(/0+$/,'');return v.endsWith('.')?v+'0':v;},vec=a=>'('+a.map(n).join(',')+')';
 const point=a=>add("CARTESIAN_POINT('',"+vec(a)+')'),direction=a=>add("DIRECTION('',"+vec(a)+')'),axis=(p,z,x)=>add("AXIS2_PLACEMENT_3D('',"+point(p)+','+direction(z)+','+direction(x)+')');
 function prism(data){
 let p=data.p.map(q=>[q.x,q.y]);const k=p.length;if(p.reduce((s,q,i)=>s+q[0]*p[(i+1)%k][1]-q[1]*p[(i+1)%k][0],0)<0)p.reverse();
 const xyz=[...p.map(q=>[...q,data.z]),...p.map(q=>[...q,data.top])],cp=xyz.map(point),verts=cp.map(a=>add("VERTEX_POINT('',"+a+')')),edges=new Map();
 function edge(a,b){const lo=Math.min(a,b),hi=Math.max(a,b),key=lo+':'+hi;if(!edges.has(key)){const d=xyz[hi].map((v,i)=>v-xyz[lo][i]),len=Math.hypot(...d);const line=add("LINE('',"+cp[lo]+','+add("VECTOR('',"+direction(d.map(v=>v/len))+',1.0)')+')');edges.set(key,add("EDGE_CURVE('',"+verts[lo]+','+verts[hi]+','+line+',.T.)'));}return add("ORIENTED_EDGE('',*,*,"+edges.get(key)+','+(a===lo?'.T.':'.F.')+')');}
 function face(list,normal,x){const loop=add("EDGE_LOOP('',("+list.map((v,i)=>edge(v,list[(i+1)%list.length])).join(',')+'))');const bound=add("FACE_OUTER_BOUND('',"+loop+',.T.)');const plane=add("PLANE('',"+axis(xyz[list[0]],normal,x)+')');return add("ADVANCED_FACE('',("+bound+'),'+plane+',.T.)');}
 const floor=p.map((_,i)=>i),faces=[face(floor.slice().reverse(),[0,0,-1],[1,0,0]),face(floor.map(i=>k+i),[0,0,1],[1,0,0])];
 for(let i=0;i<k;i++){const j=(i+1)%k,dx=p[j][0]-p[i][0],dy=p[j][1]-p[i][1],len=Math.hypot(dx,dy);faces.push(face([i,j,j+k,i+k],[dy/len,-dx/len,0],[dx/len,dy/len,0]));}
 const shell=add("CLOSED_SHELL('',("+faces.join(',')+'))'),solid=add("MANIFOLD_SOLID_BREP('"+data.name+"',"+shell+')');return solid;
 }
 const solids=[prism({p:g.p,z:0,top:g.h,name:'ROOM_ENVELOPE_REFERENCE'}),...siteBoxes(g).map(prism)];
 const length=add('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'),angle=add('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'),solidAngle=add('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())'),accuracy=add("UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),"+length+",'distance_accuracy_value','')");
 const context=add('(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT(('+accuracy+'))GLOBAL_UNIT_ASSIGNED_CONTEXT(('+length+','+angle+','+solidAngle+"))REPRESENTATION_CONTEXT('',''))");
 const placement=axis([0,0,0],[0,0,1],[1,0,0]),rep=add("ADVANCED_BREP_SHAPE_REPRESENTATION('Room envelope reference',("+[placement,...solids].join(',')+'),'+context+')');
 const app=add("APPLICATION_CONTEXT('automotive design')"),pc=add("PRODUCT_CONTEXT('',"+app+",'mechanical')"),prod=add("PRODUCT('Room envelope reference','Room envelope reference','',("+pc+'))'),form=add("PRODUCT_DEFINITION_FORMATION('','',"+prod+')'),dc=add("PRODUCT_DEFINITION_CONTEXT('part definition',"+app+",'design')"),def=add("PRODUCT_DEFINITION('design','',"+form+','+dc+')'),shape=add("PRODUCT_DEFINITION_SHAPE('','',"+def+')');add('SHAPE_DEFINITION_REPRESENTATION('+shape+','+rep+')');
 return "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('Room envelope reference only'),'2;1');\nFILE_NAME('room-envelope-mm-reference.step','"+new Date().toISOString().slice(0,19)+"',(''),(''),'Room planner','Room planner','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n"+out.join('\n')+'\nENDSEC;\nEND-ISO-10303-21;\n';
}
const stepBtn=$('rpStep');
function download(data,mime,name){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([data],{type:mime}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
exportBtn.onclick=()=>{const g=footprint();if(exportBtn.disabled||g.error)return;download(dxf(g),'application/dxf','room-plan-'+g.p.length+'walls-mm-reference.dxf');};
stepBtn.onclick=()=>{const g=footprint();if(stepBtn.disabled||g.error)return;download(roomStep(g),'application/step','room-envelope-'+g.p.length+'walls-mm-reference.step');};
shape.addEventListener('change',()=>{if(shape.value==='jog'&&$('t6roommode').value!=='poly'&&$('t6runs')?.querySelector('select')&&!confirm('تغيير نوع الغرفة للشطرة يعيد توزيع الوحدات الحالية. تكمّل؟')){shape.value=$('t6roommode').value==='poly'?'jog':'rect';sync();return;}
 if(shape.value==='rect'&&$('t6runs')&&$('t6roommode').value==='poly'&&!confirm('الرجوع للمستطيل يعيد توزيع الوحدات الحالية. تكمّل؟')){shape.value='jog';sync();return;}
 sync();});
count.addEventListener('change',()=>{const n=+count.value;if(Number.isInteger(n)&&n>=3&&n<=24){rows(n);render();}else count.value=corners().length;});
$('rpExample').onclick=()=>{const w=raw('t6w'),l=raw('t6l');if(!(w>=1000&&w<=12000&&l>=1000&&l<=12000)){render();return;}const a=Math.round(w*.8),b=Math.round(l*.72);count.value=5;rows(5,[{x:0,y:0},{x:w,y:0},{x:w,y:b},{x:a,y:l},{x:0,y:l}]);render();};
for(const id of ['t6w','t6l','t6h'])$(id).addEventListener('input',render);
inputs.addEventListener('input',render);
$('t6poly').addEventListener('input',sync);
for(const id of ['t6polyexample','t6polyapply'])$(id).addEventListener('click',()=>{shape.value='jog';if(id==='t6polyexample'&&!$('t6runs'))$('t6poly').value='0,0; 4300,0; 4300,2200; 2500,2200; 2500,3500; 0,3500';sync();});
function reflectLegacy(){shape.value=$('t6roommode').value==='poly'?'jog':'rect';sync();}
// AR handoffs and older project imports can change the hidden legacy room selector.
new MutationObserver(()=>{if(root.offsetWidth&&shape.value!=='custom'&&(shape.value==='jog')!==($('t6roommode').value==='poly'))reflectLegacy();}).observe($('t6polybox'),{attributes:true,attributeFilter:['hidden']});
$('t6roommode').addEventListener('change',()=>{if(shape.value!=='custom'&&(shape.value==='jog')!==($('t6roommode').value==='poly'))reflectLegacy();});
$('t6jsonin')?.addEventListener('change',()=>setTimeout(()=>{if(shape.value!=='custom')reflectLegacy();},250));
let surveySource=null,surveySig=null;
const roomSurveyKey=(p,h,features)=>JSON.stringify([p,h,features]);
root.roomPlanSnapshot=()=>{const room=footprint();if(!room.error)room.site=siteSig(room)===siteBound?site:[];return {room,shape:shape.value};};
// Keep legacy JSON intact; the project library restores the exact saved plan and site data.
root.kitchenCaptureRoom=()=>{const g=footprint();return g.error||(site.length&&siteBound!==siteSig(g))?null:{p:g.p,h:g.h,mode:shape.value,features:site,...(surveySource&&surveySig===roomSurveyKey(g.p,g.h,site)?{survey:surveySource}:{})};};
root.kitchenReadRoom=(input)=>{
 if(!input||!Array.isArray(input.p)||input.p.length>24||!Array.isArray(input.features??[])||(input.features?.length||0)>48)throw Error('بيانات البلان المحفوظ غير صالحة.');
 const pts=input.p.map(q=>({x:q?.x,y:q?.y})),g=validate(pts,0,0,input.h,false);if(g.error)throw Error(g.error);
 const ortho=pts.every((a,i)=>a.x===pts[(i+1)%pts.length].x||a.y===pts[(i+1)%pts.length].y);
 const rect=JSON.stringify(pts)===JSON.stringify([{x:0,y:0},{x:g.W,y:0},{x:g.W,y:g.L},{x:0,y:g.L}]);
 const mode=input.mode??(rect?'rect':ortho?'jog':'custom');
 if(!['rect','jog','custom'].includes(mode)||mode==='rect'&&!rect||mode==='jog'&&!ortho)throw Error('شكل البلان المحفوظ غير صالح.');
 const features=[];for(const r of input.features??[]){if(!r||typeof r!=='object')throw Error('فيه عنصر موقع غير صالح.');const err=validateSite(r,g,features);if(err)throw Error(err);const {t,wall,offset,width,depth,bottom,height,inset}=r;if(opening(t)&&depth!==1||['door','skirting'].includes(t)&&bottom!==0)throw Error('قياس الفتحة أو النعلة غير صالح.');features.push(t==='none'?{t,wall}:t==='gypsum'?{t,wall,offset,width,depth,bottom}:{t,wall,offset,width,depth,bottom,height,...(additionalInset(t)?{inset:inset??0}:{})});}
 const proof=input.survey;if(proof!==undefined&&(!proof||typeof proof!=='object'||Object.keys(proof).length!==3||!['project','item','version'].every(k=>typeof proof[k]==='string'&&/^[a-f0-9]{32}$/.test(proof[k]))))throw Error('مرجع رفع المقاس غير صالح.');
 g.site=features;return {g,mode,features,...(proof?{survey:{project:proof.project,item:proof.item,version:proof.version}}:{})};
};
root.kitchenApplyRoom=({g,mode,features,survey})=>{
 surveySource=survey||null;surveySig=survey?roomSurveyKey(g.p,g.h,features):null;
 $('t6w').value=g.W;$('t6l').value=g.L;$('t6h').value=g.h;shape.value=mode;
 if(mode==='custom'){count.value=g.p.length;rows(g.p.length,g.p);}if(mode==='jog')$('t6poly').value=g.p.map(q=>q.x+','+q.y).join('; ');
 site=features;siteBound=site.length?siteSig(g):null;sync();
};
root.kitchenBlankRoom=()=>{surveySource=surveySig=null;shape.value='rect';for(const id of ['t6w','t6l','t6h','t6poly'])$(id).value='';site=[];siteBound=null;sync();};

attachSite();rows(5,[]);reflectLegacy();
if(surveyView){$('rpHeading').textContent='رفع مقاسات';$('rpSurveyActions').hidden=false;$('kpSection').hidden=true;$('rpMeasure').href='ar-measure.html?return=plan&survey=1';$('rpOpenFurniture').onclick=()=>{$('kpSection').hidden=false;$('kpSection').scrollIntoView();};}
$('rpMeasure').hidden=!window.isSecureContext||!['https:','http:'].includes(location.protocol);
if(!$('t6')&&new URLSearchParams(location.search).get('measure')==='done'){
 const note=$('rpMeasurement');note.hidden=false;const key='step-tool-plan-measure';
 try{
  const stored=localStorage.getItem(key);localStorage.removeItem(key);const j=JSON.parse(stored);const isPoly=j?.format==='step-tool-ar-measure-v2',isRect=j?.format==='step-tool-ar-measure-v1';if(!isPoly&&!isRect)throw Error();
  const h=j.room.H,w=j.room.W,l=j.room.L;let pts;
  if(isPoly){if(!Array.isArray(j.room.poly))throw Error();pts=j.room.poly.map(q=>({x:q.x,y:q.z}));if(pts.some((a,i)=>a.x!==pts[(i+1)%pts.length].x&&a.y!==pts[(i+1)%pts.length].y))throw Error();}
  else pts=[{x:0,y:0},{x:w,y:0},{x:w,y:l},{x:0,y:l}];
  const g=validate(pts,w,l,h,!isPoly);if(g.error)throw Error();
  $('t6w').value=g.W;$('t6l').value=g.L;$('t6h').value=g.h;shape.value=isPoly?'jog':'rect';
  if(isPoly)$('t6poly').value=pts.map(q=>q.x+','+q.y).join('; ');sync();
  note.dataset.transferred='true';note.textContent=String(j.source).startsWith('webxr')?'تم نقل قياس AR التقريبي. راجع المقاسات بالمتر قبل تصدير DXF.':'تم نقل المقاسات اليدوية. راجع البلان ثم صدّر DXF.';
 }catch(e){note.textContent='ما وصلش قياس صالح للبلان. استبدل أرقام المثال بمقاسات غرفتك قبل التصدير.';exportBtn.disabled=stepBtn.disabled=true;}
}
})();
