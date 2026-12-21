(()=>{'use strict';
const url=new URL(location.href), cloud=url.searchParams.get('cloud')==='1';if(!cloud)return;
const incoming=new URLSearchParams(url.hash.slice(1)).get('kh'), ticket=/^[0-9a-f]{64}$/.test(incoming||'')?incoming:null;
if(incoming!==null){url.hash='';history.replaceState(history.state,'',url);}
const origin='https://mihwar-engineers-staging.onrender.com', main=document.querySelector('#rpStandalone');let token=null,who=null,loginBusy=false;const listeners=new Set();
const el=(name,label='',attrs={})=>{const e=document.createElement(name);e.textContent=label;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
const card=el('section','',{class:'kCloudAuth',id:'kCloudAuth','aria-labelledby':'kAuthTitle'}),form=el('form','',{method:'post'}),email=el('input','',{type:'email',required:'',maxlength:'254',autocomplete:'username',id:'kCloudEmail'}),password=el('input','',{type:'password',required:'',maxlength:'256',autocomplete:'current-password',id:'kCloudPassword'}),submit=el('button','دخول',{type:'submit',id:'kCloudSignIn'}),status=el('p','',{role:'status'}),back=el('a','ارجع لمساحة المهندسين',{href:'../engineers/'});
const labels=[[email,'إيميل محور'],[password,'كلمة المرور']];for(const [i,t] of labels){const l=el('label',t,{for:i.id});l.append(i);form.append(l);}form.append(submit);card.append(el('h1','مطابخ محور',{id:'kAuthTitle'}),el('p','سجّل دخول بحساب محور للوصول لمشاريعك الخاصة.'),form,status,back,el('a','افتح المشاريع المحفوظة على الجهاز فقط',{href:'index.html?notice=cloud-unavailable',class:'kCloudLocal'}));main.before(card);main.hidden=true;
async function send(path,body,auth=true){const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(auth&&token)headers.Authorization='Bearer '+token;
 const r=await fetch(origin+path,{method:body===undefined?'GET':'POST',headers,...(body!==undefined?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
 if(!r.ok)throw Object.assign(Error('Kitchen request unavailable'),{status:r.status});return r.json();}
function signin(x){if(!/^[0-9a-f]{64}$/.test(x?.token||'')||!['engineer','owner'].includes(x.who?.role))throw Error();token=x.token;who=x.who;card.hidden=true;main.hidden=false;for(const f of listeners)f(who);}
function announce(){for(const f of listeners)f(who);}
async function login(path,data){if(loginBusy)return;loginBusy=true;submit.disabled=true;status.textContent='جاري فتح حساب المطابخ…';try{signin(await send(path,data,false));status.textContent='';}catch(e){status.textContent=e.status===503?'الحفظ السحابي غير متاح دلوقتي. لم يُفتح أي مشروع.':path.endsWith('redeem')?'سجّل دخولك عشان تفتح قسم المطابخ.':'تعذّر الدخول. راجع بيانات حساب محور.';}finally{form.hidden=false;submit.disabled=false;loginBusy=false;}}
form.onsubmit=e=>{e.preventDefault();const data={email:email.value,password:password.value};password.value='';void login('/api/kitchen/login',data);};
window.MihwarKitchenCloud=Object.freeze({who:()=>who,subscribe(f){listeners.add(f);if(who)f(who);},tools:()=>send('/api/kitchen/tools'),get:(path)=>send('/api/kitchen/projects'+path),save:body=>send('/api/kitchen/projects',body),share:(id,body)=>send('/api/kitchen/projects/'+encodeURIComponent(id)+'/share',body),async signout(){await send('/api/logout',{});token=null;who=null;announce();main.hidden=true;card.hidden=false;}});
if(ticket){form.hidden=true;void login('/api/kitchen/redeem',{ticket});}
})();
