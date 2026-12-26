'use strict';
// Only the same-origin share controller can provide a gated snapshot.
(() => {
 const error=document.getElementById('client-error'),root=document.getElementById('client-root');
 if(parent===self){error.textContent='افتح رابط العميل الأصلي.';return;}
 const fail=()=>{root.hidden=true;error.textContent='تعذّر تشغيل أدوات العرض للموديل ده.';};
 const max=12*1024*1024;
 async function readConfig(blob){
  const buffer=await blob.arrayBuffer(), header=new DataView(buffer);
  if(buffer.byteLength<20||header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==buffer.byteLength)throw Error('invalid GLB');
  const size=header.getUint32(12,true);
  if(size>buffer.byteLength-20||header.getUint32(16,true)!==0x4e4f534a)throw Error('invalid GLB');
  const model=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
  // Managed snapshots cannot make further model requests or refer to customer files.
  if([...(model.buffers||[]),...(model.images||[])].some(v=>v.uri&&!v.uri.startsWith('data:')))throw Error('external model reference');
  // Older snapshots do not contain the original publisher's per-door configuration.
  // Do not invent motion on unlabelled meshes. New snapshots can carry valid metadata.
  const items=model.extras?.mihwarDoors;
  const cfg=Array.isArray(items)?items.slice(0,400).filter(d=>d&&typeof d.id==='string'&&Array.isArray(d.members)&&d.members.length>0&&d.members.length<=100&&d.members.every(m=>typeof m==='string'&&m.length<=200)&&['swing','slide','drawer','flip'].includes(d.type)&&['x','z'].includes(d.axis)&&['min','max'].includes(d.hinge)&&Number.isFinite(d.theta??0)&&Number.isFinite(d.slide??0)):[];
  const hash=await crypto.subtle.digest('SHA-256',buffer);
  const prefsKey='mwc1:'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  return {cfg,prefsKey};
 }
 function addAR(modelUrl){
  const trigger=document.getElementById('client-ar'),panel=document.createElement('section');
  panel.id='client-ar-panel';panel.hidden=true;panel.setAttribute('aria-label','شاهدها في غرفتك (AR)');
  const close=document.createElement('button');close.id='client-ar-close';close.type='button';close.textContent='رجوع للعرض';
  const status=document.createElement('p');status.setAttribute('role','status');
  const mv=document.createElement('model-viewer');mv.src=modelUrl;mv.alt=document.title;
  for(const [key,value] of Object.entries({'ar':'','ar-modes':'webxr','ar-scale':'fixed','ar-placement':'floor','camera-controls':'','loading':'lazy','environment-image':'neutral'}))mv.setAttribute(key,value);
  const button=document.createElement('button');button.slot='ar-button';button.type='button';button.textContent='شاهدها في غرفتك بمقاسها الحقيقي';mv.append(button);
  const setStatus=()=>{status.textContent=mv.canActivateAR?'اضغط زر AR لتشوف الموديل بمقاسه الحقيقي.':'الواقع المعزز محتاج متصفح وجهاز بيدعم WebXR. تقدر تتفرج على الموديل هنا.';};
  mv.addEventListener('load',setStatus);
  mv.addEventListener('ar-status',event=>{if(event.detail?.status==='failed')status.textContent='ما قدرناش نشغّل AR على الجهاز ده.';});
  panel.append(close,status,mv);document.querySelector('.stage').append(panel);
  const module=document.createElement('script');module.type='module';module.src='../model-viewer.min.js';module.onerror=()=>{status.textContent='ما قدرناش نحمّل أدوات AR.';};
  close.onclick=()=>{panel.hidden=true;trigger.focus();};
  trigger.onclick=e=>{e.preventDefault();panel.hidden=false;setStatus();if(!module.isConnected)document.head.append(module);close.focus();};
 }
 let received=false;
 addEventListener('message',async e=>{
  if(received||e.origin!==location.origin||e.source!==parent||e.data?.kind!=='mihwar-client-model'||!(e.data.blob instanceof Blob)||e.data.blob.size>max||typeof e.data.title!=='string'||e.data.title.length>120)return;
  received=true;
  try{
   const info=await readConfig(e.data.blob);
   document.title=e.data.title;document.querySelector('h1').textContent=e.data.title;
   const modelUrl=URL.createObjectURL(e.data.blob);addEventListener('pagehide',()=>URL.revokeObjectURL(modelUrl),{once:true});
   root.hidden=false;await window.startMihwarLegacyClient({modelUrl,...info});addAR(modelUrl);
  }catch{fail();}
 });
 parent.postMessage({kind:'mihwar-client-ready'},location.origin);
})();
