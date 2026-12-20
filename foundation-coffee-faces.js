(()=>{'use strict';
const $=id=>document.getElementById(id),panel=$('v3-face-inspector'),door=window.MihwarCoffeeDoorExport,sides=window.MihwarCoffeeSidesExport,rails=window.MihwarCoffeeRailEvidence,railExport=window.MihwarCoffeeRailExport;
if(!panel||!door||!sides||!rails||!railExport)return;
const ns='http://www.w3.org/2000/svg',map=$('v3-face-map'),chosen=$('v3-face-select'),table=$('v3-face-rows'),callout=$('v3-face-callout'),open=$('v3-open-face');
const operations={CUP:['كوب المفصلة','#8e501b'],'DOOR-FIX':['تثبيت المفصلة','#ad6529'],HINGE:['قاعدة المفصلة','#285e8e'],JOIN:['ربط الجسم','#744619'],INNER:['تخريم داخلي','#226b60'],'CAM-POCKET':['جيب الكامة','#226b60'],'CAM-ENTRY':['مدخل الكامة','#ac6726'],DOWEL:['دوبل','#285e8e']};
const note='X من يسار الرسم، وY من أسفل. العمق داخل سمك القطعة.';
const railNames=['الوجه العريض','الحرف الأيسر','الحرف الأيمن'];
const faces={door:[{spec:door.door,name:'وجه الضلفة المراجع',toDXF:door.toDXF,holes:door.door.ops.map(({x,y,d,z,k})=>[x,y,d,z,k])}],sideA:[{spec:sides.parts[0],name:'الوجه الداخلي لجنب المفصلات',toDXF:sides.toDXF}],sideB:[{spec:sides.parts[1],name:'الوجه الداخلي للجنب الآخر',toDXF:sides.toDXF}]};
for(const [i,r] of rails.entries())faces[`rail${i+1}`]=r.faces.map((f,j)=>({spec:f,name:railNames[j],edge:j!==0,toDXF:railExport.toDXF}));
let key='all',focus=-1;const lastFace=new Map();
function svg(tag,attrs,text){const e=document.createElementNS(ns,tag);for(const [a,v] of Object.entries(attrs))e.setAttribute(a,v);if(text)e.textContent=text;map.append(e);return e;}
const bidi=s=>{const el=document.createElement('bdi');el.dir='ltr';el.textContent=s;return el;};
const current=()=>faces[key][Number(chosen.value)];
const holes=f=>f.holes||f.spec.holes;
const fmt=n=>Number(n).toLocaleString('en',{maximumFractionDigits:3,useGrouping:false});
function select(index){focus=index;const f=current(),o=holes(f)[index];for(const b of table.querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.index===index));draw(f);
 if(o){const [x,y,d,z,k]=o;callout.replaceChildren(`${index+1} · ${operations[k]?.[0]||k}: `,bidi(`X ${fmt(x)} / Y ${fmt(y)}`),`، قطر ${fmt(d)}، عمق ${fmt(z)} مم.`);}
 else callout.textContent='اختار موضع من الجدول عشان تميّزه على الرسم.';
}
function draw(f){const {w,h,groove}=f.spec,m=Math.max(w,h),pad=m*.085,unit=m*.012,dot=m*.007;map.replaceChildren();map.setAttribute('viewBox',`${-pad} ${-pad} ${w+2*pad} ${h+2*pad}`);
 svg('rect',{x:0,y:0,width:w,height:h,fill:'#f5e6ca',stroke:'#9b805a','stroke-width':unit*.25});
 if(groove){const [x,y,a,b,z]=groove;svg('rect',{x,y:h-y-b,width:a,height:b,fill:'#d6b4dc',stroke:'#805482','stroke-width':unit*.22,'data-review-groove':groove.join(',')});$('v3-face-groove').hidden=false;$('v3-face-groove').textContent=`مجرى الظهر: ${fmt(a)} مم عرض × ${fmt(b)} مم طول × ${fmt(z)} مم عمق.`;}else $('v3-face-groove').hidden=true;
 const axis=Math.min(w*.82,m*.17),ay=Math.min(h*.4,m*.17),inset=pad*.4;svg('path',{d:`M 0 ${h+inset} H ${axis} m ${-unit*.45} ${-unit*.33} l ${unit*.45} ${unit*.33} ${-unit*.45} ${unit*.33} M ${-inset} ${h} V ${h-ay} m ${-unit*.33} ${unit*.45} l ${unit*.33} ${-unit*.45} ${unit*.33} ${unit*.45}`,fill:'none',stroke:'#245d4b','stroke-width':unit*.21});
 const a={fill:'#214d3c','font-size':unit*1.05,'font-family':'system-ui','font-weight':700,direction:'ltr'};svg('text',{x:axis+unit*.4,y:h+inset+unit*.35,...a},'X');svg('text',{x:-inset-unit*.35,y:h-ay-unit*.4,...a},'Y');
 const ops=holes(f);for(const [i,[x,y,d,z,k]] of ops.entries()){const col=operations[k]?.[1]||'#245d4b';svg('circle',{cx:x,cy:h-y,r:d/2,fill:col,'fill-opacity':.66,stroke:col,'stroke-width':unit*.12,'data-face-bore':[x,y,d,z].join(',')});svg('circle',{cx:x,cy:h-y,r:Math.max(dot,d/2),fill:'none',stroke:col,'stroke-opacity':.55,'stroke-width':unit*.1,'pointer-events':'none'});}
 if(ops[focus]){const [x,y,d]=ops[focus],r=Math.max(d*.7,dot*2);svg('circle',{cx:x,cy:h-y,r,fill:'none',stroke:'#fff','stroke-width':unit*.46});svg('circle',{cx:x,cy:h-y,r,fill:'none',stroke:'#213f35','stroke-width':unit*.2,'data-highlight':focus+1});}
}
function render(){const f=current(),{w,h}=f.spec,ops=holes(f);$('v3-face-note').replaceChildren(`${f.name} · `,bidi(`${fmt(w)} × ${fmt(h)}`),` مم · ${ops.length} موضع. ${f.edge?'X عبر سمك العارضة من اليسار، وY من أسفل. العمق في اتجاه طول العارضة.':note}`);
 table.replaceChildren(...ops.map(([x,y,d,z,k],i)=>{const tr=document.createElement('tr'),th=document.createElement('th'),b=document.createElement('button');th.scope='row';b.type='button';b.dataset.index=i;b.textContent=`${i+1} · ${operations[k]?.[0]||k}`;b.onclick=()=>select(i);th.append(b);tr.append(th);for(const n of [x,y,d,z]){const td=document.createElement('td');td.dir='ltr';td.textContent=fmt(n);tr.append(td);}return tr;}));select(-1);
}
function show(part){if(part===key)return;key=part;const list=faces[key];panel.hidden=open.hidden=!list;if(!list)return;chosen.replaceChildren(...list.map((f,i)=>new Option(f.name,String(i))));chosen.value=String(lastFace.get(key)||0);chosen.disabled=list.length===1;render();}
chosen.onchange=()=>{lastFace.set(key,Number(chosen.value));render();};
open.onclick=()=>{$('v3-face-title').focus({preventScroll:true});panel.scrollIntoView({block:'start'});};
$('v3-face-export').onclick=()=>{const f=current(),url=URL.createObjectURL(new Blob([f.toDXF(f.spec)],{type:'application/dxf'})),a=document.createElement('a');a.href=url;a.download=f.spec.id+'-REVIEW.dxf';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);};
window.MihwarCoffeeFaceInspector=Object.freeze({show});
})();
