/*
 * Mihwar -> AI layer session bridge.
 * Loaded by the engineers page before the app's own scripts. When the page is opened
 * with ?layer=1 (the layer's login popup), it asks the server for a short-lived owner
 * assertion using the session the page already has, and posts it back to the opener.
 * The session token itself never leaves this page.
 */
(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('layer') !== '1') return;

  var LAYER_ORIGIN = 'https://mihwar-ai-layer.onrender.com';
  var API = 'https://mihwar-engineers-staging.onrender.com';
  var seen = [];
  var done = false;

  function post(payload) {
    try {
      if (window.opener) { window.opener.postMessage(payload, LAYER_ORIGIN); return true; }
    } catch (e) {}
    return false;
  }

  // No opener (the browser opened the login in a plain tab): hand the assertion back
  // by navigating to the layer, which reads it from the fragment and clears it.
  function handBack(payload) {
    if (post(payload)) return;
    var url = LAYER_ORIGIN + '/#a=' + encodeURIComponent(JSON.stringify(payload));
    location.replace(url);
  }

  function finish(payload) {
    if (done) return;
    done = true;
    try { sessionStorage.setItem('mihwar.handedBack', JSON.stringify({ payload: payload, at: Date.now() })); } catch (e) {}
    handBack(payload);
  }

  // After the login reload this page is still ?layer=1: hand back what was already minted.
  try {
    var stored = JSON.parse(sessionStorage.getItem('mihwar.handedBack') || 'null');
    if (stored && Date.now() - stored.at < 60000) {
      sessionStorage.removeItem('mihwar.handedBack');
      done = true;
      handBack(stored.payload);
    }
  } catch (e) {}

  function mint(token) {
    return fetch(API + '/api/layer/session-assertion', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
      body: '{}',
    }).then(function (r) {
      if (!r.ok) return null;
      return r.json().then(function (a) {
        if (!a || !a.sig) return null;
        finish({ type: 'mihwar-assertion', ok: true, assertion: a });
        return a;
      });
    }).catch(function () { return null; });
  }

  // Every API call the page makes carries the session; the first one that still works
  // mints the assertion. The response is held until the mint finishes, because the app
  // reloads right after login and would otherwise throw the answer away.
  var of = window.fetch;
  window.fetch = function () {
    var args = arguments;
    var init = args[1] || {};
    var headers = init.headers || {};
    var auth = headers.Authorization || headers.authorization;
    if (typeof headers.get === 'function') auth = auth || headers.get('authorization');
    var call = of.apply(this, args);
    if (!auth || done || seen.indexOf(auth) !== -1) return call;
    seen.push(auth);
    return call.then(function (r) {
      return mint(String(auth).replace(/^Bearer\s+/i, '')).then(function () { return r; }, function () { return r; });
    });
  };

  // Nothing to capture (already idle session): give it a few seconds, then say so.
  setTimeout(function () {
    if (!done) finish({ type: 'mihwar-assertion', ok: false, error: 'no_session_activity' });
  }, 20000);
})();

