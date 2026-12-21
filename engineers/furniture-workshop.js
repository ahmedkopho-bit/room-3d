(()=>{'use strict';
const rounded=n=>Math.round(n*100)/100;
const part=(name,kind,x0,y0,z0,dx,dy,dz,desc,band)=>({name,kind,x0:rounded(x0),y0:rounded(y0),z0:rounded(z0),dx:rounded(dx),dy:rounded(dy),dz:rounded(dz),...(desc?{desc}:{}),...(band?{band}:{})});
const fitsSheet=(a,b)=>Math.max(a,b)<=2420.005&&Math.min(a,b)<=1200.005;
function cuts(length,max){const n=Math.max(1,Math.ceil(length/max));return Array.from({length:n},(_,i)=>[length*i/n,length/n]);}
function split(p){
 const ordered=[['dx','x0'],['dy','y0'],['dz','z0']].sort(([a],[b])=>p[b]-p[a]);
 if(fitsSheet(p[ordered[0][0]],p[ordered[1][0]]))return [p];
 const [[a,x],[b,y]]=ordered;
 return cuts(p[a],2420).flatMap(([oa,da],i)=>cuts(p[b],1200).map(([ob,db],j)=>({...p,name:p.name+'_'+(i+1)+'_'+(j+1),[x]:rounded(p[x]+oa),[y]:rounded(p[y]+ob),[a]:rounded(da),[b]:rounded(db)})));
}
function cabinet(o,widths,shelvesByColumn){
 const {W,H,D,T,bk,cols,shelves,doors,gap,plinth}=o;
 if(D<80||D-bk-T<30||W-2*T-(cols-1)*T<150*cols||H-plinth-2*T<60)throw Error('راجع السماكة وعرض الأعمدة والمساحة داخل الدولاب.');
 const per=shelvesByColumn?.length?shelvesByColumn:Array(cols).fill(shelves);if(per.length!==cols||per.some(n=>!Number.isInteger(n)||n<0||n>12))throw Error('اكتب عدد أرفف كل عمود بالترتيب، من 0 إلى 12.');
 const net=W-(cols+1)*T;
 const ws=widths?.length?widths:Array(cols).fill(net/cols);
 if(ws.length!==cols||ws.some(v=>!Number.isFinite(v)||v<150)||Math.abs(ws.reduce((a,b)=>a+b,0)-net)>.11)throw Error('أدخل عرضًا صافيًا لكل عمود (150 مم على الأقل). مجموع العروض لازم يكون '+rounded(net)+' مم.');
 const x0=-W/2,z0=-D/2,parts=[];
 const add=(...args)=>parts.push(...split(part(...args)));
 const levels=H-plinth>2420?[plinth,plinth+(H-plinth)*.78,H]:[plinth,H];
 for(const [j,base] of levels.slice(0,-1).entries()){
  const end=levels[j+1],h=end-base,tag=levels.length>2?'_'+(j+1):'';
  add('Side_Left'+tag,'carcass',x0,base,z0,T,h,D);
  add('Side_Right'+tag,'carcass',x0+W-T,base,z0,T,h,D);
  let left=x0+T;
  for(let i=0;i<cols;i++){
   const w=ws[i],column=i+1,suf='_'+column+tag;
   add('Top'+suf,'carcass',left,end-T,z0,w,T,D,'سقف العمود');
   add('Bottom'+suf,'carcass',left,base,z0,w,T,D,'قاعدة العمود');
   if(i<cols-1)add('Divider'+suf,'carcass',left+w,base,z0,T,h,D,'قاطع عمودي');
   add('Back'+suf,'back',left,base+T,z0,w,h-2*T,bk,'ظهر العمود','None');
   if(j===0){
    for(let k=1;k<=per[i];k++)add('Shelf'+suf+'_'+k,'carcass',left,base+T+(h-2*T-T)*k/(per[i]+1),z0+bk,w,T,D-bk-18,'رف');
    if(plinth>0)add('Plinth'+suf,'carcass',left,0,z0+D-40,w,plinth,T,'نعلة · الارتفاع الصافي');
   }
   for(let k=0;k<doors;k++){
    const dw=(w+T)/doors-gap;
    if(dw<=0||h<=2*gap)throw Error('فراغ الأبواب أكبر من عرض أو ارتفاع الواجهة.');
    add('Door'+suf+'_'+k,'door',left-T/2+gap/2+k*(dw+gap),base+gap,z0+D,dw,h-2*gap,T,'ضلفة العمود');
   }
   left+=w+T;
  }
 }
 if(parts.length>400)throw Error('عدد القطع تعدّى 400؛ قلل عدد الأرفف أو الأعمدة.');
 return {parts,review:levels.length>2||W>2420};
}
const defaults=Object.freeze({leaves:3,overlap:28,direction:'left',rod1:1320,rod2:2150,topRod:2120,sideWall:'return',rightBay:330,glass:6,frame:32,drawerClear:12.5,panelWidth:180,panelHeight:1700,panelMaterial:'mdf'});
function config(raw={}){
 const c={...defaults,...raw};
 const fields={leaves:[2,5],overlap:[10,80],rod1:[1020,1343],rod2:[1850,2261],topRod:[650,2350],rightBay:[220,480],glass:[4,12],frame:[24,55],drawerClear:[7,15],panelWidth:[80,300],panelHeight:[300,2400]};
 for(const [k,[min,max]] of Object.entries(fields))if(typeof c[k]!=='number'||!Number.isFinite(c[k])||c[k]<min||c[k]>max||(k==='leaves'&&!Number.isInteger(c[k])))throw Error('راجع قيم الضلف والمجاري والشماعات.');
 if(!['left','right'].includes(c.direction)||!['return','main'].includes(c.sideWall)||!['mdf','wood','pvc'].includes(c.panelMaterial))throw Error('راجع اتجاه الضلف ومكان الأرفف.');
 return Object.fromEntries([...Object.keys(fields),'direction','sideWall','panelMaterial'].map(k=>[k,c[k]]));
}
function dressing(raw){
 const c=config(raw),parts=[], W=3400,H=2550,D=560,ret=2120,T=18,wardH=2280;
 const add=(...args)=>{const p=part(...args);parts.push(...(/^SlideTrack_/.test(p.name)?[p]:split(p)));};
 const back=-280;
 const box=(key,desc,x,y,z,w,h,d,mat='carcass')=>add(key,mat,x,y,z,w,h,d,desc,mat==='back'?'None':undefined);
 const returnBox=(key,desc,along,y,inset,w,h,d,mat='carcass')=>box(key,desc,1700-inset-d,y,back+along,d,h,w,mat);
 let left=-1700;
 [875,950,875].forEach((w,i)=>{
  const key='LPanel_'+(i+1),iw=w-2*T;
  box(key+'_SideA','جنب وحدة '+(i+1),left,0,back,T,wardH,D);
  box(key+'_SideB','جنب وحدة '+(i+1),left+w-T,0,back,T,wardH,D);
  box(key+'_Bottom','قاعدة وحدة '+(i+1),left+T,0,back,iw,T,D);
  box(key+'_Top','سقف وحدة '+(i+1),left+T,wardH-T,back,iw,T,D);
  box(key+'_Back','ظهر وحدة '+(i+1),left+T,T,back,iw,wardH-2*T,8,'back');
  box(key+'_Ceiling','سدة علوية تجريبية · مراجعة تثبيت',left,2280,back+D-T,w,270,T);
  if(i===0){
   box('Shelf_L_Hanging1','رف فاصل · مثال لمنطقتي تعليق',left+T,1328,back+8,iw,T,D-75);
   box('Shelf_L_Hanging2','رف أعلى منطقة التعليق الثانية',left+T,2166,back+8,iw,T,D-75);
   box('Shelf_L_DrawerTop','رف أعلى مساحة أدراج تجريبية',left+T,448,back+8,iw,T,D-75);
   box('HangingRod_1','شماعة · طول تقديري',left+T+20,c.rod1,back+300,iw-40,25,25);
   box('HangingRod_2','شماعة · طول تقديري',left+T+20,c.rod2,back+300,iw-40,25,25);
   const drawer=(j,k)=>{
    const y=20+k*205,x=left+T+j*408+6,fw=390,fh=190,dep=445,bw=fw-2*c.drawerClear;
    box('InnerDrawerFront_'+j+'_'+k,'واجهة درج داخلية تجريبية',x,y,back+500,fw,fh,T);
    const bx=x+c.drawerClear,bz=back+500-dep;
    box('InnerDrawerSideA_'+j+'_'+k,'جانب صندوق درج',bx,y,bz,T,140,dep);
    box('InnerDrawerSideB_'+j+'_'+k,'جانب صندوق درج',bx+bw-T,y,bz,T,140,dep);
    box('InnerDrawerBack_'+j+'_'+k,'ظهر صندوق درج',bx+T,y,bz,bw-2*T,140,T);
    box('InnerDrawerFrontBox_'+j+'_'+k,'صندوق درج · أمامي',bx+T,y,bz+dep-T,bw-2*T,140,T);
    box('InnerDrawerBottom_'+j+'_'+k,'قاع صندوق درج',bx+T,y+4,bz+T,bw-2*T,8,dep-2*T);
    for(let s=0;s<2;s++)box('Runner_L_'+j+'_'+k+'_'+s,'مجرى درج · مقاس تجريبي',s?bx+bw:x,y+30,bz,c.drawerClear,35,dep);
   };
   for(let j=0;j<2;j++)for(let k=0;k<2;k++)drawer(j,k);
  }
  if(i===1)box('HangingRod_3','شماعة · طول تقديري',left+T+20,c.topRod,back+300,iw-40,25,25);
  if(i===2){
   // This example uses independently editable open shelf bays.
   parts.splice(parts.findIndex(p=>p.name===key+'_SideA'),1);
   parts.splice(parts.findIndex(p=>p.name===key+'_SideB'),1);
   box('Divider_L_Shelf','قاطع وسط · 18 مم',left+428.5,18,back+8,18,2244,D-45);
   for(let j=0;j<2;j++)for(let k=1;k<=6;k++)box('Shelf_L_'+j+'_'+k,'رف مثال داخلي',left+446.5*j,305*k,back+8,428.5,T,D-60);
  }
  left+=w;
 });
 for(let j=0;j<2;j++)for(let k=0;k<6;k++)(c.sideWall==='return'?returnBox:box)('Shelf_L_Side_'+j+'_'+k,'رف جانبي تجريبي',c.sideWall==='return'?j*280:left+j*280,140+340*k,c.sideWall==='return'?0:back,280,T,375);
 const front=back+D-24,trackW=2700,leafW=(trackW+c.overlap*(c.leaves-1))/c.leaves,leafH=2216,base=32;
 for(const y of [0,wardH-30])for(let j=0;j<2;j++)box('SlideTrack_'+y+'_'+j,'مسار مفرد للجرار · طول تقريبي',-1700,y,front+18*j,trackW,25,13);
 for(let j=0;j<c.leaves;j++){
  const x=-1700+j*(leafW-c.overlap), z=front+(j%2)*18,F=c.frame,id=j+1;
  box('GlassPane_'+id,'زجاج · المقاس الصافي التجريبي',x+F,base+F,z,leafW-2*F,leafH-2*F,c.glass);
  box('SlideFrame_'+id+'_A','إطار جرار · قائم',x,base,z,F,leafH,12);
  box('SlideFrame_'+id+'_B','إطار جرار · قائم',x+leafW-F,base,z,F,leafH,12);
  box('SlideFrame_'+id+'_C','إطار جرار · عارض',x+F,base,z,leafW-2*F,F,12);
  box('SlideFrame_'+id+'_D','إطار جرار · عارض',x+F,base+leafH-F,z,leafW-2*F,F,12);
  for(const t of [0,1])box('SlideWheel_'+id+'_'+t,'عجلة ضلفة جرارة · نموذج بصري',x+F+t*(leafW-2*F-20),25,z,20,12,12);
 }
 const desk=595,work=returnBox;
 work('DeskTop','سطح مكتب مثال',desk,742,0,1400,T,545);
 for(const p of [0,344,1400-c.rightBay,1382])work('DeskPanel_'+p,'جانب أو قاطع مكتب',desk+p,0,0,T,742,545);
 for(let j=0;j<3;j++){
  const y=60+j*200;work('DeskDrawerFront_'+j,'واجهة درج المكتب',desk+3,y,527,355,188,T);
  for(const side of [0,1])work('DeskDrawerSide_'+j+'_'+side,'جنب صندوق درج المكتب',desk+34+side*275,y,70,T,140,445);
  for(const face of [0,1])work('DeskDrawerBox_'+j+'_'+face,'عارضة صندوق درج المكتب',desk+52,y,70+face*427,257,140,T);
  work('DeskDrawerBottom_'+j,'قاع صندوق درج المكتب',desk+52,y+9,88,257,8,409);
  for(const side of [0,1])work('Runner_Desk_'+j+'_'+side,'مجرى درج مكتب · للمراجعة',desk+20+side*305,y+20,70,c.drawerClear,35,445);
 }
 const upper=desk+90,y=1330;
 for(const a of [0,1182])work('UpperSide_'+a,'جنب وحدة علوية',upper+a,y,0,T,750,310);
 for(const a of [0,275,732])work('UpperPanel_'+a,'رف، قاعدة أو سقف الوحدة العلوية',upper+T,y+a,0,1164,T,310);
 work('UpperDivider','قاطع الجزء السفلي للمثال',upper+T+760,y+T,0,T,257,310);
 for(let j=0;j<3;j++)work('UpperDoor_'+(j+1),'ضلفة علوية تجريبية',upper+3+j*399,y+3,310,396,744,T,'door');
 const finishes={mdf:'MDF',wood:'خشب',pvc:'PVC'};box('FlutedPanel_1','لوح مضلع · '+finishes[c.panelMaterial],1060,0,c.sideWall==='main'?back+430:back+185,c.panelWidth,c.panelHeight,T);
 return {parts, options:{W,H,D,T,bk:8,cols:3,shelves:6,doors:0,gap:3,plinth:0},layout:{type:'dressing-l-v1',...c},ret};
}
const example=Object.freeze({wall:3400,returnWall:2120,height:2550,depth:560,glazedSpan:2700});
const layoutTypes=['dressing-l-v1','dressing-l-reference-v1'];
const footprintTypes=['closed','open','wardrobe','desk','upper','fluted'];
const inRange=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&min<=n&&n<=max;
function readLayout(x,o){
 if(!x||!layoutTypes.includes(x.type))throw Error('إصدار نموذج الدريسنج غير مدعوم.');
 if(x.type==='dressing-l-v1')return {type:x.type,...config(x)};
 const {side,returnWall,returnRun,leaves,overlap,direction,trackSpan,footprints}=x;
 if(!['left','right'].includes(side)||!['left','right'].includes(direction)||!inRange(returnWall,500,6000)||!inRange(returnRun,500,returnWall)||!Number.isInteger(leaves)||!inRange(leaves,2,5)||!inRange(overlap,10,80)||!inRange(trackSpan,300,o.W)||!Array.isArray(footprints)||footprints.length<2||footprints.length>18)throw Error('مقاسات ملف الدريسنج المرجعي غير صالحة.');
 const points=footprints.map(({type,x,z,w,d,value})=>{if(!footprintTypes.includes(type)||!inRange(x,-o.W/2,o.W/2)||!inRange(z,-o.D/2,returnRun-o.D/2)||!inRange(w,1,o.W)||!inRange(d,1,returnRun)||x+w>o.W/2+.02||z+d>returnRun-o.D/2+.02||!inRange(value,1,8000))throw Error('عنصر خارج مسقط المرجع.');return {type,x,z,w,d,value};});
 return {type:x.type,side,returnWall,returnRun,leaves,overlap,direction,trackSpan,footprints:points};
}
const families={GlassPane:'glass',SlideFrame:'frame',SlideTrack:'track',SlideWheel:'wheel',HangingRod:'rod',Runner:'runner',FlutedPanel:'fluted'};
const specialty=p=>families[p.name.split('_',1)[0]]||null;
function moveOK(p,from,parts,o,layout){
 const model=layout?{left:-o.W/2,right:o.W/2,bottom:0,top:o.H,back:-o.D/2,front:(layout.returnRun||example.returnWall)-o.D/2}:{left:-o.W/2,right:o.W/2,bottom:0,top:o.H,back:-o.D/2,front:o.D/2+o.T};
 for(const [v,d,min,max] of [['x0','dx','left','right'],['y0','dy','bottom','top'],['z0','dz','back','front']])if(p[v]<model[min]-.06||p[v]+p[d]>model[max]+.06)return false;
 const overlap=(p,q)=>[['x0','dx'],['y0','dy'],['z0','dz']].reduce((volume,[a,b])=>volume*Math.max(0,Math.min(p[a]+p[b],q[a]+q[b])-Math.max(p[a],q[a])-.06),1);
 return !parts.some(q=>q.id!==p.id&&overlap(p,q)>overlap(from,q)+0.01);
}
const labels={glass:['زجاج','م²','t5glassCost'],frame:['إطار','م','t5frameCost'],track:['مسار جرار مفرد','م','t5trackCost'],wheel:['عجلات الجرار','قطعة','t5wheelCost'],rod:['شماعات','م','t5rodCost'],runner:['مجاري الأدراج','زوج','t5runnerCost'],fluted:['لوح مضلع','م²','t5flutedCost']};
function materials(parts){
 const out={};for(const p of parts){const type=specialty(p);if(!type)continue;
  const [m,a]=[p.dx,p.dy,p.dz].sort((a,b)=>b-a);let qty=type==='glass'||type==='fluted'?m*a/1e6:type==='wheel'?1:type==='runner'?.5:m/1000;
  // Profile lengths and board usage are kept separate.
  out[type]=(out[type]||0)+qty;
 }
 return Object.entries(out).map(([type,qty])=>({type,qty,label:labels[type][0],unit:labels[type][1],input:labels[type][2]}));
}
window.MihwarFurnitureWorkshop={rounded,fitsSheet,cabinet,dressing,example,defaults,config,readLayout,specialty,moveOK,materials,labels};
})();
