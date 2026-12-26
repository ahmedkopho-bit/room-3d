(function(){if(/WhatsApp|FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent)){var h=document.getElementById('waHint');h.style.display='block';document.getElementById('waCopy').onclick=function(){var u=location.href;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).catch(function(){prompt('انسخ الرابط',u)});this.textContent='تم النسخ'}}})();

window.startMihwarLegacyClient=async ({modelUrl, cfg, prefsKey})=>{
const lk=null; let open=false,ghost=true,rot=true; let api;
api=StepViewer.mount(document.getElementById('v'),modelUrl,{onload:a=>{document.getElementById('load').style.display='none';a.setDoors(cfg);a.ghost(ghost);pickInit(a);penInit(a);restoreAll(a);document.getElementById('doors').style.display=cfg.some(d=>d.type!=='drawer')?'':'none';},onerror:()=>{document.getElementById('load').textContent='تعذر تحميل النموذج'}});
const $=i=>document.getElementById(i);
window.__capi=api;const PRO=(()=>{try{const q=new URLSearchParams(location.search).get('pro');if(q==='1')localStorage.setItem('sv_pro','1');if(q==='0')localStorage.removeItem('sv_pro');return localStorage.getItem('sv_pro')==='1';}catch(e){return false;}})();
const SKEY=prefsKey;
const SVC=(lk&&typeof lk.svc==='string')?lk.svc.replace(/\/+$/,''):null;
const SLUG=(()=>{const p=location.pathname.split('/').filter(Boolean);const last=p[p.length-1]||'';return /index\.html?$/i.test(last)?(p[p.length-2]||''):last;})();
if(SVC)$('cnote').style.display='';
{StepViewer.lightsPanel(api,document.body,true,{noRealism:true});const lp=document.getElementById('lpanel');lp.style.cssText+=';left:66px;top:70px;display:none;max-width:min(290px,calc(100vw - 76px));';$('clights').style.display='';if(PRO)$('qchip').style.display='inline-flex';}
const PANELS={pick:()=>$('pick'),pen:()=>$('pen'),parts:()=>document.getElementById('plst'),lights:()=>document.getElementById('lpanel'),note:()=>$('notep')};
function showPanel(n){Object.keys(PANELS).forEach(k=>{const e=PANELS[k]();if(!e)return;const on=k===n&&e.style.display==='none';e.style.display=on?'':'none';if(on&&k==='lights')e.open=true;if(on&&k==='pen'){const b=document.getElementById('penb');if(b)b.hidden=false;}});$('chips').classList.remove('open');$('menub').classList.remove('on');}
$('menub').onclick=()=>{const o=$('chips').classList.toggle('open');$('menub').classList.toggle('on',o);if(o)Object.keys(PANELS).forEach(k=>{const e=PANELS[k]();if(e)e.style.display='none';});};
$('cpick').onclick=()=>showPanel('pick');$('cpen').onclick=()=>showPanel('pen');$('clights').onclick=()=>showPanel('lights');
$('cfit').onclick=()=>{ if(api)api.refit(); $('chips').classList.remove('open'); $('menub').classList.remove('on'); };
$('cnote').onclick=()=>{showPanel('note');notesRefresh();};
$('csave').onclick=()=>{ if(!window.__restored||!window.__meshes){return;} const o={kind:'client-choices',v:1,title:document.title,n:window.__meshes.length,saved:new Date().toISOString(),state:collectState()}; const u=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'})); const x=document.createElement('a'); x.href=u; x.download='my-choices.stchoice'; document.body.appendChild(x); x.click(); setTimeout(()=>{URL.revokeObjectURL(u);x.remove();},3000); const b=$('csave'); const tx=b.textContent; b.textContent='✓ تم حفظ الملف'; setTimeout(()=>{b.textContent=tx;},2500); };
$('copen').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f)return; try{ const o=JSON.parse(await f.text()); if(o.kind!=='client-choices'||!o.state)throw 0; if(o.n!==window.__meshes.length||o.title!==document.title){alert('هذا الملف يخص مشروعاً آخر.');return;} window.__nosave=true; localStorage.setItem(SKEY,JSON.stringify(o.state)); location.reload(); }catch(err){ alert('ملف الاختيارات غير صالح.'); } };
$('creset').onclick=()=>{window.__nosave=true;try{localStorage.removeItem(SKEY);}catch(e){}location.reload();};
$('qsel').value=api.quality?api.quality():'mid';$('qsel').onchange=()=>api.setQuality($('qsel').value);api.onQuality=q=>{$('qsel').value=q;};$('bri').oninput=()=>api.setBrightness($('bri').value/100);$('tod').onclick=()=>{const n=api.time()==='day'?'night':'day';api.setTime(n);$('tod').textContent=n==='night'?'☀ نهار':'🌙 ليل';$('tod').classList.toggle('on',n==='night');};
const P_PAINT=[['أبيض',0xf6f3ec],['أوف وايت',0xe9e3d6],['بيج',0xd9c7a8],['رملي',0xc3a77c],['رمادي فاتح',0xc9cacb],['رمادي',0x8a8d91],['فحمي',0x3a3d40],['أسود',0x222222],['كحلي',0x24324f],['أزرق',0x5b7fa6],['مريمية',0x9db09a],['أخضر',0x3f5f4a],['تركواز',0x3d7a7a],['طوبي',0xb5654a],['عنابي',0x6b2b34],['أوك',0xd8b88c],['أوك فاتح',0xe6d2ae],['أشن',0xcdb89a],['جوز',0x5c3a28],['جوز غامق',0x3b2518],['ماهوجني',0x7a3b2a]];
const P_HANDLE=[['ذهبي',0xcf9f3f,1],['براس',0xb5893a,1],['روز جولد',0xb76e79,1],['كروم',0xd0d3d6,1],['برونزي',0x7a5a35,1],['أسود مط',0x222222,0],['أبيض',0xf6f3ec,0],['رمادي',0x8a8d91,0]];
const P_FLOOR=[['أوك',0xffffff,1],['جوز',0x8f6a52,1],['غامق',0x5a4030,1],['رمادي خشبي',0xa0a0a0,1],['أبيض',0xf2f0ea,0],['بيج',0xd8cdb8,0],['رمادي فاتح',0xbfc1c3,0],['رمادي',0x8a8d91,0],['فحمي',0x3a3d40,0],['أسود',0x222222,0]];
const GR=[['door','الأبواب',P_PAINT],['body','الهيكل',P_PAINT],['handle','المقابض',P_HANDLE],['floor','الأرضية',P_FLOOR],['plinth','النعلة',P_PAINT],['side','الأجناب',P_PAINT],['top','القرصة',P_PAINT],['base','القاعدة',P_PAINT],['back','الضهر',P_PAINT],['shelf','الأرفف',P_PAINT],['divider','الفواصل',P_PAINT],['qatu','القاطوع',P_PAINT],['tarid','الطارد',P_PAINT],['cornice','الكورنيشة',P_PAINT],['mattress','المرتبة',null],['bed','السرير (إطار وظهر)',P_PAINT],['pillow','الوسائد',null]];
const hx=c=>'#'+c.toString(16).padStart(6,'0');
const GS={};

