'use strict';
importScripts('../occt-import-js.js');
self.onmessage=async({data})=>{
 try{
  if(!(data instanceof ArrayBuffer)||!data.byteLength||data.byteLength>11*1024*1024)throw Error('source_size');
  postMessage({phase:'engine'});
  const response=await fetch(new URL('../occt-import-js.wasm',self.location.href));if(!response.ok)throw Error('engine_unavailable');
  const occt=await occtimportjs({wasmBinary:await response.arrayBuffer()});postMessage({phase:'parsing'});
  const result=occt.ReadStepFile(new Uint8Array(data),null);
  if(!result?.success||!result.meshes?.length)throw Error('parse_empty');
  if(result.meshes.length>1800)throw Error('model_complex');
  let vertices=0,indices=0;const transferable=[],meshes=[];
  for(const m of result.meshes){
   const pos=m.attributes?.position?.array,normal=m.attributes?.normal?.array,idx=m.index?.array,c=m.color;
   if(!pos?.length||pos.length%3||!idx?.length||idx.length%3)throw Error('parse_failed');
   vertices+=pos.length/3;indices+=idx.length;if(vertices>900000||indices>2700000)throw Error('model_complex');
   if(!pos.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e13)||!idx.every(n=>Number.isInteger(n)&&n>=0&&n<pos.length/3))throw Error('parse_failed');
   const p=new Float32Array(pos),i=new Uint32Array(idx),n=normal?.length===pos.length&&normal.every(Number.isFinite)?new Float32Array(normal):null;
   transferable.push(p.buffer,i.buffer);if(n)transferable.push(n.buffer);
   meshes.push({p,i,n,c:Array.isArray(c)&&c.length===3&&c.every(x=>Number.isFinite(x)&&x>=0&&x<=1)?c:null});
  }
  postMessage({meshes},transferable);
 }catch(e){postMessage({error:['source_size','engine_unavailable','parse_empty','parse_failed','model_complex'].includes(e?.message)?e.message:'parse_failed'});}
};
