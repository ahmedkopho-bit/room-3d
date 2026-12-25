/* Local exchange format and measured-only design references shared by Survey, Kitchen and Foundation. */
((host)=>{'use strict';
 const E=1e-7, format='step-tool-survey-v1', MAX=160000;
 const labels={door:'فتحة باب',window:'فتحة شباك',socket:'فيشة',ac:'تكييف',gypsum:'جبس ساقط',skirting:'نعلة / وزرة',column:'عمود',plumbing:'سباكة',obstacle:'عائق',none:'بدون كهرباء (مسجّل)'};
 const colors={door:'#a65c14',window:'#206c95',socket:'#7e378a',ac:'#13727c',gypsum:'#6544af',skirting:'#356737',column:'#694b31',plumbing:'#21668c',obstacle:'#924362',none:'#394c46'};
 const offsetKinds=new Set(['column','plumbing','obstacle']);
 const range=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b,fail=s=>{throw Error(s);};
 const xy=(x,y)=>({x,y}),orient=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const on=(a,b,c)=>Math.abs(orient(a,b,c))<E&&c.x>=Math.min(a.x,b.x)-E&&c.x<=Math.max(a.x,b.x)+E&&c.y>=Math.min(a.y,b.y)-E&&c.y<=Math.max(a.y,b.y)+E;
 const cross=(a,b,c,d)=>{const p=orient(a,b,c),q=orient(a,b,d),r=orient(c,d,a),s=orient(c,d,b);return (p>E&&q< -E||q>E&&p< -E)&&(r>E&&s< -E||s>E&&r< -E)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);};
 function contains(p,q){let inside=false;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(on(a,b,q))return true;if((a.y>q.y)!==(b.y>q.y)&&q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
 function clip(a,b,x0,y0,x1,y1,margin=0,strict=false){
  let lo=0,hi=1;
  for(const [k,min,max] of [['x',x0+margin,x1-margin],['y',y0+margin,y1-margin]]){
   if(min>max)return 0;const d=b[k]-a[k];
   if(Math.abs(d)<E){if(strict?a[k]<=min||a[k]>=max:a[k]<min||a[k]>max)return 0;continue;}
   const u=(min-a[k])/d,v=(max-a[k])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(hi<=lo)return 0;
  }
  return hi-lo;
 }
 function extent(p){return {W:Math.max(...p.map(q=>q.x))-Math.min(...p.map(q=>q.x)),L:Math.max(...p.map(q=>q.y))-Math.min(...p.map(q=>q.y))};}
 function walls(p){const sign=Math.sign(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a.x*b.y-b.x*a.y;},0));return p.map((a,i)=>{const b=p[(i+1)%p.length],len=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,nx=-uy*sign,ny=ux*sign;return {a,b,len,ux,uy,nx,ny,at:(u,d=0)=>xy(a.x+u*ux+d*nx,a.y+u*uy+d*ny)};});}
 const axisAligned=p=>p.every((a,i)=>a.x===p[(i+1)%p.length].x||a.y===p[(i+1)%p.length].y);
 const own=(m,k)=>Object.hasOwn(m,k);
 function read(j,{allowParked=false}={}){
  if(!allowParked&&j?.mihwarEditor?.parked?.length)fail('رفع المقاس فيه عناصر محتفظ بها بلا موقع. افتحه في رفع المقاسات واربطها قبل نقله للتصميم.');
  if(!j||![format,'step-tool-site-v1'].includes(j.format)||!j.room||!Array.isArray(j.room.p)||!Array.isArray(j.features)||j.features.length>48)fail('ده مش ملف رفع مقاس صالح من محور.');
  const p=j.room.p.map(q=>xy(q?.x,q?.y)),h=j.room.h;
  if(p.length<3||p.length>24||p.some(q=>!range(q.x,-12000,12000)||!range(q.y,-12000,12000))||!range(h,1800,4000))fail('إحداثيات أو ارتفاع رفع المقاس خارج النطاق.');
  const {W,L}=extent(p),n=p.length;
  if(!range(W,1000,12000)||!range(L,1000,12000)||new Set(p.map(q=>`${q.x},${q.y}`)).size!==n)fail('أبعاد حدود البلان أو ترتيب الزوايا غير صالح.');
  let twice=0;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];twice+=a.x*b.y-b.x*a.y;if(Math.abs(orient(a,b,p[(i+2)%n]))<E)fail('فيه زوايا متتالية على نفس الخط.');for(let k=i+2;k<n;k++)if(!(i===0&&k===n-1)&&cross(a,b,p[k],p[(k+1)%n]))fail('فيه حيطات متقاطعة في ملف رفع المقاس.');}
  if(Math.abs(twice)<500000)fail('مساحة رفع المقاس صغيرة جدًا.');
  const rect=n===4&&p[0].x===0&&p[0].y===0&&p[1].x===W&&p[1].y===0&&p[2].x===W&&p[2].y===L&&p[3].x===0&&p[3].y===L,orth=axisAligned(p);
  const mode=j.format===format?j.room.mode:rect?'rect':orth?'jog':'custom';
  if(!['rect','jog','custom'].includes(mode)||mode==='rect'&&!rect||mode==='jog'&&!orth)fail('شكل البلان المحدد في ملف رفع المقاس غير صالح.');
  const ws=walls(p),features=[];
  for(const [i,r] of j.features.entries()){
   const bad=()=>fail(`راجع تفاصيل سجل الموقع S${i+1} في ملف رفع المقاس.`);
   if(!r||!own(labels,r.t)||!Number.isInteger(r.wall)||r.wall<0||r.wall>=n)bad();
   const {t,wall,offset,width,depth,bottom,height}=r,inset=r.inset??0,prev=features.filter(x=>x.wall===wall),w=ws[wall];
   if(t==='none'){if(prev.some(x=>x.t==='none'||x.t==='socket'))bad();features.push({t,wall});continue;}
   if(t==='socket'&&prev.some(x=>x.t==='none'))bad();
   const opening=t==='door'||t==='window';if(!range(inset,0,24000)||!offsetKinds.has(t)&&inset!==0)bad();
   if(!range(offset,0,w.len)||!range(width,Number.MIN_VALUE,w.len+E-offset)||!range(depth,Number.MIN_VALUE,25000)||!range(bottom,0,h)||opening&&depth!==1||['door','skirting'].includes(t)&&bottom!==0)bad();
   if(t==='gypsum'?bottom>=h:!range(height,Number.MIN_VALUE,h+E-bottom))bad();
   const box=[w.at(offset,inset),w.at(offset+width,inset),w.at(offset+width,inset+depth),w.at(offset,inset+depth)];
   const local=q=>xy((q.x-w.a.x)*w.ux+(q.y-w.a.y)*w.uy-offset,(q.x-w.a.x)*w.nx+(q.y-w.a.y)*w.ny);
   const polygon=p.map(local);
   if(!box.every(q=>contains(p,q))||polygon.some((a,k)=>clip(a,polygon[(k+1)%n],0,inset,width,inset+depth,E,true)>0))bad();
   features.push(t==='gypsum'?{t,wall,offset,width,depth,bottom}:{t,wall,offset,width,depth,bottom,height,...(offsetKinds.has(t)?{inset}:{})});
  }
  return {format,room:{p,h,mode},features};
 }
 async function file(f){if(!f||f.size>MAX)fail('ملف رفع المقاس أكبر من المسموح (160 كيلوبايت).');try{return read(JSON.parse(await f.text()));}catch(e){if(e instanceof SyntaxError)fail('ملف رفع المقاس مش JSON صالح.');throw e;}}
 function marks(s){
  if(!s)return [];const w=walls(s.room.p);
  return s.features.map((r,i)=>{
   const id='S'+(i+1),meta={...r,id,label:labels[r.t],color:colors[r.t]};if(r.t==='none')return meta;
   const a=w[r.wall],top=r.t==='gypsum'?s.room.h:r.bottom+r.height,opening=['door','window'].includes(r.t);
   const inset=r.inset||0,p=[a.at(r.offset,inset),a.at(r.offset+r.width,inset),...(!opening?[a.at(r.offset+r.width,inset+r.depth),a.at(r.offset,inset+r.depth)]:[])];return {...meta,p,top,opening};
  });
 }
 function sat(poly,box){const {x0,y0,x1,y1}=box,rect=[xy(x0,y0),xy(x1,y0),xy(x1,y1),xy(x0,y1)],axes=[xy(1,0),xy(0,1)];
  for(let i=0;i<2;i++){const a=poly[i],b=poly[i+1],l=Math.hypot(b.x-a.x,b.y-a.y);if(l<E)return false;axes.push(xy((a.y-b.y)/l,(b.x-a.x)/l));}
  return axes.every(({x,y})=>{const P=poly.map(q=>q.x*x+q.y*y),Q=rect.map(q=>q.x*x+q.y*y);return Math.min(Math.max(...P),Math.max(...Q))-Math.max(Math.min(...P),Math.min(...Q))>E;});
 }
 function hits(markList,b){return markList.filter(m=>m.p&&Math.min(m.top,b.z1)-Math.max(m.bottom,b.z0)>E&&(m.opening?clip(m.p[0],m.p[1],b.x0-E,b.y0-E,b.x1+E,b.y1+E)*m.width>4*E:sat(m.p,b)));}
 function warn(m){return `${m.id} · حيطة ${m.wall+1} · ${m.opening?'حد الوحدة على جزء من':'حدود الوحدة تتداخل مع'} ${m.label}`;}
 const matches=(s,p,h)=>s?.room.h===h&&JSON.stringify(s.room.p)===JSON.stringify(p);
 // A document dialog works inside the engineer iframe without granting browser modal privileges.
 let activeApproval;
 function approve(message){
  if(activeApproval)activeApproval.close('cancel');
  return new Promise(resolve=>{
   const box=document.createElement('dialog'),p=document.createElement('p'),yes=document.createElement('button'),no=document.createElement('button');
   box.className='mihwar-site-approve';box.lang='ar';box.dir='rtl';box.setAttribute('aria-label','تأكيد تبديل البلان');box.style.cssText='max-width:min(470px,90%);padding:18px;border:1px solid #907c62;border-radius:12px;background:#fffaf3;color:#30291c';
   p.textContent=message;yes.textContent='كمّل';yes.dataset.siteApproval='yes';no.textContent='إلغاء';no.dataset.siteApproval='no';no.style.marginInlineStart='8px';
   yes.type=no.type='button';no.autofocus=true;yes.onclick=()=>box.close('yes');no.onclick=()=>box.close('cancel');box.append(p,yes,no);document.body.append(box);activeApproval=box;
   const finish=ok=>{if(activeApproval===box)activeApproval=null;box.remove();resolve(ok);};
   box.addEventListener('close',()=>finish(box.returnValue==='yes'),{once:true});try{box.showModal();no.focus();}catch{finish(false);}
  });
 }
 host.MihwarSite=Object.freeze({read,file,marks,hits,warn,matches,extent,axisAligned,approve});
})(globalThis);