function penInit(api){
  const ML=StepViewer.ML; const THREE_C=api.root().children[0]&&0; const cols=StepViewer.ML.FABRIC_COLORS; let cur=0xc59a2e, curV=null, on=false; const hist=[]; const orig=new Map();
  const d=document.createElement('div'); d.id='pen'; d.style.cssText='display:none;position:absolute;left:66px;top:10px;z-index:70;width:min(250px,calc(100% - 76px));max-height:calc(100% - 20px);overflow:auto;background:rgba(255,253,249,.97);border:1px solid #d8cbbb;border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.18);font:14px sans-serif;direction:rtl;color:#3a2f25;touch-action:none';
  d.innerHTML='<div id="penh" style="cursor:grab;padding:8px 10px;font-weight:700;display:flex;justify-content:space-between;align-items:center;touch-action:none"><span>🖊️ قلم التلوين <span class="pst" style="font-weight:400;font-size:12px"></span></span><button type="button" id="penmin" style="border:0;background:none;font-size:16px">▾</button></div><div id="penb" style="padding:0 10px 10px"><div id="pensw" style="display:flex;flex-wrap:wrap;gap:5px"></div><details id="penv" style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">🪵 قشرة خشب (فينير)</summary><div id="penvsw" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"></div></details><details id="peng" style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">🪟 زجاج ومرايا</summary><div id="pengsw" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"></div></details><details id="penf" style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">🧵 قماش</summary><div id="penfsw" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"></div></details><label style="display:flex;gap:8px;align-items:center;margin-top:8px">لون مخصص <input type="color" id="pencu" value="#c59a2e" style="width:40px;height:26px;border:0;padding:0;background:none"></label><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" id="penon" style="padding:5px 10px;border-radius:8px;border:1px solid #d8cbbb;background:#7a3b00;color:#fff">القلم شغال</button><button type="button" id="penundo" style="padding:5px 10px;border-radius:8px;border:1px solid #d8cbbb;background:#fff">↩ تراجع</button><button type="button" id="penreset" style="padding:5px 10px;border-radius:8px;border:1px solid #d8cbbb;background:#fff">إعادة الألوان</button></div><div style="font-size:12px;margin-top:6px;opacity:.75">اضغط على أي قطعة في الصورة لتلوينها. التغيير للمشاهدة على جهازك فقط.</div></div>';
  document.querySelector('.stage').appendChild(d);
  const q=s=>d.querySelector(s), hx=c=>'#'+c.toString(16).padStart(6,'0');
  const st=()=>{q('.pst').textContent=on?'(شغال)':'(موقف)';q('#penon').textContent=on?'القلم شغال':'القلم موقف';q('#penon').style.background=on?'#7a3b00':'#999';api.setPen(on?paint:null);};
  const paint=m=>{ window.__lastTouch={name:(m.name||'').slice(0,100)}; if(!orig.has(m))orig.set(m,m.material); const prev=m.material; const nm=prev.clone(); if(curV){ML.ensureUV(m);ML.applyPreset(nm,curV);}else{nm.color.setHex(cur); nm.map=null; if(nm.userData)nm.userData.preset=null;} if('emissive' in nm&&nm.name&&/^led/.test(nm.name)){nm.emissive.setHex(cur);} nm.needsUpdate=true; m.material=nm; hist.push([m,prev]); };
  const clearSw=()=>['#pensw','#penvsw','#pengsw','#penfsw'].forEach(s=>{const el=q(s);if(el)el.querySelectorAll('button').forEach(x=>x.style.boxShadow='0 0 0 1px #bbb');});
  cols.forEach(([n,c])=>{const b=document.createElement('button');b.type='button';b.title=n;b.setAttribute('data-pc',n);b.style.cssText='width:26px;height:26px;border-radius:50%;padding:0;border:2px solid #fff;box-shadow:0 0 0 1px #bbb;background:'+hx(c);b.onclick=()=>{cur=c;curV=null;q('#pencu').value=hx(c);on=true;st();clearSw();b.style.boxShadow='0 0 0 3px #7a3b00';};q('#pensw').appendChild(b);});
  q('#pencu').oninput=e=>{curV=null;cur=parseInt(e.target.value.slice(1),16);on=true;st();clearSw();};
  const mkPreset=(cont,filter,bg)=>{ ML.MATS.filter(filter).forEach(p=>{ const b=document.createElement('button'); b.type='button'; b.title=p.name; b.setAttribute('data-pv',p.id); b.style.cssText='width:34px;height:34px;border-radius:8px;padding:0;border:2px solid #fff;box-shadow:0 0 0 1px #bbb;background:'+bg(p);
    b.onclick=()=>{curV=p.id;on=true;st();clearSw();b.style.boxShadow='0 0 0 3px #7a3b00';}; cont.appendChild(b); }); };
  let gbuilt=false; q('#peng').addEventListener('toggle',()=>{ if(!q('#peng').open||gbuilt)return; gbuilt=true; mkPreset(q('#pengsw'),p=>p.cat==='glass',p=>{try{return '#'+p.fx().color.toString(16).padStart(6,'0');}catch(e){return '#dfe7ea';}}); });
  let fbuilt=false; q('#penf').addEventListener('toggle',()=>{ if(!q('#penf').open||fbuilt)return; fbuilt=true; mkPreset(q('#penfsw'),p=>p.cat==='fabric',p=>'#'+(p.tc||0xcdbfa8).toString(16).padStart(6,'0')); });
  let vbuilt=false; q('#penv').addEventListener('toggle',()=>{ if(!q('#penv').open||vbuilt)return; vbuilt=true; ML.MATS.filter(p=>p.cat==='wood').forEach(p=>{ const b=document.createElement('button'); b.type='button'; b.title=p.name; b.setAttribute('data-pv',p.id); b.style.cssText='width:34px;height:34px;border-radius:8px;padding:0;border:2px solid #fff;box-shadow:0 0 0 1px #bbb;background:#c9a06a center/cover'; try{ const f=p.fx(); const im=f.map&&f.map.image; if(im&&im.toDataURL)b.style.backgroundImage='url('+im.toDataURL('image/jpeg',0.6)+')'; }catch(e){}
    b.onclick=()=>{curV=p.id;on=true;st();clearSw();b.style.boxShadow='0 0 0 3px #7a3b00';}; q('#penvsw').appendChild(b); }); });
  q('#penon').onclick=()=>{on=!on;st();};
  q('#penundo').onclick=()=>{const h=hist.pop(); if(h)h[0].material=h[1];};
  q('#penreset').onclick=()=>{orig.forEach((mat,m)=>{m.material=mat;}); orig.clear(); hist.length=0;};
  q('#penmin').onclick=()=>{const b=q('#penb');b.hidden=!b.hidden;q('#penmin').textContent=b.hidden?'▸':'▾';};
  // drag
  let dr=null; q('#penh').addEventListener('pointerdown',e=>{if(e.target.id==='penmin')return;const r=d.getBoundingClientRect();dr=[e.clientX-r.left,e.clientY-r.top];q('#penh').setPointerCapture(e.pointerId);});
  q('#penh').addEventListener('pointermove',e=>{if(!dr)return;d.style.left=Math.max(0,Math.min(innerWidth-60,e.clientX-dr[0]))+'px';d.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-dr[1]))+'px';d.style.right='auto';});
  q('#penh').addEventListener('pointerup',()=>{dr=null;});
  st(); window.__pen={paint,hist,orig,paintHex:(m,c,v)=>{const o=cur,ov=curV;cur=c;curV=v||null;paint(m);cur=o;curV=ov;}};
}
function pickInit(a){const ML=StepViewer.ML;const by={},meshes={};a.root().traverse(m=>{if(m.isMesh&&m.userData&&m.userData.grp){const g=m.userData.grp;(meshes[g]=meshes[g]||[]).push(m);}});
 Object.keys(meshes).forEach(g=>{const buck=new Map();meshes[g].forEach(m=>{const mt=m.material;const k=mt.color.getHex()+'|'+(mt.map?1:0)+'|'+((mt.userData&&mt.userData.preset)||'');const b=buck.get(k)||{n:0,mat:mt,ms:[]};b.n++;b.ms.push(m);buck.set(k,b);});
  let best=null;buck.forEach(b=>{if(!best||b.n>best.n)best=b;});
  const mt=best.mat.clone();mt.userData=mt.userData||{};mt.userData.map=best.mat.map;by[g]=mt;best.ms.forEach(m=>{m.material=mt;});});
 const rows=$('rows');GR.forEach(([g,n,pal0])=>{const mt=by[g];if(!mt)return;const r=document.createElement('div');r.className='row';const lab=document.createElement('span');lab.textContent=n;r.appendChild(lab);
  const col=document.createElement('div');col.className='col';r.appendChild(col);
  const pal=pal0||ML.FABRIC_COLORS.map(x=>[x[0],x[1],0]);
  let sel=null;
  if(g!=='handle'){sel=document.createElement('select');sel.className='msel';let o='<option value="">ألوان سادة</option>';Object.keys(ML.CATS).forEach(k=>{if((k==='floor')!==(g==='floor'))return;o+='<optgroup label="'+ML.CATS[k]+'">'+ML.MATS.filter(m=>m.cat===k).map(m=>'<option value="'+m.id+'">'+m.name+'</option>').join('')+'</optgroup>';});sel.innerHTML=o;col.appendChild(sel);}
  const wrap=document.createElement('div');wrap.className='sws';col.appendChild(wrap);
  const clear=()=>wrap.querySelectorAll('.sw').forEach(x=>x.classList.remove('on'));
  const apply=(c,flag,btn)=>{window.__lastTouch={name:n};const pr=mt.userData.preset?ML.matById(mt.userData.preset):null;
    if(pr&&pr.tint){mt.color.setHex(c);mt.needsUpdate=true;clear();btn&&btn.classList.add('on');GS[g]={p:mt.userData.preset,c:c,f:flag};return;}
    if(pr){ML.resetMat(mt);mt.userData.preset=null;if(sel)sel.value='';}
    mt.color.setHex(c);mt.map=null;if(g==='floor'){mt.map=flag?mt.userData.map:null;} if(g==='handle'){mt.metalness=flag?1:0.1;mt.roughness=flag?0.22:0.5;} mt.needsUpdate=true;clear();btn&&btn.classList.add('on');GS[g]={p:'',c:c,f:flag};};
  (window.__ap=window.__ap||{})[g]=apply;(window.__sels=window.__sels||{})[g]=sel;
  const build=(P)=>{wrap.innerHTML='';P.forEach(([sn,c,fl])=>{const b=document.createElement('button');b.className='sw';b.title=sn;b.style.background=hx(c);b.onclick=()=>apply(c,fl,b);wrap.appendChild(b);});
   const cu=document.createElement('input');cu.type='color';cu.className='cust';cu.title='لون مخصص';cu.value='#ffffff';cu.oninput=()=>apply(parseInt(cu.value.slice(1),16),g==='handle'?1:0,null);wrap.appendChild(cu);};
  build(pal);
  if(sel)sel.onchange=()=>{const id=sel.value;if(!id){delete GS[g];ML.resetMat(mt);mt.userData.preset=null;mt.color.setHex(0xf6f3ec);if(g==='floor')mt.map=mt.userData.map;build(pal);return;}
    (meshes[g]||[]).forEach(m=>ML.ensureUV(m));ML.applyPreset(mt,id);GS[g]={p:id};const p=ML.matById(id);build(p.tint?ML.FABRIC_COLORS.map(x=>[x[0],x[1],0]):pal);};
  rows.appendChild(r)});
 $('ptog').onclick=()=>$('pick').classList.toggle('h');}

