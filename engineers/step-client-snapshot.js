'use strict';
window.StepClientSnapshot=(()=>{
 const cap=12*1024*1024,maxJson=8*1024*1024,decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder();
 const magic=0x46546c67,jsonMagic=0x4e4f534a;
 function parse(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength<20||bytes.byteLength>cap)throw Error('model-invalid');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),length=d.getUint32(12,true);
  if(d.getUint32(0,true)!==magic||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.byteLength||d.getUint32(16,true)!==jsonMagic||length===0||length>maxJson||length%4!==0||length+20>bytes.byteLength)throw Error('model-invalid');
  const data=JSON.parse(decoder.decode(bytes.subarray(20,20+length)));
  if(!Array.isArray(data.meshes)||!data.meshes.length||[...(data.buffers||[]),...(data.images||[])].some(x=>x.uri!==undefined))throw Error('model-invalid');
  return {data,rest:bytes.subarray(20+length)};
 }
 function doors(items,data){
  if(!Array.isArray(items)||items.length>400)return [];
  const names=new Set((data.nodes||[]).map(x=>x.name)),assigned=new Set(),ids=new Set();
  return items.flatMap(d=>{
   if(!d||!['swing','slide','drawer','flip'].includes(d.type)||!['x','z'].includes(d.axis)||!['min','max'].includes(d.hinge)||!(Number.isSafeInteger(d.id)&&d.id>0||typeof d.id==='string'&&d.id.length>0&&d.id.length<=50)||ids.has(d.id)||!Array.isArray(d.members)||!d.members.length||d.members.length>100||!d.members.every(n=>typeof n==='string'&&n.length<=200&&names.has(n)&&!assigned.has(n))||new Set(d.members).size!==d.members.length||!Number.isFinite(d.theta??0)||!Number.isFinite(d.slide??0)||Math.abs(d.theta??0)>360||Math.abs(d.slide??0)>20)return [];
   ids.add(d.id);d.members.forEach(n=>assigned.add(n));
   return [{id:d.id,members:d.members,axis:d.axis,hinge:d.hinge,theta:d.theta??0,slide:d.slide??0,type:d.type}];
  });
 }
 function pack(input,config){
  if(!(config instanceof Uint8Array)||!config.byteLength||config.byteLength>180000)return input;
  const {data,rest}=parse(input),safe=doors(JSON.parse(decoder.decode(config)),data);
  if(!safe.length)return input;
  // Only animation descriptors. No names outside mesh identifiers, source, parts,
  // original file, user settings, client contact or viewer markup are exported.
  data.extras={...(data.extras&&typeof data.extras==='object'&&!Array.isArray(data.extras)?data.extras:{}),mihwarDoors:safe};
  const encoded=encoder.encode(JSON.stringify(data)),len=(encoded.length+3)&~3,total=20+len+rest.length;
  if(len>maxJson||total>cap)throw Error('model-too-large');
  const bytes=new Uint8Array(total),d=new DataView(bytes.buffer);
  d.setUint32(0,magic,true);d.setUint32(4,2,true);d.setUint32(8,total,true);d.setUint32(12,len,true);d.setUint32(16,jsonMagic,true);
  bytes.set(encoded,20);bytes.fill(32,20+encoded.length,20+len);bytes.set(rest,20+len);
  return bytes;
 }
 function extract(bytes){const {data}=parse(bytes);return doors(data.extras?.mihwarDoors,data);}
 return Object.freeze({pack,extract});
})();
