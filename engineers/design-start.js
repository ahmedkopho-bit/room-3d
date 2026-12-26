'use strict';
window.MihwarDesignStart=({get,start,open,canResume,resume,onSelect})=>{
 const ids=['foundation-w','foundation-h','foundation-d'],fields=ids.map(get),opts=[...get('foundation-types').querySelectorAll('[data-foundation-start]')],ns='http://www.w3.org/2000/svg',outline=get('foundation-outline'),help=get('foundation-outline-hint');
 const profiles={wardrobe:{name:'خزانة / دريسنج',room:false,dims:[2400,2400,600],cols:4},tv:{name:'وحدة تلفزيون',room:false,dims:[1800,450,400],cols:3},bedroom:{name:'بلان توزيع غرفة النوم',room:true,dims:[4000,3500,2800]},niche:{name:'بلان توزيع النيش والبوفيه',room:true,dims:[3500,3000,2800]}};
 const roomLimits=[[1000,12000],[1000,12000],[1800,4000]],pieceLimits=[[300,8000],[500,3200],[200,900]],saved=new Map();let kind='',surveyJob=0;
 const canvas=outline.parentElement,chooser=document.createElement('div');chooser.className='foundation-angle';chooser.setAttribute('role','group');chooser.setAttribute('aria-label','زاوية المعاينة');let angle='front';
 const angleButtons=[['front','واجهة'],['oblique','3D']].map(([value,label])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.angle=value;b.onclick=()=>{angle=value;sketch();};chooser.append(b);return b;});canvas.prepend(chooser);outline.setAttribute('viewBox','0 0 500 310');
 const svg=(tag,a,t)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))el.setAttribute(k,v);if(t)el.textContent=t;outline.append(el);return el;};
 const spec=()=>profiles[kind];const limits=()=>spec().room?roomLimits:kind==='tv'?[pieceLimits[0],[250,3200],pieceLimits[2]]:pieceLimits;
 function values(){return fields.map(e=>e.valueAsNumber);}
 function valid(){return values().map((n,i)=>Number.isInteger(n)&&n>=limits()[i][0]&&n<=limits()[i][1]);}
 function sketch(){outline.replaceChildren();const okay=valid().every(Boolean),room=spec().room,[w,h,d]=values(),cols=+get('foundation-cols').value;outline.toggleAttribute('hidden',!okay);help.hidden=okay;chooser.hidden=room||!okay;for(const b of angleButtons)b.setAttribute('aria-pressed',String(b.dataset.angle===angle));if(!okay)return;
  const oblique=!room&&angle==='oblique',scale=Math.min((oblique?280:334)/(w+(oblique?d*.5:0)),(oblique?204:211)/(h+(oblique?d*.3:0))),a=w*scale,b=h*scale,dx=oblique?d*scale*.5:0,dy=oblique?d*scale*.3:0,x=(500-a-dx)/2,y=(300-b+dy)/2;
  const line=(x1,y1,x2,y2,stroke='#719b83')=>svg('line',{x1,y1,x2,y2,stroke,'stroke-width':1.4});
  if(oblique){svg('polygon',{points:`${x},${y} ${x+dx},${y-dy} ${x+a+dx},${y-dy} ${x+a},${y}`,fill:'#f2dfb7',stroke:'#846344','stroke-width':1.6});svg('polygon',{points:`${x+a},${y} ${x+a+dx},${y-dy} ${x+a+dx},${y+b-dy} ${x+a},${y+b}`,fill:'#b89367',stroke:'#846344','stroke-width':1.6});}
  svg('rect',{x,y,width:a,height:b,rx:1,fill:room?'#e5f0e7':'#d9ba90',stroke:'#426a53','stroke-width':2});
  if(!room)for(let i=0;i<cols;i++){const cw=a/cols,gap=Math.min(cw*.12,6),gy=Math.min(b*.10,7);svg('rect',{x:x+i*cw+gap,y:y+gy,width:Math.max(1,cw-2*gap),height:Math.max(1,b-2*gy),fill:'#f1dfbe',stroke:'#997e5e','stroke-width':1});}
  const text=(tx,ty,label,extra={})=>svg('text',{x:tx,y:ty,fill:'#294e3e','font-size':14,'font-family':'system-ui','font-weight':650,direction:'ltr','text-anchor':'middle',...extra},label);
  const wy=y-17,hx=x-17;line(x,wy,x+a,wy);line(x,wy-3,x,y);line(x+a,wy-3,x+a,y);text(x+a/2,wy-4,`${w} mm`);line(hx,y,hx,y+b);line(hx-3,y,x,y);line(hx-3,y+b,x,y+b);text(hx-5,y+b/2,`${h} mm`,{transform:`rotate(-90 ${hx-5} ${y+b/2})`});
  if(room)text(x+a/2,y+b/2,`H = ${d} mm`);else if(oblique)text(x+a+dx+7,y+14,`${d} mm`,{'text-anchor':'start'});
  outline.setAttribute('aria-label',room?'مسقط توضيحي للغرفة':oblique?'معاينة مجسمة للقطعة':'واجهة القطعة حسب المقاسات');
 }
 function refresh(){if(!kind)return;get('foundation-resume').hidden=!canResume(kind);}
 function select(value,focus=true){if(!Object.hasOwn(profiles,value))return;surveyJob++;if(kind)saved.set(kind,{dims:fields.map(e=>e.value),cols:get('foundation-cols').value});if(kind!==value)angle='front';kind=value;const p=spec(),old=saved.get(kind);for(const b of opts)b.setAttribute('aria-pressed',String(b.dataset.foundationStart===kind));
  get('foundation-brief').hidden=false;get('foundation-measure-title').textContent=(p.room?'مقاسات الغرفة · ':'مقاسات القطعة · ')+p.name;get('foundation-measure-note').textContent=p.room?'للغرفة المستطيلة. هتختار نوع الأثاث ومكانه على البلان في الخطوة اللي بعدها.':'ادخل العرض والارتفاع وعمق الهيكل من غير الضلف. المصمم بيضيف سُمك الضلف للعمق الكلي. تفاصيل الألواح والأبواب قابلة للتعديل.';
  get('foundation-h-label').textContent=p.room?'الطول مم':'الارتفاع مم';get('foundation-d-label').textContent=p.room?'ارتفاع الحيطة مم':'عمق الهيكل مم (من غير الضلف)';get('foundation-cols-box').hidden=p.room;get('foundation-nonrect').hidden=get('foundation-open-survey').hidden=!p.room;
  fields.forEach((f,i)=>{const [min,max]=limits()[i];f.min=min;f.max=max;f.value=old?.dims[i]??p.dims[i];f.removeAttribute('aria-invalid');});get('foundation-cols').value=old?.cols||String(p.cols||1);get('foundation-range').textContent=p.room?'العرض والطول 1000–12000 مم، والارتفاع 1800–4000 مم.':`العرض 300–8000 مم، والارتفاع ${limits()[1][0]}–3200 مم، وعمق الهيكل 200–900 مم.`;
  get('foundation-create').textContent=p.room?'افتح بلان التوزيع':'افتح التصميم';get('foundation-begin-status').textContent='';sketch();refresh();if(focus)fields[0].focus({preventScroll:true});}
 async function run(){if(!kind)return;const flags=valid(),p=spec(),dims=values(),cols=+get('foundation-cols').value,status=get('foundation-begin-status');
  fields.forEach((field,i)=>field.setAttribute('aria-invalid',String(!flags[i])));
  if(!flags.every(Boolean)){const i=flags.indexOf(false),[minimum,maximum]=limits()[i];status.textContent=`اكتب ${['العرض',p.room?'الطول':'الارتفاع',p.room?'ارتفاع الحيطة':'العمق'][i]} بالمليمتر، رقم بين ${minimum} و${maximum}.`;fields[i].focus();return;}
  // The editor defaults to an 18 mm carcass; its true board fit and cabinet geometry are still validated there.
  if(!p.room&&(dims[0]-18*(cols+1))/cols<150){status.textContent='العرض ده ضيق على عدد الأعمدة. قلّل الأعمدة أو راجع العرض.';get('foundation-cols').focus();return;}
  status.textContent='جاري تجهيز التصميم…';try{await start({kind,dims,cols});}catch{status.textContent='تعذّر فتح التصميم. راجع البيانات وحاول تاني.';}}
 for(const b of opts)b.onclick=()=>{select(b.dataset.foundationStart);onSelect?.(b.dataset.foundationStart);};
 function restore(value){if(value){select(value,false);return;}if(kind)saved.set(kind,{dims:fields.map(e=>e.value),cols:get('foundation-cols').value});kind='';surveyJob++;for(const b of opts)b.setAttribute('aria-pressed','false');get('foundation-brief').hidden=true;}
 for(const f of fields){f.addEventListener('input',()=>{get('foundation-begin-status').textContent='';if(kind)fields.forEach((field,i)=>field.setAttribute('aria-invalid',String(!valid()[i])));sketch();});f.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run();}});}
 get('foundation-cols').onchange=sketch;get('foundation-create').onclick=run;get('foundation-nonrect').onclick=()=>open(kind);get('foundation-resume').onclick=()=>resume(kind);
 const localSurvey=get('foundation-survey-file');get('foundation-open-survey').onclick=()=>localSurvey.click();
 localSurvey.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!kind||!spec().room)return;const job=++surveyJob,target=kind;
  try{const survey=await window.MihwarSite.file(f);if(job!==surveyJob||kind!==target)return;start({kind:target,survey});}
  catch(err){if(job===surveyJob)get('foundation-begin-status').textContent=err.message;}
 };
 function reset(){surveyJob++;kind='';saved.clear();for(const f of fields)f.value='';for(const b of opts)b.setAttribute('aria-pressed','false');get('foundation-brief').hidden=true;get('foundation-workshop').open=false;}
 return Object.freeze({refresh,reset,restore});
};
