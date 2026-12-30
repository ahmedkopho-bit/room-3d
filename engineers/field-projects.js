'use strict';
(()=>{
 const api='https://mihwar-engineers-staging.onrender.com', $=id=>document.getElementById(id), note=s=>$('notice').textContent=s;
 const exact=/^[a-f0-9]{32}$/,tokenPattern=/^[a-f0-9]{64}$/,surveyURL=new URL('../survey/index.html',location.href),params=new URL(location.href).searchParams;
 const embedded=params.size===1&&params.get('embedded')==='survey';
 const base='/api/new-projects', contextBase=base+'/context';
 // The deployed API has no /api/new-projects namespace: survey data lives under
 // /api/survey/* and the editor document under /api/engineering/shortcut/document.
 const surveyBase='/api/survey', documentPath='/api/engineering/shortcut/document?entry=survey', kitchenHandoff='/api/kitchen/handoff';let token=null,tools={},frame=null,leave=null,bound=false,launch=null,embeddedBridge=null;
 const unavailable=()=>Object.assign(Error('Unavailable'),{status:404});
 async function call(path,options={}){
  const {method='GET',headers={},body}=options, auth=token;
  if(![base+'/access',documentPath,kitchenHandoff,'/api/login','/api/logout'].includes(path)&&!path.startsWith(surveyBase+'/projects')&&!path.startsWith(contextBase))throw unavailable();
  const optionsForRequest={method,headers,...(body===undefined?{}:{body})};
  const r=embedded?await embeddedBridge.request(path,optionsForRequest):await fetch(api+path,{method,headers:{...headers,...(auth?{Authorization:'Bearer '+auth}:{})},...(body===undefined?{}:{body}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if(auth!==token)throw unavailable();if(!r.ok){const body=await r.json().catch(()=>null);throw Object.assign(Error('Request unavailable'),{status:r.status,code:body?.code});}return r;
 }
 const json=async(p,options)=>(await call(p,options)).json(), post=(p,body)=>json(p,{method:'POST',...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 function clean(){frame?.remove();frame=leave=launch=null;bound=false;$('survey-slot').hidden=true;}
 async function mayLeave(){return !leave||await leave();}
 function showSurvey(context=null){
  if(!tools.survey||!token)return false;clean();ctx.leave();$('project-context-panel').hidden=true;launch=context;
  frame=document.createElement('iframe');frame.title='رفع المقاسات الجديدة';frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads');frame.src=surveyURL.href;
  frame.addEventListener('load',bind);$('survey-slot').replaceChildren(frame);$('survey-slot').hidden=false;return true;
 }
 async function survey(path='',body){const response=await (body===undefined?json(surveyBase+'/projects'+path):post(surveyBase+'/projects'+path,body));if(path.endsWith('/delete')?response?.deleted!==true:response?.surveyInterop!==undefined&&response?.surveyInterop!==2)throw unavailable();return response;}
 function bind(){
  const f=frame,t=token;if(!f||!t||bound||f.contentWindow.location.href!==surveyURL.href||!f.contentDocument?.getElementById('work'))return;
  const live=()=>f===frame&&t===token&&f.contentWindow.location.href===surveyURL.href;
  const invoke=(p,data)=>{if(!live())throw unavailable();return survey(p,data);};
  const chosen=launch;const context=chosen&&Object.freeze({...chosen,id:chosen.nativeId,
   current:async()=>{if(!live())throw unavailable();const p=await json(contextBase+'/'+chosen.project+'/asset?'+new URLSearchParams({section:'survey',item:chosen.item,expectedVersion:chosen.expectedVersion}));if(!live()||p.project!==chosen.project||p.item!==chosen.item||p.section!=='survey')throw unavailable();return p.record;},
   revision:async()=>{if(!live())throw unavailable();return json(contextBase+'/'+chosen.project+'/revision?'+new URLSearchParams({section:'survey',item:chosen.item,version:chosen.version}));},retryCurrent:()=>void ctx.signedIn()});
  bound=true;f.contentWindow.dispatchEvent(new f.contentWindow.CustomEvent('mihwar-survey-bind',{detail:Object.freeze({context,registerLeave:fn=>{if(live())leave=fn;},list:after=>invoke(exact.test(after)?'?after='+after:''),get:id=>exact.test(id)?invoke('/'+id):Promise.reject(unavailable()),save:body=>invoke('',body),erase:(id,body)=>exact.test(id)?invoke('/'+id+'/delete',body):Promise.reject(unavailable()),ar:()=>note('الكاميرا مش متاحة في تجربة الحفظ. استخدم الإدخال اليدوي.'),furniture:()=>note('توزيع الأثاث مش متاح من مساحة الحفظ التجريبية.')})}));
 }
 addEventListener('message',e=>{
  const data=e.data,f=frame,t=token;if(e.origin!==location.origin||!f||!t||e.source!==f.contentWindow||f.contentWindow.location.href!==surveyURL.href||data?.type!=='mihwar-official-shortcut-ready'||data.key!=='survey'||!/^[a-f0-9]{24}$/.test(data.token))return;
  void (async()=>{try{const r=await call(documentPath);if(!r.headers.get('content-type')?.startsWith('text/html'))throw unavailable();const document=await r.text();if(f===frame&&t===token&&f.contentWindow.location.href===surveyURL.href)f.contentWindow.postMessage({type:'mihwar-official-shortcut-result',key:'survey',token:data.token,allowed:true,document},location.origin);}catch{if(f===frame&&t===token)note('مش قادرين نفتح محرر المقاسات دلوقتي. حاول تاني.');}})();
 });
 async function kitchen(q={}){
  if(!tools.kitchen||!await mayLeave())return false;const t=token;if(!t)return false;const {ticket}=await post(kitchenHandoff);if(t!==token||!tokenPattern.test(ticket))return false;
  const u=new URL('../kitchen/field-projects.html',location.href);u.searchParams.set('cloud','1');for(const [key,value] of Object.entries(q))if(exact.test(value||''))u.searchParams.set(key,value);
  u.hash='kh='+ticket;location.assign(u.href);return true;
 }
 const ctx=window.MihwarProjectContext.mount({tile:$('context'),panel:$('project-context-panel'),request:(p,o)=>call(p.replace(/^\/api\/project-context(?=[/?]|$)/,contextBase),o),openView:clean,launch:async spec=>{if(spec.section==='survey'&&await mayLeave()&&spec.stillCurrent())return showSurvey(spec);if(spec.section==='kitchen'&&spec.stillCurrent())return kitchen({contextProject:spec.project,contextItem:spec.item,...(spec.version?{contextVersion:spec.version}:{contextExpectedVersion:spec.expectedVersion})});return false;}});
 const failed=()=>note('تعذّر فتح القسم. ما اتفتحتش أي مساحة حفظ تانية.');
 $('survey').onclick=()=>void (async()=>{if(await mayLeave()){note('');showSurvey();}})();
 $('kitchen').onclick=()=>void kitchen().catch(failed);
 $('logout').onclick=()=>void (async()=>{if(!await mayLeave())return;await post('/api/logout').catch(()=>{});token=null;tools={};clean();ctx.reset();$('team').hidden=true;$('sign-in').hidden=false;note('تم تسجيل الخروج.');})();
 $('login').onsubmit=async e=>{e.preventDefault();if($('submit').disabled)return;$('submit').disabled=true;note('جاري تسجيل الدخول…');const password=$('password').value;$('password').value='';
  try{const data=await post('/api/login',{email:$('email').value,password});if(!tokenPattern.test(data?.token||''))throw unavailable();token=data.token;tools=await json(base+'/access');if(tools.survey!==true&&tools.kitchen!==true)throw unavailable();$('team').hidden=false;$('sign-in').hidden=true;$('survey').hidden=tools.survey!==true;$('kitchen').hidden=tools.kitchen!==true;note('');if(tools.survey&&tools.kitchen)void ctx.signedIn();if(params.get('entry')==='kitchen'&&tools.kitchen){const q={};for(const key of ['id','contextProject','contextItem','contextVersion','contextExpectedVersion'])if(params.getAll(key).length===1&&exact.test(params.get(key)))q[key]=params.get(key);if(q.id&&q.contextProject||q.contextVersion&&q.contextExpectedVersion)throw unavailable();await kitchen(q);}else if(params.getAll('entry').length===1&&params.get('entry')==='survey'&&tools.survey===true)showSurvey();}
  catch(e){if(!$('team').hidden){failed();return;}if(token)await post('/api/logout').catch(()=>{});token=null;tools={};note(e.status===401?'بيانات الدخول غير صحيحة.':'المساحة الجديدة غير متاحة لهذا الحساب الآن. المشروعات الحالية لم تتغيّر.');}finally{$('submit').disabled=false;}};
 if(embedded){
  $('sign-in').hidden=true;$('team').hidden=true;document.querySelector('main > header').hidden=true;$('team').querySelector('nav').hidden=true;
  if(window.parent===window)return;
  const menu=new URL('index.html',location.href);
  try{const p=new URL(window.parent.location.href);if(p.origin!==menu.origin||![menu.pathname,menu.pathname.replace(/index\.html$/,'')].includes(p.pathname))return;}catch{return;}
  window.MihwarEmbeddedFieldSurvey=bridge=>{if(embeddedBridge||typeof bridge?.request!=='function'||typeof bridge?.registerLeave!=='function')return;embeddedBridge=bridge;token='embedded';tools={survey:true};$('team').hidden=false;bridge.registerLeave(mayLeave);showSurvey();};
  return;
 }
 $('submit').disabled=false;
})();
