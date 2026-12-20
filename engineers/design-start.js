'use strict';
window.MihwarDesignStart=({get,start,open,canResume,resume,onSelect})=>{
 const ids=['foundation-w','foundation-h','foundation-d'],fields=ids.map(get),opts=[...get('foundation-types').querySelectorAll('[data-foundation-start]')],ns='http://www.w3.org/2000/svg',outline=get('foundation-outline'),help=get('foundation-outline-hint');
 const profiles={wardrobe:{name:'خزانة / دريسنج',room:false},tv:{name:'وحدة تلفزيون',room:false},bedroom:{name:'غرفة نوم',room:true},niche:{name:'نيش / بوفيه',room:true}};
 const roomLimits=[[1000,12000],[1000,12000],[1800,4000]],pieceLimits=[[300,8000],[500,3200],[200,900]],saved=new Map();let kind='',surveyJob=0;
 const svg=(tag,a,t)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))el.setAttribute(k,v);if(t)el.textContent=t;outline.append(el);return el;};
 const spec=()=>profiles[kind];const limits=()=>spec().room?roomLimits:pieceLimits;
 function values(){return fields.map(e=>e.valueAsNumber);}
 function valid(){return values().map((n,i)=>Number.isInteger(n)&&n>=limits()[i][0]&&n<=limits()[i][1]);}
 function sketch(){outline.replaceChildren();const okay=valid().every(Boolean),room=spec().room,[w,h,d]=values(),cols=+get('foundation-cols').value;outline.toggleAttribute('hidden',!okay);help.hidden=okay;if(!okay)return;
  const scale=Math.min(248/w,139/h),a=w*scale,b=h*scale,x=(330-a)/2,y=(185-b)/2;
  svg('rect',{x,y,width:a,height:b,rx:2,fill:room?'#e4eedd':'#e9d6b2',stroke:'#32674e','stroke-width':2});
  if(!room)for(let i=1;i<cols;i++){const at=x+(a*i)/cols;svg('line',{x1:at,x2:at,y1:y,y2:y+b,stroke:'#7f6846','stroke-width':1.3});}
  const t={fill:'#294637','font-size':14,'font-family':'system-ui','font-weight':600,direction:'ltr','text-anchor':'middle'};
  svg('text',{x:165,y:y+b+20,...t},`${w} mm`);svg('text',{x:x-9,y:y+b/2,...t,transform:`rotate(-90 ${x-9} ${y+b/2})`},`${h} mm`);
  svg('text',{x:165,y:201,...t,'font-size':12},`${room?'H':'D'} = ${d} mm`);
 }
 function refresh(){if(!kind)return;get('foundation-resume').hidden=!canResume(kind);}
 function select(value,focus=true){if(!Object.hasOwn(profiles,value))return;surveyJob++;if(kind)saved.set(kind,{dims:fields.map(e=>e.value),cols:get('foundation-cols').value});kind=value;const p=spec(),old=saved.get(kind);for(const b of opts)b.setAttribute('aria-pressed',String(b.dataset.foundationStart===kind));
  get('foundation-brief').hidden=false;get('foundation-measure-title').textContent=(p.room?'مقاسات الغرفة · ':'مقاسات القطعة · ')+p.name;get('foundation-measure-note').textContent=p.room?'للغرفة المستطيلة. هتختار نوع الأثاث ومكانه على البلان في الخطوة اللي بعدها.':'ادخل العرض والارتفاع وعمق الهيكل من غير الضلف. المصمم بيضيف سُمك الضلف للعمق الكلي. تفاصيل الألواح والأبواب قابلة للتعديل.';
  get('foundation-h-label').textContent=p.room?'الطول مم':'الارتفاع مم';get('foundation-d-label').textContent=p.room?'ارتفاع الحيطة مم':'عمق الهيكل مم (من غير الضلف)';get('foundation-cols-box').hidden=p.room;get('foundation-nonrect').hidden=get('foundation-open-survey').hidden=!p.room;
  fields.forEach((f,i)=>{const [min,max]=limits()[i];f.min=min;f.max=max;f.value=old?.dims[i]||'';});get('foundation-cols').value=old?.cols||'1';get('foundation-range').textContent=p.room?'العرض والطول 1000–12000 مم، والارتفاع 1800–4000 مم.':'العرض 300–8000 مم، والارتفاع 500–3200 مم، وعمق الهيكل 200–900 مم. صلاحية القطع للوح بتتراجع في المصمم.';
  get('foundation-create').textContent=p.room?'افتح بلان التوزيع':'افتح أول تصميم 3D';get('foundation-begin-status').textContent='';sketch();refresh();if(focus)fields[0].focus({preventScroll:true});}
 function run(){if(!kind)return;const flags=valid(),p=spec(),dims=values(),cols=+get('foundation-cols').value,status=get('foundation-begin-status');
  if(!flags.every(Boolean)){status.textContent='راجع الأبعاد واكتب مقاسات كاملة بالمليمتر في النطاق المكتوب.';fields[flags.indexOf(false)].focus();return;}
  // The editor defaults to an 18 mm carcass; its true board fit and cabinet geometry are still validated there.
  if(!p.room&&(dims[0]-18*(cols+1))/cols<150){status.textContent='العرض ده ضيق على عدد الأعمدة. قلّل الأعمدة أو راجع العرض.';get('foundation-cols').focus();return;}
  status.textContent='';start({kind,dims,cols});}
 for(const b of opts)b.onclick=()=>{select(b.dataset.foundationStart);onSelect?.(b.dataset.foundationStart);};
 function restore(value){if(value){select(value,false);return;}if(kind)saved.set(kind,{dims:fields.map(e=>e.value),cols:get('foundation-cols').value});kind='';surveyJob++;for(const b of opts)b.setAttribute('aria-pressed','false');get('foundation-brief').hidden=true;}
 for(const f of fields){f.addEventListener('input',()=>{get('foundation-begin-status').textContent='';sketch();});f.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run();}});}
 get('foundation-cols').onchange=sketch;get('foundation-create').onclick=run;get('foundation-nonrect').onclick=()=>open(kind);get('foundation-resume').onclick=()=>resume(kind);
 const localSurvey=get('foundation-survey-file');get('foundation-open-survey').onclick=()=>localSurvey.click();
 localSurvey.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!kind||!spec().room)return;const job=++surveyJob,target=kind;
  try{const survey=await window.MihwarSite.file(f);if(job!==surveyJob||kind!==target)return;start({kind:target,survey});}
  catch(err){if(job===surveyJob)get('foundation-begin-status').textContent=err.message;}
 };
 function reset(){surveyJob++;kind='';saved.clear();for(const f of fields)f.value='';for(const b of opts)b.setAttribute('aria-pressed','false');get('foundation-brief').hidden=true;get('foundation-workshop').open=false;}
 return Object.freeze({refresh,reset,restore});
};
