(()=>{'use strict';
const url=new URL(location.href), fresh=url.pathname.endsWith('/field-projects.html'), cloud=url.searchParams.get('cloud')==='1';if(!cloud)return;
const incoming=new URLSearchParams(url.hash.slice(1)).get('kh'), ticket=/^[0-9a-f]{64}$/.test(incoming||'')?incoming:null;
if(incoming!==null){url.hash='';history.replaceState(history.state,'',url);}
const menuOrigin=fresh&&url.searchParams.get('from')==='menu'&&url.searchParams.getAll('from').length===1&&!['id','contextProject','contextItem','contextVersion','contextExpectedVersion'].some(k=>url.searchParams.has(k));
const origin='https://mihwar-engineers-staging.onrender.com', main=document.querySelector('#rpStandalone');let token=null,who=null,loginBusy=false;const listeners=new Set();
const el=(name,label='',attrs={})=>{const e=document.createElement(name);e.textContent=label;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
const card=el('section','',{class:'kCloudAuth',id:'kCloudAuth','aria-labelledby':'kAuthTitle'}),status=el('p','',{role:'status'}),openAccount=el('a','متابعة إلى تسجيل الدخول في محور',{href:portalEntry().href,class:'kCloudLocal',id:'kCloudContinue'}),back=el('a','رجوع لمحور',{href:fresh&&!menuOrigin?'../engineers/field-projects.html':'../engineers/'});
card.append(el('h1','مطابخ محور',{id:'kAuthTitle'}),el('p','افتح مشاريع حسابك من شاشة دخول محور.'),status,openAccount,back);main.before(card);main.hidden=true;
async function send(path,body,auth=true,grant=token){const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(auth&&grant)headers.Authorization='Bearer '+grant;
 if(fresh&&/^\/api\/kitchen\/(?:projects|context-[a-z]+)(?:[/?]|$)/.test(path))path=path.replace('/api/','/api/new-projects/');
 const r=await fetch(origin+path,{...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(75000)}:{}),method:body===undefined?'GET':'POST',headers,...(body!==undefined?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
 if(!r.ok){let code;try{code=(await r.json()).code;}catch{}throw Object.assign(Error('Kitchen request unavailable'),{status:r.status,code});}return r.json();}
function signin(x){if(!/^[0-9a-f]{64}$/.test(x?.token||'')||!['engineer','owner'].includes(x.who?.role))throw Error();token=x.token;who=x.who;card.hidden=true;main.hidden=false;for(const f of listeners)f(who);}
function announce(){for(const f of listeners)f(who);}
// Same-tab recovery uses a Kitchen-only API cookie and single-use verifier.
// Never persist an API bearer, sign-in password, or project content here.
const suffix=fresh?'.fresh':'',selector='mihwar.kitchen.tab.selector.v1'+suffix, flow='mihwar.kitchen.tab.flow.v1'+suffix;
const unpad=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const nonce=()=>unpad(crypto.getRandomValues(new Uint8Array(32))),valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
function saved(name,value){try{if(value===undefined)return sessionStorage.getItem(name);if(value===null)sessionStorage.removeItem(name);else sessionStorage.setItem(name,value);}catch{}return null;}
function clearTab(){saved(selector,null);saved(flow,null);}
function canonicalSearch(p){const q=new URLSearchParams({cloud:'1',}),id=/^[a-f0-9]{32}$/,exact=(k,re)=>(p.getAll(k).length===1&&re.test(p.get(k)||'')?p.get(k):''),contextKeys=['contextProject','contextItem','contextVersion','contextExpectedVersion'];
 if(contextKeys.some(k=>p.has(k))){const [project,item,version,expected]=contextKeys.map(k=>exact(k,id));if(!p.has('id')&&project&&item&&(!p.has('contextVersion')||version)&&(!p.has('contextExpectedVersion')||expected)&&!(version&&expected)){q.set('contextProject',project);q.set('contextItem',item);if(version)q.set('contextVersion',version);if(expected)q.set('contextExpectedVersion',expected);}}
 else if(exact('id',id))q.set('id',exact('id',id));const release=exact('release',/^[a-f0-9]{7,40}$/);if(release)q.set('release',release);return '?'+q;}

function portalEntry(){const destination=new URL(fresh&&!menuOrigin?'../engineers/field-projects.html':'../engineers/',location.href);if(menuOrigin){destination.searchParams.set('shortcut','fieldKitchen');return destination;}destination.searchParams.set('entry','kitchen');for(const [k,v] of new URLSearchParams(canonicalSearch(url.searchParams))){if(k!=='cloud'&&k!=='release')destination.searchParams.set(k,v);}return destination;}
function showContinue(text){openAccount.href=portalEntry().href;openAccount.hidden=false;status.textContent=text;}
const canResume=()=>!!globalThis.crypto?.subtle&&navigator.cookieEnabled;
async function proof(slot){const here=new URL(location.href);const state=nonce(),verifier=nonce();const challenge=unpad(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));const data={slot,state,verifier,at:Date.now(),route:canonicalSearch(here.searchParams)};saved(flow,JSON.stringify(data));if(!saved(flow))throw Error();return {slot,state,challenge,owner:false};}
async function enroll(x){if(x.kitchenTabResume!==true||!canResume()||!(/^[a-f0-9]{64}$/.test(x.token||'')&&['engineer','owner'].includes(x.who?.role)))return false;
 const slot=nonce();try{saved(selector,slot);if(saved(selector)!==slot)return false;const result=await send('/api/kitchen/tab/enroll',await proof(slot),true,x.token);if(!valid(result.ticket))throw Error();status.textContent='جاري تجهيز الجلسة الآمنة…';location.replace(origin+'/kitchen-tab/bridge#'+new URLSearchParams({ticket:result.ticket,owner:'0'}));return true;}catch{clearTab();return false;}}
async function restoreTab(){const slot=saved(selector);if(!canResume()||!valid(slot)){showContinue('تابع من صفحة دخول محور.');return;}
 status.textContent='جاري فحص الجلسة…';try{const capable=await send('/api/kitchen/tab/info',undefined,false);if(loginBusy||who)return;if(capable.enabled!==true){clearTab();showContinue('تابع من صفحة دخول محور لفتح نفس المشروع.');return;}
  const p=await proof(slot);if(loginBusy||who){saved(flow,null);return;}openAccount.hidden=true;status.textContent='جاري استعادة الجلسة…';location.replace(origin+'/kitchen-tab/resume?'+new URLSearchParams({...p,owner:'0'}));}
 catch{if(!loginBusy&&!who)showContinue('تعذّر التحقق من الجلسة. تابع من صفحة دخول محور.');}}
async function finishTab(hash){const ret=new URL(location.href);const outcome=hash.get('mihwar_tab');let p;try{p=JSON.parse(saved(flow)||'null');}catch{}saved(flow,null);ret.hash='';
 const routeGood=p&&typeof p.route==='string'&&p.route.length<=220&&p.route===canonicalSearch(new URLSearchParams(p.route));
 const validFlow=routeGood&&valid(p.slot)&&p.slot===saved(selector)&&valid(p.state)&&valid(p.verifier)&&Number.isSafeInteger(p.at)&&Date.now()>=p.at&&Date.now()-p.at<120000;
 if(validFlow)ret.search=p.route;history.replaceState(history.state,'',ret);url.search=ret.search;
 if(!validFlow||outcome!=='ready'||hash.get('state')!==p.state||!valid(hash.get('code'))){clearTab();showContinue(outcome==='missing'?'انتهت الجلسة. تابع من صفحة دخول محور.':'تعذّر استعادة الجلسة. تابع من صفحة دخول محور.');return;}
 openAccount.hidden=true;status.textContent='جاري تأكيد الجلسة…';try{signin(await send('/api/kitchen/tab/redeem',{code:hash.get('code'),verifier:p.verifier,slot:p.slot},false));status.textContent='';}
 catch(e){clearTab();showContinue(e.code==='account_disabled'?'الحساب موقوف أو العضوية اتغيرت.':e.code==='tool_access_denied'?'الحساب لا يملك صلاحية فتح المطابخ.':'تعذّر تأكيد الجلسة. تابع من صفحة دخول محور.');}}

async function redeem(){if(loginBusy)return;loginBusy=true;openAccount.hidden=true;status.textContent='جاري فتح المطابخ…';let navigating=false;try{const out=await send(fresh?'/api/new-projects/kitchen/redeem':'/api/kitchen/redeem',{ticket},false);if(out.freshKitchen!==fresh&&!(out.freshKitchen===undefined&&!fresh))throw Error();if(!fresh&&await enroll(out)){navigating=true;return;}signin(out);status.textContent='';}catch(e){showContinue(e.status===503?'الحفظ السحابي غير متاح دلوقتي. لم يُفتح أي مشروع.':'تعذّر فتح المطابخ من الجلسة الحالية. تابع من صفحة دخول محور.');}finally{if(!navigating)loginBusy=false;}}
window.MihwarKitchenCloud=Object.freeze({fresh,who:()=>who,subscribe(f){listeners.add(f);if(who)f(who);},tools:()=>send(fresh?'/api/new-projects/kitchen/tools':'/api/kitchen/tools'),backupKey:b=>fresh?Promise.reject(Object.assign(Error('Offline recovery unavailable'),{code:'offline_recovery_unavailable'})):send('/api/kitchen/backup-key',b),get:(path)=>send('/api/kitchen/projects'+path),context:(q,history)=>send('/api/kitchen/context-'+(history?'revision':'current')+'?'+q),contextSurvey:q=>send('/api/kitchen/context-survey?'+q),contextSave:(q,body)=>send('/api/kitchen/context-save?'+q,body),save:body=>send('/api/kitchen/projects',body),...(fresh?{erase:(id,body)=>send('/api/kitchen/projects/'+encodeURIComponent(id)+'/delete',body)}:{}),share:(id,body)=>send('/api/kitchen/projects/'+encodeURIComponent(id)+'/share',body),async signout(){await send('/api/logout',{});clearTab();token=null;who=null;announce();main.hidden=true;card.hidden=false;showContinue('تم تسجيل الخروج من جلسة المطابخ.');}});
if(ticket){void redeem();}else if(fresh){showContinue('تابع من صفحة دخول محور لفتح نفس المشروع الجديد.');}else{const h=new URLSearchParams(location.hash.slice(1));if(h.has('mihwar_tab'))void finishTab(h);else void restoreTab();}
})();