/* Cabinet presentation is a read-only view of the same dimensioned model. */
(()=>{'use strict';
 const source='https://www.egger.com/en/furniture-interior-design/decors/W1000_9?country=GB';
 const finish={code:'W1000 ST9',base:'#f0f1ee',roughness:.77}; // display approximation, not manufacturer optical measurements
 const fmt=x=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(x);
 function scheduler(draw,visible){
  let id=0;const wake=()=>{if(!id&&visible())id=requestAnimationFrame(run);};
  function run(){id=0;if(visible()&&draw())wake();}
  return Object.freeze({wake});
 }
 function connect({T,renderer,camera,controls,host,wake}){
  const button=document.getElementById('t5presentation'),save=document.getElementById('t5presentation-save'),details=document.getElementById('t5presentation-finish'),readout=document.getElementById('t5presentation-size'),live=document.getElementById('t5presentation-status'),link=document.getElementById('t5presentation-source');
  if(!button||!save||!details||!readout||!live||!link)return null;
  let clone=null,input=null,dimensions=null,studio=null,active=false,old=null;
  link.href=source;
  function setup(){
   const scene=new T.Scene();scene.background=new T.Color('#e2e6e2');
   const cam=new T.PerspectiveCamera(34,1,.015,1000);
   const fill=new T.HemisphereLight('#ffffff','#8c9590',2.0),key=new T.DirectionalLight('#ffffff',2.4),bounce=new T.DirectionalLight('#ffffff',.52);
   key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=4;key.shadow.blurSamples=8;key.shadow.bias=-.00015;key.shadow.normalBias=.002;
   scene.add(fill,key,key.target,bounce,bounce.target);
   const mat=new T.MeshStandardMaterial({color:finish.base,roughness:finish.roughness,metalness:0});
   const floor=new T.Mesh(new T.PlaneGeometry(500,500),new T.ShadowMaterial({color:'#535f55',opacity:.29}));
   floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
   studio={scene,cam,key,bounce,mat,floor};
  }
  function populate(){
   if(!input||!active)return;if(!studio)setup();if(clone)studio.scene.remove(clone);
   clone=input.clone(true);
   clone.traverse(m=>{if(m.isMesh){if(m.userData.kind==='carcass'||m.userData.kind==='door')m.material=studio.mat;m.castShadow=true;m.receiveShadow=true;}});
   studio.scene.add(clone);frame(currentAspect());
  }
  function currentAspect(){return Math.max(.1,host.clientWidth/Math.max(1,host.clientHeight));}
  function frame(aspect){
   if(!studio||!clone)return;
   const {cam,key,bounce,floor}=studio,bounds=new T.Box3().setFromObject(clone,true);if(bounds.isEmpty())return;
   const aim=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),span=Math.max(.1,size.x,size.y,size.z),ray=new T.Vector3(.67,.31,1).normalize();
   const halfY=Math.tan(cam.fov*.5*Math.PI/180),halfX=halfY*aspect;
   const right=new T.Vector3(0,1,0).cross(ray).normalize(),up=ray.clone().cross(right).normalize();
   let dist=0;
   for(const xx of [bounds.min.x,bounds.max.x])for(const yy of [bounds.min.y,bounds.max.y])for(const zz of [bounds.min.z,bounds.max.z]){
    const v=new T.Vector3(xx,yy,zz).sub(aim),limit=Math.max(Math.abs(v.dot(right))/(halfX*.75),Math.abs(v.dot(up))/(halfY*.77));dist=Math.max(dist,limit+v.dot(ray));
   }
   cam.aspect=aspect;cam.position.copy(aim).addScaledVector(ray,dist+span*.08);cam.lookAt(aim);cam.updateProjectionMatrix();
   key.position.copy(aim).add(new T.Vector3(-.7,3.5,.92).multiplyScalar(span));key.target.position.copy(aim);
   bounce.position.copy(aim).add(new T.Vector3(2,1,-1).multiplyScalar(span));bounce.target.position.copy(aim);
   const range=span*1.26;Object.assign(key.shadow.camera,{left:-range,right:range,top:range,bottom:-range,near:.01,far:span*7});key.shadow.camera.updateProjectionMatrix();
   floor.position.set(aim.x,bounds.min.y-.0005,aim.z);
  }
  function show(on){
   if(on===active||!input)return;active=on;
   if(on){old={tone:renderer.toneMapping,exposure:renderer.toneMappingExposure,shadows:renderer.shadowMap.enabled,shadowType:renderer.shadowMap.type,controls:controls.enabled};
    controls.enabled=false;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.VSMShadowMap;host.dataset.mode="presentation";populate();}
   else if(old){delete host.dataset.mode;controls.enabled=old.controls;renderer.toneMapping=old.tone;renderer.toneMappingExposure=old.exposure;renderer.shadowMap.enabled=old.shadows;renderer.shadowMap.type=old.shadowType;if(clone){studio.scene.remove(clone);clone=null;}}
   button.setAttribute('aria-pressed',String(on));button.textContent=on?'ارجع للرسم الهندسي':'معاينة الخامة';details.hidden=save.hidden=!on;live.textContent='';wake();if(on&&window.innerWidth<700)host.scrollIntoView({block:'center',behavior:'instant'});
  }
  button.onclick=()=>show(!active);
  function remember(group,bounds){input=group;dimensions=bounds;button.disabled=!input;if(active)populate();measure();}
  function measure(){if(!dimensions)return;const {x0,x1,y0,y1,z0,z1}=dimensions;readout.textContent=`${fmt(x1-x0)} × ${fmt(y1-y0)} × ${fmt(z1-z0)} mm`;}
  save.onclick=()=>{
   if(!active||!studio||!clone)return;save.disabled=true;live.textContent='جاري تجهيز الصورة…';
   const oldSize=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio();
   try{
    renderer.setPixelRatio(1);renderer.setSize(1536,1024,false);frame(1.5);renderer.render(studio.scene,studio.cam);
    // Capture a separate canvas before restoring the interactive viewport.
    const snap=document.createElement('canvas');snap.width=1536;snap.height=1024;const ctx=snap.getContext('2d');ctx.drawImage(renderer.domElement,0,0);
    ctx.font='26px sans-serif';ctx.fillStyle='#35433d';ctx.fillText(`MIHWAR  /  ${finish.code}  /  Finish reference`,42,965);
    ctx.font='22px sans-serif';ctx.fillText(readout.textContent,42,997);
    snap.toBlob(blob=>{save.disabled=false;if(!blob){live.textContent='ما قدرناش نجهّز الصورة.';return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='mihwar-cabinet-W1000-ST9-finish-reference.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);live.textContent='الصورة الجاهزة على جهازك.';},'image/png');
   }catch{save.disabled=false;live.textContent='ما قدرناش نجهّز الصورة.';}
   finally{renderer.setPixelRatio(ratio);renderer.setSize(oldSize.x,oldSize.y,false);frame(currentAspect());wake();}
  };
  return Object.freeze({remember,resize:()=>frame(currentAspect()),pose:populate,active:()=>active,draw:()=>{if(active&&studio){renderer.render(studio.scene,studio.cam);return true;}return false;}});
 }
 window.MihwarCabinetPresentation=Object.freeze({scheduler,connect});
})();