let recMR=null,recChunks=[],recBlob=null,recTimer=null,recSec=0;
function b64buf(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);}
function notesRefresh(){const t=document.getElementById('notepart');if(t)t.textContent=(window.__lastTouch&&window.__lastTouch.name)?('مرتبطة بـ: '+window.__lastTouch.name):'';}
function notesInit(){
  const d=document.createElement('div'); d.id='notep'; d.className='pick'; d.style.cssText='display:none;inset-inline-start:auto;top:10px;max-height:78%';
  d.innerHTML='<b>📝 ملاحظة للمهندس</b><div id="notepart" style="font-size:12px;color:#8a5a35;margin-top:2px"></div><textarea id="notetxt" rows="3" maxlength="2000" placeholder="اكتب ملاحظتك هنا…" style="width:100%;margin-top:8px;border:1px solid #d8cbbb;border-radius:10px;padding:8px;font:14px system-ui;resize:vertical;box-sizing:border-box"></textarea><div style="display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap"><button class="chip" id="noterec" type="button">🎙 سجل صوت</button><span id="notetime" style="font-size:12px;color:#8a5a35"></span></div><audio id="noteprev" controls style="display:none;width:100%;margin-top:6px"></audio><div style="display:flex;gap:6px;margin-top:6px"><button class="chip on" id="notesend" type="button">إرسال</button><button class="chip" id="notedel" type="button" style="display:none">🗑 مسح التسجيل</button></div><div id="notest" style="font-size:12px;margin-top:6px;color:#6d5f53"></div>';
  document.querySelector('.stage').appendChild(d);
  const q=i=>d.querySelector('#'+i);
  const st=m=>{q('notest').textContent=m;};
  const clearRec=()=>{recBlob=null;q('noteprev').style.display='none';q('notedel').style.display='none';q('noterec').textContent='🎙 سجل صوت';q('notetime').textContent='';};
  const MIME=(window.MediaRecorder?['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4'].find(m=>{try{return MediaRecorder.isTypeSupported(m);}catch(e){return false;}}):null)||null;
  q('noterec').onclick=async()=>{
    if(recMR){try{recMR.stop();}catch(e){} return;}
    if(recBlob){clearRec();return;}
    if(!MIME){st('التسجيل الصوتي غير مدعوم في هذا المتصفح');return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      recMR=new MediaRecorder(stream,{mimeType:MIME,audioBitsPerSecond:24000});
      recChunks=[];recMR.ondataavailable=e=>{if(e.data&&e.data.size)recChunks.push(e.data);};
      recMR.onstop=()=>{try{stream.getTracks().forEach(t=>t.stop());}catch(e){} recMR=null;clearInterval(recTimer);
        recBlob=new Blob(recChunks,{type:MIME});
        q('noterec').textContent='🎙 إعادة التسجيل';q('notetime').textContent='';
        const au=q('noteprev');au.src=URL.createObjectURL(recBlob);au.style.display='';q('notedel').style.display='';};
      recMR.start();recSec=0;q('noterec').textContent='⏹ إيقاف';st('');
      recTimer=setInterval(()=>{recSec++;q('notetime').textContent=recSec+' / 90 ثانية';if(recSec>=90&&recMR){try{recMR.stop();}catch(e){}}},1000);
    }catch(e){recMR=null;st('تعذر فتح الميكروفون. اسمح بالإذن وجرب مرة أخرى.');}
  };
  q('notedel').onclick=clearRec;
  q('notesend').onclick=async()=>{
    const text=q('notetxt').value.trim();
    if(!text&&!recBlob){st('اكتب ملاحظة أو سجل صوتاً أولاً');return;}
    if(!SVC){st('الإرسال غير متاح لهذا المشروع');return;}
    q('notesend').disabled=true;st('جاري الإرسال…');
    try{
      const body={text,part:(window.__lastTouch&&window.__lastTouch.name)||null};
      if(recBlob){body.voice_b64=b64buf(await recBlob.arrayBuffer());body.voice_mime=recBlob.type||MIME;}
      const r=await fetch(SVC+'/client/'+encodeURIComponent(SLUG)+'/note',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const j=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(j.error||'تعذر الإرسال، جرب مرة أخرى');
      st('✔ وصلت ملاحظتك للمهندس');q('notetxt').value='';clearRec();
    }catch(e){st(e.message||'تعذر الإرسال، جرب مرة أخرى');}
    q('notesend').disabled=false;
  };
}
notesInit();
function loadSaved(){try{return JSON.parse(localStorage.getItem(SKEY)||'null');}catch(e){return null;}}
function restoreAll(a){
  const meshes=[];a.root().traverse(m=>{if(m.isMesh)meshes.push(m);});window.__meshes=meshes;
  let st=loadSaved(); if(st&&st.n!==meshes.length)st=null;
  if(st){try{
    Object.keys(st.groups||{}).forEach(g=>{const rec=st.groups[g],ap=(window.__ap||{})[g],sel=(window.__sels||{})[g];if(!ap||!rec)return;try{if(rec.p&&sel){sel.value=rec.p;sel.onchange();}if(rec.c!=null)ap(rec.c,rec.f,null);}catch(e){}});
    (st.pen||[]).forEach(([i,c,v])=>{if(meshes[i]&&window.__pen)window.__pen.paintHex(meshes[i],c,v);});if(window.__pen)window.__pen.hist.length=0;
    if(st.tod&&a.time()!==st.tod)$('tod').click();
    if(st.bri){$('bri').value=st.bri;a.setBrightness(st.bri/100);}
    if(st.wallc){$('wallc').value=st.wallc;a.wallColor(parseInt(st.wallc.slice(1),16));}
    if(st.ghost===false&&ghost)$('walls').click();
    if(st.rot===false)setRot(false);
    if(st.cam&&st.rot===false&&window.__ctl){window.__ctl.object.position.fromArray(st.cam.p);window.__ctl.target.fromArray(st.cam.t);window.__ctl.update();}
    if(st.lights&&a.setLightsState)a.setLightsState(st.lights);
  }catch(e){console.error('restore',e);}}
  window.__restored=true;
  try{ a.onContext=(s,n)=>{ if(s==='failed'&&!sessionStorage.getItem('svreload')){ sessionStorage.setItem('svreload','1'); try{localStorage.setItem('sv_quality','low');}catch(e){} location.reload(); } }; let tr=0; const chk=()=>{ const bl=a.blank(); if(bl.sd>=0&&bl.sd<2.5&&tr<2){ tr++; a.refit(); if(tr===1&&a.setRealism)a.setRealism('off',false); else a.setQuality('low'); setTimeout(chk,2500); } }; setTimeout(chk,3500); }catch(e){}
}
function collectState(){const pen=[];if(window.__pen&&window.__meshes)window.__pen.orig.forEach((mat,m)=>{const i=window.__meshes.indexOf(m);if(i>=0&&m.material.color)pen.push([i,m.material.color.getHex(),(m.material.userData&&m.material.userData.preset)||null]);});
  const o={v:1,n:(window.__meshes||[]).length,groups:GS,pen,tod:api.time(),bri:+$('bri').value,wallc:$('wallc').value,ghost,rot,lights:api.lightsState?api.lightsState():null};
  if(!rot&&!walking&&window.__ctl)o.cam={p:window.__ctl.object.position.toArray(),t:window.__ctl.target.toArray()};return o;}
let lastSync='';
function syncState(js){ if(!SVC||!SLUG||js===lastSync)return; lastSync=js;
  try{ const st=JSON.parse(js); fetch(SVC+'/client/'+encodeURIComponent(SLUG)+'/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:st}),keepalive:true}).catch(()=>{lastSync='';}); }catch(e){} }
function saveNow(){if(!window.__restored||window.__nosave)return;try{const js=JSON.stringify(collectState());localStorage.setItem(SKEY,js);syncState(js);}catch(e){}}
let svT=0;const queueSave=()=>{clearTimeout(svT);svT=setTimeout(saveNow,600);};
['click','input','change','pointerup','wheel','touchend'].forEach(ev=>document.addEventListener(ev,queueSave,{passive:true,capture:true}));
addEventListener('pagehide',saveNow);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNow();});

$('wallc').oninput=()=>api.wallColor(parseInt($('wallc').value.slice(1),16));
let dopen=false; if(cfg.some(d=>d.type==='drawer'))$('drw').style.display=''; $('drw').onclick=()=>{dopen=!dopen;api.drawersOpen(dopen);$('drw').textContent=dopen?'اقفل الأدراج':'افتح الأدراج';$('drw').classList.toggle('on',dopen)};
$('doors').onclick=()=>{open=!open;api.doorsOpen(open);$('doors').textContent=open?'اقفل الأبواب':'افتح الأبواب';$('doors').classList.toggle('on',open)};
$('walls').onclick=()=>{ghost=!ghost;api.ghost(ghost);$('walls').textContent=ghost?'إظهار الجدران':'إخفاء الجدران';$('walls').classList.toggle('on',ghost)};
const setRot=v=>{rot=v;api.rot(v);$('rot').textContent=v?'إيقاف الدوران':'تشغيل الدوران';$('rot').classList.toggle('on',v)};
$('rot').onclick=()=>setRot(!rot);
$('snap').onclick=()=>{ const a=document.createElement('a');a.href=api.renderer.domElement.toDataURL('image/png');a.download='room-view.png';a.click();};
let walking=false;
$('walk').onclick=()=>{walking=!walking;api.walk(walking);setRot(false);$('walk').textContent=walking?'خروج من الجولة':'جولة داخل الغرفة';$('walk').classList.toggle('on',walking);$('fwd').style.display=$('back').style.display=$('zin').style.display=$('zout').style.display=walking?'':'none';if(walking&&ghost){}};
let hold=0;const mv=d=>{clearInterval(hold);api.step(d);hold=setInterval(()=>api.step(d),60);};const stop=()=>clearInterval(hold);
let zh=0;const zm=d=>{clearInterval(zh);api.walkZoom(d);zh=setInterval(()=>api.walkZoom(d),80);};const zs=()=>clearInterval(zh);
[['zin',2],['zout',-2]].forEach(([id,d])=>{const el=$(id);el.onpointerdown=e=>{e.preventDefault();zm(d)};el.onpointerup=el.onpointerleave=el.onpointercancel=zs;});
['fwd','back'].forEach((id,k)=>{const d=k?-0.04:0.04,el=$(id);el.onpointerdown=e=>{e.preventDefault();mv(d)};el.onpointerup=el.onpointerleave=el.onpointercancel=stop;});

$('top').onclick=()=>{setRot(false);api.view('top')};
$('front').onclick=()=>{setRot(false);api.view('front')};

$('rec').onclick=async()=>{
  // Manual recording: captures exactly what the client does on screen. No automatic camera, doors, drawers or colours.
  const btn=$('rec'); if(btn.dataset.busy){window.__recStop&&window.__recStop();return;}
  if(!window.MediaRecorder||!api.renderer.domElement.captureStream){alert('المتصفح ده لا يدعم تسجيل الفيديو. جرّب Chrome على الكمبيوتر أو الأندرويد.');return;}
  const types=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];const mime=types.find(t=>MediaRecorder.isTypeSupported(t))||'';
  const cv=api.renderer.domElement; const st=cv.captureStream(30); const rc=new MediaRecorder(st,{mimeType:mime||undefined,videoBitsPerSecond:6e6}); const chunks=[];
  rc.ondataavailable=e=>e.data&&e.data.size&&chunks.push(e.data);
  btn.dataset.busy=1; const T=180, t0=performance.now(); const fin=new Promise(r=>rc.onstop=r);
  rc.start(500); let stopped=false; window.__recStop=()=>{stopped=true;try{if(rc.state!=='inactive')rc.stop();}catch(e){}}; btn.style.background='#b91c1c';btn.style.color='#fff';
  const tick=()=>{if(stopped)return; const t=(performance.now()-t0)/1000; btn.textContent='⏹ إيقاف التسجيل ⏺ '+Math.floor(t)+'ث';
    if(t>=T){rc.stop();return;} requestAnimationFrame(tick);};
  requestAnimationFrame(tick); await fin; st.getTracks().forEach(x=>x.stop());
  const blob=new Blob(chunks,{type:mime.split(';')[0]||'video/webm'}); const ext=blob.type.includes('mp4')?'mp4':'webm';
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='room-tour.'+ext;a.click();
  btn.textContent='🎬 سجّل فيديو';btn.style.background='';btn.style.color='';window.__recStop=null;delete btn.dataset.busy;
};
};
