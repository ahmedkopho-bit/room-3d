'use strict';
(()=>{const G=window.MihwarShopGeometry;if(!G)return;const S='http://www.w3.org/2000/svg';
 const node=(p,t,a={},text)=>{const n=document.createElementNS(S,t);for(const [k,v] of Object.entries(a))if(v!==null&&v!==undefined)n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;if(p)p.append(n);return n;};
 const opt={ROOM:['#b7b6aa','#e9ebe3',.35],OUTLINE:['#211f21','none',.40],SITE:['#796443','#f3e8d8',.35],CUT:['#2d574f','#e2ece6',.48],GUIDE:['#165a53','none',.4,'2 1'],HATCH:['#738e85','none',.16],HIDDEN:['#766961','none',.22,'1.8 1.3'],DIM:['#333434','none',.19]};
 const meta=[['company','الشركة'],['client','العميل'],['contractor','المقاول'],['consultant','الاستشاري'],['author','رسم'],['reviewer','مراجعة'],['projectNo','رقم المشروع'],['drawingNo','رقم اللوحة'],['revision','المراجعة'],['date','التاريخ'],['handover','التسليم']];
 const safeText=(x,n=65)=>String(x||'').replace(/[\x00-\x1f\u202a-\u202e]/g,' ').trim().slice(0,n);
 const sizes={a3:[420,297],a4:[297,210]};
 const line=(root,a,b,color,width,dash)=>node(root,'line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,'stroke-width':width,...(dash?{'stroke-dasharray':dash}:{})});
 const txt=(r,x,y,s,opts={})=>node(r,'text',{x,y,fill:'#251f21','font-size':3.1,'font-family':'DejaVu Sans, Arial, sans-serif','text-anchor':'end',direction:'ltr',...opts},s);
 const textMeasure=document.createElement('canvas').getContext('2d');
 function wrapText(text,width){const words=safeText(text,140).split(/\s+/u).filter(Boolean),parts=[];let row='';
  const fits=v=>textMeasure?textMeasure.measureText(v).width<=width:[...v].length<=Math.floor(width/1.4);
  for(const word of words){if(fits((row?row+' ':'')+word)){row+=(row?' ':'')+word;continue;}
   if(row){parts.push(row);row='';}if(fits(word)){row=word;continue;}
   for(const segment of [...word]){if(row&&!fits(row+segment)){parts.push(row);row='';}row+=segment;}
  }if(row)parts.push(row);return parts;
 }
 function header(svg,w,h,session,page,pageNo,n){const right=w-9;node(svg,'rect',{x:8,y:8,width:w-16,height:h-16,fill:'#fff',stroke:'#252321','stroke-width':.35});line(svg,[8,28],[right,28],'#c8cec7',.31);node(svg,'rect',{x:8,y:8,width:3,height:20,fill:'#36645a'});
  const title=safeText(page.title||page.views[0].title,50);txt(svg,right-5,16,title,{'font-size':5.1,'font-weight':700});txt(svg,right-5,22,safeText(session.title,75),{'font-size':3.5,fill:'#4a5954'});
  txt(svg,17,16,session.mode==='step'?'MIHWAR / STEP MESH REVIEW':'MIHWAR / SHOP DRAWING',{'font-size':4.0,'font-weight':700,'text-anchor':'start',fill:'#205b53'});txt(svg,17,22,String(pageNo).padStart(2,'0')+' / '+String(n).padStart(2,'0')+'    '+session.paper.toUpperCase(),{'text-anchor':'start',fill:'#4a5954'});
 }
 function block(svg,w,h,session,page,pageNo){const W=w<320?51:67,x=w-W-9,y=29,ending=h-9,th=9;
  line(svg,[x,y],[x,ending],'#9daaa1',.32);const logo=session.image?.logo;
  if(logo)node(svg,'image',{x:x+2,y:y+3,width:W-4,height:16,href:logo,preserveAspectRatio:'xMidYMid meet'});else txt(svg,w-12,y+11,'محور',{'font-size':5.3,'font-weight':'700',fill:'#245851'});
  const photo=session.image?.reference;if(photo){line(svg,[x,y+22],[w-9,y+22],'#bdd0c4',.25);node(svg,'image',{x:x+3,y:y+24,width:W-6,height:w<320?22:33,href:photo,preserveAspectRatio:'xMidYMid meet'});txt(svg,w-12,y+(w<320?49:61),'صورة مرجعية · غير مقيّسة',{'font-size':2.65});}
  let k=y+(photo?(w<320?54:66):25);const fieldH=(w<320&&photo)?7.3:th;
  for(const [key,name] of meta){const value=safeText(session.meta[key],w<320?24:35)||((key==='drawingNo')?'MW-'+String(pageNo).padStart(2,'0'):'—');line(svg,[x,k],[w-9,k],'#c8cec7',.22);txt(svg,w-12,k+2.8,name,{'font-size':2.45,fill:'#465450'});txt(svg,w-12,k+5.8,value,{'font-size':3.0,'font-weight':'600'});k+=fieldH;}
  line(svg,[x,k],[w-9,k],'#c8cec7',.22);txt(svg,w-12,k+3.6,'ملاحظات',{'font-size':2.75,fill:'#465450'});
  if(textMeasure)textMeasure.font='2.65px DejaVu Sans, Arial, sans-serif';
  const items=[...(page.notes||[]),...(session.meta.notes?[session.meta.notes]:[])],rows=items.flatMap(it=>wrapText(it,W-6)),start=k+8,capacity=Math.max(0,Math.ceil((ending-14-start)/3.8));
  rows.slice(0,capacity).forEach((v,i)=>txt(svg,w-12,start+i*3.8,i===capacity-1&&rows.length>capacity?'باقي الملاحظات مش ظاهرة هنا…':v,{'font-size':2.65}));
  txt(svg,w-12,ending-8,'للمراجعة · غير معتمد للتصنيع',{'font-size':2.8,'font-weight':700,fill:'#8b3b2c'});
  txt(svg,w-12,ending-4,session.mode==='step'?'إسقاط من شبكة STEP · القطاعات تقريبية':session.blocking?`${session.blocking} تنبيه هندسي يمنع اعتماد التصنيع`:'الأبعاد بالمليمتر · اطبع بالحجم الفعلي',{'font-size':2.55,fill:'#415650'});return x;
 }
 function triangle(svg,p,q,val,color){const vx=q[0]-p[0],vy=q[1]-p[1],L=Math.hypot(vx,vy);if(!L)return;const X=vx/L*val,Y=vy/L*val;node(svg,'polygon',{points:[p,[p[0]+X-Y*.45,p[1]+Y+X*.45],[p[0]+X+Y*.45,p[1]+Y-X*.45]].map(x=>x.join(',')).join(' '),fill:color});}
 function view(svg,v,zone,force){const {x,y,w,h}=zone,b=[...v.bounds];const grow=([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);};
  for(const i of v.items){if(i.type==='dim'){const a=G.dimLayout(i);if(a){grow(a.a1);grow(a.b1);}}else if(i.type==='line'||i.type==='callout'){grow(i.a);grow(i.b);}else if(i.type==='label')grow(i.at);else if(i.type==='poly'&&i.layer!=='HATCH')i.p.forEach(grow);}
  const s=G.scaleFor({...v,bounds:b},w,h,force),x0=x+(w-(b[2]-b[0])/s)/2,top=y+15+(h-19-(b[3]-b[1])/s)/2;
  const p=([x,y])=>[x0+(x-b[0])/s,top+(b[3]-y)/s];node(svg,'rect',{x,y,width:w,height:h,stroke:'#e0e6df','stroke-width':.22,fill:'none'});
  txt(svg,x+w-2.5,y+5.5,v.title,{'font-size':3.3,'font-weight':700,fill:'#1f554b'});txt(svg,x+2.5,y+5.5,'1 : '+s,{'text-anchor':'start','font-size':2.95,fill:'#344943'});
  // Scale bar: values are world millimetres; displayed length uses the exact sheet scale.
  if(w>=75){const n=s>30?1000:s>12?500:200,u=x+3.5,j=y+9.2;line(svg,[u,j],[u+n/s,j],'#30544d',.35);line(svg,[u,j-1],[u,j+1],'#30544d',.27);line(svg,[u+n/s,j-1],[u+n/s,j+1],'#30544d',.27);txt(svg,u+n/s+2,j+.65,n+' mm',{'text-anchor':'start','font-size':2.4,fill:'#344943'});}
  if(v.caption)txt(svg,x+w-2.5,y+h-2.5,v.caption,{'font-size':2.7,fill:'#344943'});
  const root=node(svg,'g',{'data-view':v.id,'data-scale':s});for(const i of v.items){const [col,fill,wt,dash]=opt[i.layer]||opt.OUTLINE;
   if(i.type==='line')line(root,p(i.a),p(i.b),col,wt,dash);
   if(i.type==='poly')node(root,'polygon',{points:i.p.map(z=>p(z).join(',')).join(' '),fill,stroke:col,'stroke-width':wt,'stroke-dasharray':dash});
   if(i.type==='callout'){const a=p(i.a),b=p(i.b);line(root,a,b,'#175a51',.31);const wide=String(i.text).length>4,ww=String(i.text).length*1.55+3;node(root,wide?'rect':'circle',wide?{x:b[0]-ww/2,y:b[1]-2.65,width:ww,height:5.3,rx:1.35,fill:'#fff',stroke:'#175a51','stroke-width':.36}:{cx:b[0],cy:b[1],r:2.9,fill:'#fff',stroke:'#175a51','stroke-width':.36});txt(root,b[0],b[1]+.95,i.text,{'font-size':2.65,'text-anchor':'middle','font-weight':700,fill:'#175a51'});}
   if(i.type==='label'){const a=p(i.at);txt(root,a[0],a[1],safeText(i.text,40),{'font-size':2.7,'text-anchor':'middle','font-weight':650,fill:i.layer==='GUIDE'?'#266459':'#251f21',stroke:'#fff','stroke-width':.45,'paint-order':'stroke'});}
   if(i.type==='dim'){const e=G.dimLayout(i);if(!e)continue;const a=p(e.a),b=p(e.b),A=p(e.a1),B=p(e.b1),vertical=Math.abs(A[1]-B[1])>Math.abs(A[0]-B[0]);line(root,a,A,col,.2);line(root,b,B,col,.2);line(root,A,B,col,.2);triangle(root,A,B,Math.min(2,Math.hypot(B[0]-A[0],B[1]-A[1])/4),col);triangle(root,B,A,Math.min(2,Math.hypot(B[0]-A[0],B[1]-A[1])/4),col);txt(root,(A[0]+B[0])/2+(vertical?2.5:0),(A[1]+B[1])/2-(vertical?0:1),i.text,{'font-size':2.8,'text-anchor':'middle',stroke:'#fff','stroke-width':.6,'paint-order':'stroke',direction:'ltr'});}
  }
  const notes=node(root,'g',{'data-review-pins':''});
  for(const [j,n] of (v.annotations||[]).entries()){
   const a=p(n.at),tip=[x+5.5,y+17+j*7.5],pen='#854532';
   line(notes,a,[tip[0]+3,tip[1]],pen,.27);node(notes,'circle',{cx:a[0],cy:a[1],r:.9,stroke:pen,'stroke-width':.33,fill:'#fff'});
   node(notes,'rect',{x:tip[0]-3,y:tip[1]-2.5,width:6,height:5,rx:1,fill:'#fff8ed',stroke:pen,'stroke-width':.28});
   txt(notes,tip[0],tip[1]+.9,n.tag,{'text-anchor':'middle','font-size':2.75,'font-weight':700,fill:pen});
  }
  return s;
 }
 function printDetails(svg,rows,x,y,w){
  const root=node(svg,'g',{'data-print-details':''}),pen='#854532';
  node(root,'rect',{x,y,width:w,height:29,fill:'#fff8ed',stroke:'#bd9587','stroke-width':.28});
  txt(root,x+w-3,y+5,'تفاصيل يدوية · للمراجعة فقط',{'font-size':3.1,'font-weight':700,fill:pen});
  if(textMeasure)textMeasure.font='3px DejaVu Sans, Arial, sans-serif';
  rows.forEach((n,i)=>{
   const top=y+11+i*8.5;txt(root,x+3,top,n.tag,{'text-anchor':'start','font-size':3.15,'font-weight':700,fill:pen});
   wrapText(n.label+' | '+n.text,w-16).forEach((line,j)=>txt(root,x+w-3,top+j*3.6,line,{'font-size':3}));
  });
 }
 function pageSvg(session,page,index){const [w,h]=sizes[session.paper]||sizes.a3,n=session.pages.length,svg=node(null,'svg',{xmlns:S,viewBox:`0 0 ${w} ${h}`,direction:'ltr',width:w+'mm',height:h+'mm',role:'img','aria-label':page.title||page.views[0].title});header(svg,w,h,session,page,index+1,n);const r=block(svg,w,h,session,page,index+1),x=12,y=32,W=r-x-4,H=h-y-14-(page.printDetails?.length?32:0);
  if(page.views.length===1)view(svg,page.views[0],{x,y,w:W,h:H},session.scale);
  else{const gap=3,col=(W-gap*2)/3,row=(H-gap)/2;page.views.forEach((v,i)=>view(svg,v,{x:x+i%3*(col+gap),y:y+Math.floor(i/3)*(row+gap),w:col,h:row},session.scale));}
  if(page.printDetails?.length)printDetails(svg,page.printDetails,x,y+H+3,W);
  return svg;
 }
 function image(file){if(!file)return Promise.resolve(null);if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('اختار صورة PNG أو JPEG أو WebP تحت 5 MiB.');return createImageBitmap(file).then(p=>{try{const w=Math.min(900,p.width),h=Math.round(p.height*w/p.width),k=document.createElement('canvas');if(p.width*p.height>24_000_000||h>1600)throw Error('أبعاد الصورة كبيرة.');k.width=w;k.height=h;k.getContext('2d').drawImage(p,0,0,w,h);return k.toDataURL('image/png');}finally{p.close();}});}
 function download(blob,name){const k=document.createElement('a'),u=URL.createObjectURL(blob);k.href=u;k.download=name;k.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
 async function png(session,page){const src=pageSvg(session,page,session.pages.indexOf(page));const blob=new Blob([new XMLSerializer().serializeToString(src)],{type:'image/svg+xml'});const u=URL.createObjectURL(blob);try{const img=new Image();img.src=u;await img.decode();const c=document.createElement('canvas');c.width=1920;c.height=Math.round(img.height*1920/img.width);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return await new Promise((yes,no)=>c.toBlob(v=>v?yes(v):no(Error('PNG غير متاح.'))));}finally{URL.revokeObjectURL(u);}}
 window.MihwarShopSheet=Object.freeze({pageSvg,meta,image,png,download,safeText});
})();
