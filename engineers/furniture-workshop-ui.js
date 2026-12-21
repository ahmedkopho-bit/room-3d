(()=>{'use strict';
const W=window.MihwarFurnitureWorkshop,$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
function svg(root,name,a,text){const x=document.createElementNS(NS,name);for(const [k,v] of Object.entries(a))x.setAttribute(k,v);if(text!=null)x.textContent=text;root.append(x);return x;}
function plan(out,parts,layout,o){
 if(!layout||!out)return;
 const ret=layout.returnWall||W.example.returnWall;
 if(layout.type==='dressing-l-reference-v1'){drawReference(out,layout,o);return;}
 out.replaceChildren();const L=45,T=38,S=Math.min(365/o.W,220/ret),X=x=>L+(x+o.W/2)*S,Y=z=>T+(z+o.D/2)*S;
 svg(out,'rect',{x:L,y:T,width:o.W*S,height:ret*S,fill:'#f5efe5'});
 for(const [x1,y1,x2,y2] of [[L,T,X(o.W/2),T],[X(o.W/2),T,X(o.W/2),Y(ret-o.D/2)]])svg(out,'line',{x1,y1,x2,y2,stroke:'#285d4e','stroke-width':5});
 function box(x,z,w,d,label,shade){const a=X(x),b=Y(z);svg(out,'rect',{x:a,y:b,width:w*S,height:d*S,fill:shade,stroke:'#416b5e','stroke-width':1.6});if(label)svg(out,'text',{x:a+w*S/2,y:b+d*S/2+4,'text-anchor':'middle','font-size':10,fill:'#203b36'},label);}
 for(const p of parts.filter(p=>/^LPanel_\d_Bottom$|^DeskTop$|^UpperPanel_782$/.test(p.name))){const dim=p.name==='DeskTop'||p.name==='UpperPanel_782'?'':(fmt(p.dx+2*o.T)+' مم');box(p.x0,p.z0,p.dx,p.dz,dim,p.name==='DeskTop'?'#efd6b3':p.name.startsWith('Upper')?'#ceddf1':'#cfe6d9');}
 const shelves=parts.filter(p=>/^Shelf_L_Side_\d_0$/.test(p.name));for(const p of shelves)box(p.x0,p.z0,p.dx,p.dz,fmt(Math.min(p.dx,p.dz)),'#f0dfb0');
 const p=parts.find(p=>p.name==='FlutedPanel_1');if(p)box(p.x0,p.z0,p.dx,p.dz,'','#a66f4b');
 for(const [z,label,color,xEnd] of [[1400,'سطح المكتب' ,'#613e21',1230],[1640,'العلوية فوق المكتب','#294d71',1510]]){
  const just=Y(z-300);svg(out,'line',{x1:X(1060),y1:just-3,x2:X(xEnd),y2:just-3,stroke:color,'stroke-width':1});svg(out,'text',{x:X(510),y:just,'text-anchor':'middle','font-size':11,fill:color},label);
 }
 svg(out,'text',{x:X(0),y:23,'text-anchor':'middle','font-size':15,fill:'#203b36'},'الحائط الرئيسي · '+o.W+' مم');
 const vx=X(o.W/2)+31,vy=149;svg(out,'text',{x:vx,y:vy,transform:`rotate(90 ${vx} ${vy})`,'text-anchor':'middle','font-size':13,fill:'#203b36'},'الحائط الراجع · '+ret+' مم');
 svg(out,'text',{x:X(0),y:281,'text-anchor':'middle','font-size':12,fill:'#6d451c'},'السقف '+o.H+' مم · المثال للمراجعة');
}
function drawReference(out,L,o){
 out.replaceChildren();const left=L.side==='left';const k=Math.min(365/o.W,210/L.returnWall),m=55,t=42,X=x=>m+(x+o.W/2)*k,Y=z=>t+(z+o.D/2)*k;
 const start=X(-o.W/2),end=X(o.W/2),base=Y(-o.D/2),run=Y(L.returnRun-o.D/2),total=Y(L.returnWall-o.D/2),wall=left?start:end;
 svg(out,'rect',{x:start,y:base,width:o.W*k,height:run-base,fill:'#f7f1e6'});
 svg(out,'line',{x1:start,y1:base,x2:end,y2:base,stroke:'#285c4e','stroke-width':4});
 svg(out,'line',{x1:wall,y1:base,x2:wall,y2:total,stroke:'#285c4e','stroke-width':4});
 const palette={closed:'#d6bb9e',open:'#e8d3a7',wardrobe:'#d5e5d8',desk:'#efd4af',upper:'#cadaeb',fluted:'#916546'};
 for(const f of L.footprints){const x=X(f.x),y=Y(f.z),w=f.w*k,d=f.d*k;
  svg(out,'rect',{x,y,width:w,height:d,fill:palette[f.type],stroke:'#3e6861','stroke-width':1.4,'data-reference-type':f.type});
  if(['wardrobe','open','closed'].includes(f.type))svg(out,'text',{x:x+w/2,y:y+d*.57,'text-anchor':'middle','font-size':f.type==='wardrobe'?12:10,fill:'#1e3a32'},String(f.value));
  if(f.type==='desk'||f.type==='upper'){
   const cy=y+d*(f.type==='desk' ? .65 : .48),tx=left?x+w+74:x-74,edge=left?x+w:x;
   svg(out,'line',{x1:edge,y1:cy-4,x2:left?tx-52:tx+52,y2:cy-4,stroke:'#43607a'});
   svg(out,'text',{x:tx,y:cy,'text-anchor':'middle','font-size':12,fill:'#244966'},(f.type==='desk'?'مكتب ':'علوية ')+fmt(f.value)+' مم');
  }
 }
 svg(out,'text',{x:(start+end)/2,y:23,'text-anchor':'middle','font-size':16,fill:'#203b36'},'الحائط الرئيسي · '+fmt(o.W)+' مم');
 const vx=wall+(left?-26:26),vy=(base+total)/2;
 svg(out,'text',{x:vx,y:vy,transform:`rotate(${left?-90:90} ${vx} ${vy})`,'text-anchor':'middle','font-size':13,fill:'#203b36'},'الحيطة الراجعة · '+fmt(L.returnWall)+' مم');
 svg(out,'text',{x:(start+end)/2,y:Math.min(289,total+22),'text-anchor':'middle','font-size':11,fill:'#6c4b32'},'بُعد التنفيذ في المسقط '+fmt(L.returnRun)+' مم · السقف '+fmt(o.H)+' مم');
}
function pack(part){
 const [a,b,c]=[['X',part.dx],['Y',part.dy],['Z',part.dz]].sort((a,b)=>b[1]-a[1]);
 return {u:a[1],v:b[1],t:c[1],axes:a[0]+' / '+b[0],normal:c[0]};
}
function holeMap(container,record){
 container.replaceChildren();
 const p=record?.parts;if(!Array.isArray(p)||!p.length)return;
 const safeParts=p.map((q,i)=>({...q,index:i+1})).filter(q=>!W.specialty(q)&&[q.dx,q.dy,q.dz].every(n=>Number.isFinite(n)&&n>0));
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const form=el('form'), row=el('div',null,'furniture-workshop-fields'),sel=el('select'),group=el('select'),face=el('select'),plot=svg(el('div'),'svg',{viewBox:'0 0 480 300',role:'img','aria-label':'خريطة الثقوب على وش القطعة'}),notice=el('p'),state=el('p');state.setAttribute('role','status');
 notice.textContent='مراجعة فقط. مفيش ثقوب جاهزة من غير كتالوج واعتماد الورشة. اكتب بياناتك يدويًا على الوش المختار. النقاط في الصفحة دي مؤقتة؛ نزّل DXF لكل وش لازم تحتفظ به.';
 let all=new Map(), list=el('ul');
 sel.id='furn-map-part';sel.replaceChildren(...safeParts.map(q=>new Option('P'+q.index+' · '+(q.desc||q.name),q.index)));
 for(const [label,value] of [['مفصلة','hinge'],['رف','shelf'],['مقبض','handle'],['تجميع','assembly']])group.add(new Option(label,value));
 face.add(new Option('وش A · اتجاه +','A'));face.add(new Option('وش B · اتجاه −','B'));
 const fields=(text,node)=>{const label=el('label',text);label.append(node);row.append(label);return node;};
 const num=(label,id)=>{const n=el('input');n.type='number';n.step='0.1';n.min='0';n.required=true;n.id=id;return fields(label,n);};
 fields('القطعة',sel);fields('النوع',group);fields('الوش والاتجاه',face);const u=num('U مم','furn-map-u'),v=num('V مم','furn-map-v'),d=num('القطر مم','furn-map-d'),depth=num('العمق مم','furn-map-depth');
 const info=el('p'),add=el('button','أضف نقطة مراجعة'),download=el('button','نزّل DXF مراجعة للوش الحالي');add.type='submit';download.type='button';download.id='furn-map-download';form.append(row,add,download);container.append(el('h3','خريطة التخريم لكل قطعة'),notice,form,info,state,plot,list);
 function pick(){const q=safeParts.find(q=>q.index===Number(sel.value));return q&&{q,...pack(q),key:q.index+face.value};}
 function refresh(){const a=pick();plot.replaceChildren();list.replaceChildren();if(!a)return;const {u,v,t,axes,normal,key}=a,holes=all.get(key)||[],scale=Math.min(415/u,235/v),x=35,y=260;info.textContent=`السطح ${fmt(u)} × ${fmt(v)} مم (${axes}) · السُّمك ${fmt(t)} مم · اتجاه الحفر عمودي على ${normal}. نقطة الصفر أسفل اليسار على الوش المختار.`;
 svg(plot,'rect',{x,y:y-v*scale,width:u*scale,height:v*scale,fill:'#e7dbcb',stroke:'#433922','stroke-width':2});svg(plot,'text',{x,y:y+20,'font-size':11},'0,0');
 holes.forEach((h,index)=>{svg(plot,'circle',{cx:x+h.u*scale,cy:y-h.v*scale,r:Math.max(2,h.d*scale/2),fill:'#246d76'});const li=el('li',`${h.label} · U ${fmt(h.u)} / V ${fmt(h.v)} · Ø ${fmt(h.d)} · عمق ${fmt(h.depth)} مم`),rm=el('button','حذف');rm.type='button';rm.onclick=()=>{holes.splice(index,1);refresh();};li.append(rm);list.append(li);});download.disabled=!holes.length;
 }
 for(const n of [sel,face])n.onchange=()=>{state.textContent='';refresh();};
 form.onsubmit=e=>{e.preventDefault();const a=pick(),h={u:+u.value,v:+v.value,d:+d.value,depth:+depth.value,type:group.value,label:group.selectedOptions[0].textContent};if(!a||h.d<=0||h.u<h.d/2||h.v<h.d/2||h.u+h.d/2>a.u||h.v+h.d/2>a.v||h.depth<=0||h.depth>a.t){state.textContent='القطر أو الموقع خرج عن سطح القطعة، أو العمق أكبر من السُّمك.';return;}
 const xs=all.get(a.key)||[];if(xs.length>=100){state.textContent='الحد الأقصى 100 نقطة لكل وش.';return;}if(xs.some(k=>Math.hypot(k.u-h.u,k.v-h.v)<(k.d+h.d)/2)){state.textContent='النقطة بتتداخل مع نقطة موجودة.';return;}all.set(a.key,[...xs,h]);state.textContent='اتضافت نقطة للمراجعة.';refresh();};
 function dxf(a,holes){const out=[],pairs=(...l)=>out.push(...l.map(String)),line=(x,y,u,v)=>pairs(0,'LINE',8,'PART_OUTLINE',10,x,20,y,30,0,11,u,21,v,31,0);
 pairs(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES');for(const h of [[0,0,a.u,0],[a.u,0,a.u,a.v],[a.u,a.v,0,a.v],[0,a.v,0,0]])line(...h);
 for(const h of holes){pairs(0,'CIRCLE',8,`REVIEW_${h.type.toUpperCase()}_${face.value}`,10,h.u,20,h.v,30,0,40,h.d/2);pairs(0,'TEXT',8,'DEPTH_MM_REVIEW',10,h.u+h.d,20,h.v,30,0,40,5,1,`DEPTH ${h.depth}mm ${face.value}`);}
 pairs(0,'ENDSEC',0,'EOF');return out.join('\n')+'\n';}
 download.onclick=()=>{const a=pick(),holes=a&&all.get(a.key);if(!holes?.length)return;const href=URL.createObjectURL(new Blob([dxf(a,holes)],{type:'application/dxf'})),link=el('a');link.href=href;link.download='P'+a.q.index+'-face-'+face.value+'-REVIEW-mm.dxf';link.click();setTimeout(()=>URL.revokeObjectURL(href),2000);};
 refresh();
}
const rateIds=['t5p_carc','t5p_back','t5p_door','t5p_band','t5p_hinge','t5p_handle','t5p_pin','t5p_other','t5Currency',...Object.values(W.labels).map(a=>a[2])];
const rates=()=>Object.fromEntries(rateIds.map(k=>[k,$(k).value]));
const setRates=values=>{for(const k of rateIds){const v=values?.[k];$(k).value=k==='t5Currency'?(typeof v==='string'?v.slice(0,20):'ريال'):(/^(\d+(\.\d+)?|\.\d+)$/.test(String(v))&&+v<=1e7?v:'');}$('t5Currency').dispatchEvent(new Event('change'));};
function prices(scope,kind){
 const message=$('t5-price-state'),key=scope?'mihwar-furniture-rates-v2:'+scope+':'+kind:null;
 for(const id of ['t5-price-save','t5-price-apply'])$(id).disabled=!key;
 $('t5-price-save').onclick=()=>{if(!key)return;try{localStorage.setItem(key,JSON.stringify(rates()));message.textContent='اتحفظت الأسعار الافتراضية للنوع ده في نفس المتصفح.';}catch{message.textContent='المتصفح ما قدرش يحفظ الأسعار.';}};
 $('t5-price-apply').onclick=()=>{if(!key)return;try{const values=JSON.parse(localStorage.getItem(key));if(!values){message.textContent='مفيش أسعار افتراضية محفوظة للنوع ده.';return;}if(!confirm('تطبيق الأسعار المحفوظة هيستبدل الأسعار اللي دخلتها للمشروع الحالي. تكمّل؟'))return;setRates(values);message.textContent='اتطبقت الأسعار بعد الموافقة.';}catch{message.textContent='الأسعار المحفوظة مش متاحة.';}};
}
Object.assign(W,{plan,holeMap,setRates,prices});
})();
