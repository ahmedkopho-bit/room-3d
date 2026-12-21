'use strict';
window.MihwarStepMesh=(()=>{
 const modelMax=10*1024*1024,unpackMax=72*1024*1024;
 const reader=new TextDecoder('utf-8',{fatal:true});
 const finite=a=>typeof a==='number'&&Number.isFinite(a)&&Math.abs(a)<1e10;
 async function zip(bytes,unzip,max){
  const stream=new Blob([bytes]).stream().pipeThrough(unzip?new DecompressionStream('gzip'):new CompressionStream('gzip'));
  const read=stream.getReader(),chunks=[];let size=0;
  for(;;){const {done,value}=await read.read();if(done)break;size+=value.length;if(size>max){await read.cancel();throw Error('model-too-large');}chunks.push(value);}
  return new Blob(chunks).arrayBuffer();
 }
 function copyTree(node,meshCount,depth=0){
  if(!node||depth>24)throw Error('model-invalid');
  return {name:typeof node.name==='string'?node.name.slice(0,350):'',meshes:Array.isArray(node.meshes)?node.meshes.filter(n=>Number.isInteger(n)&&n>=0&&n<meshCount):[],children:Array.isArray(node.children)?node.children.slice(0,9000).map(n=>copyTree(n,meshCount,depth+1)):[]};
 }
 const floats=x=>x instanceof Float32Array?x:new Float32Array(x);
 const indexes=x=>x instanceof Uint32Array?x:new Uint32Array(x);
 function color(value){return Array.isArray(value)&&value.length===3&&value.every(x=>finite(x)&&x>=0&&x<=1)?value:null;}
 async function pack(result){
  if(!result?.success||!result.meshes?.length||result.meshes.length>9000)throw Error('model-invalid');
  const chunks=[],meta=[];let byteSize=0;
  for(const p of result.meshes){const pos=floats(p.attributes.position.array),norm=p.attributes.normal?floats(p.attributes.normal.array):new Float32Array(),idx=indexes(p.index.array);
   meta.push({name:String(p.name||'').slice(0,350),color:color(p.color),pos:pos.length,norm:norm.length,idx:idx.length});chunks.push(pos,norm,idx);byteSize+=pos.byteLength+norm.byteLength+idx.byteLength;
   if(byteSize>unpackMax-1048576)throw Error('model-too-large');
  }
  const json=new TextEncoder().encode(JSON.stringify({type:'mihwar-mesh-v2',root:copyTree(result.root,result.meshes.length),meta}));if(json.length>1048000)throw Error('model-too-large');
  const head=new Uint32Array([json.length]);const pad=new Uint8Array((4-json.length%4)%4);
  return zip(new Blob([head,json,pad,...chunks]),false,modelMax);
 }
 async function unpack(bytes){
  if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>modelMax)throw Error('model-invalid');
  const raw=await zip(bytes,true,unpackMax),dv=new DataView(raw);if(raw.byteLength<8)throw Error('model-invalid');
  const len=dv.getUint32(0,true);if(len>1048000||len+4>raw.byteLength)throw Error('model-invalid');
  const all=JSON.parse(reader.decode(new Uint8Array(raw,4,len))),list=all?.meta;if(all?.type!=='mihwar-mesh-v2'||!Array.isArray(list)||!list.length||list.length>9000)throw Error('model-invalid');let offset=4+Math.ceil(len/4)*4;
  const take=(Type,n)=>{if(!Number.isSafeInteger(n)||n<0||offset+n*4>raw.byteLength)throw Error('model-invalid');const a=new Type(raw,offset,n);offset+=n*4;return a;};
  const meshes=list.map(m=>{
   if(typeof m?.name!=='string'||m.name.length>350||m.pos<9||m.pos%3||m.norm!==0&&m.norm!==m.pos||m.idx<3||m.idx%3)throw Error('model-invalid');
   const pos=take(Float32Array,m.pos),norm=take(Float32Array,m.norm),ix=take(Uint32Array,m.idx);
   if(!pos.every(finite)||!norm.every(finite)||!ix.every(x=>x<pos.length/3))throw Error('model-invalid');
   return {name:m.name,color:color(m.color),attributes:{position:{array:pos},...(norm.length?{normal:{array:norm}}:{})},index:{array:ix}};
  });
  if(offset!==raw.byteLength)throw Error('model-invalid');return {success:true,root:copyTree(all.root,meshes.length),meshes};
 }
 return {modelMax,pack,unpack};
})();
