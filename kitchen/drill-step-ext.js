(()=>{'use strict';
 const D=window.KitchenDrill,A=window.KitchenDrillAuto,E=window.KitchenStepDrillingEvidence, revision='ahmed-step-k3-r2',legacy='ahmed-step-k3-r1';
 const fmt=x=>Number(x.toFixed(4)),eps=.002,near=(x,y)=>Math.abs(x-y)<=eps;
 const supported=id=>/^K3C(?:B[1456]|U[1-9])$/.test(id||''),defaults=Object.freeze({revision});
 const shapeBad=p=>!p||p.yaw!==0||p.poly||p.hole||p.holes?.length||p.round?.length||p.drill?.length;
 const kind=(id,p)=>({id,name:p?.name?.split(' · ')[1]||id,p,ops:[],notes:[],paired:false,state:'pending',blocked:true});
 function check(cfg){if(!cfg||![revision,legacy].includes(cfg.revision))throw Error('مراجعة التخريم من STEP غير معروفة.');return {revision:cfg.revision};}
 function anchor(x,old,next,thin){if(thin&&Math.abs(x-old/2)<=.501)return fmt(next/2);if(x>old/2)return fmt(next-(old-x));return fmt(x);}
 function op(p,src,r,label,join,nearAxis=-1){
  const Dp=D.dims(p,r.face), f=D.dims({size:src.size},r.face), t=Math.min(...src.size),thin=k=>t<=18&&near(src.size[k],t);
  const u=Dp.u===nearAxis?r.u:anchor(r.u,f.w,Dp.w,thin(f.u)),v=Dp.v===nearAxis?r.v:anchor(r.v,f.l,Dp.l,thin(f.v));
  const depth=label==='CAM EDGE PASSAGE'?null:r.depth,rad=r.dia/2;
  if(Dp.w<rad*2+.5||Dp.l<rad*2+.5||u-rad<.25-eps||u+rad>Dp.w-.25+eps||v-rad<.25-eps||v+rad>Dp.l-.25+eps||(depth!==null&&depth>Dp.t-.25+eps))throw Error('مركز أو عمق خارج حدود اللوح الحالي.');
  return {side:r.face,u,v,diam:r.dia,depth,label,source:'STEP'+src.solid,pair:join};
 }
 const rawWorld=(p,r)=>D.point(p,r).map((x,k)=>fmt(x+p.at[k]));
 function overlap(existing,ops){const L=[...existing,...ops];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a.side===b.side&&Math.hypot(a.u-b.u,a.v-b.v)<(a.diam+b.diam)/2+.005)throw Error('تعارض مراكز التخريم على نفس الوجه.');}}
 function plan(m,def,cfg){
  cfg=check(cfg);const upgraded=cfg.revision===revision;const manifest=(m.kitchenPrivateProfile?.step||E)?.units?.[def.id];if(!manifest)return def.parts.map(p=>({...kind(p.id,p),notes:['افتح ملف مشروع مطبخ ٣ الخاص اللي فيه مرجع التخريم.']}));const ix=new Map(def.parts.map(p=>[p.id,kind(p.id,p)]));
  for(const [id,q] of ix){const f=manifest.parts[id];if(!f){q.notes.push('القطعة خارج ربط STEP المؤكد أو شكلها مختلف.');continue;}
   q.name=q.p.name.split(' · ')[1]||q.p.name;q.notes.push('مرجع STEP '+f.solid+'.');
   if(!f.count){q.state='no-bores';q.notes.push('لا توجد أسطح تخريم أسطوانية في الجزء الأصلي. نوع الوصلة الحالية لا يُفترض من ده.');}
  }
  const alignIds={K3CU2:{parts:['R46P1','R46P2'],sides:['R47P1','R47P2']},K3CU8:{parts:['R73P1','R73P2'],sides:['R74P1','R74P2']},K3CU5:{parts:['R59P1'],sides:['R60P1','R60P2'],flushTop:true}}[def.id];
  const proposals=new Map(), nearGap=.501;
  if(upgraded&&alignIds){const [left,right]=alignIds.sides.map(k=>ix.get(k)?.p);if(!shapeBad(left)&&!shapeBad(right)&&left.size[0]===18&&right.size[0]===18){const L=left.at[0]+left.size[0],H=right.at[0];
    for(const id of alignIds.parts){const p=ix.get(id)?.p;if(shapeBad(p)||p.size[2]!==18)continue;
      const clearance=H-L-p.size[0],desired=fmt(L+clearance/2),change=desired-p.at[0];
      if(clearance<-.002||clearance>1.002||Math.abs(change)>2.001)continue;
      let y=p.at[2];if(alignIds.flushTop){const a=left.at[2]+left.size[2],b=right.at[2]+right.size[2];if(!near(a,b)||Math.abs(a-p.at[2]-p.size[2])>18.001)continue;y=a-p.size[2];}
      const v={...p,at:[desired,p.at[1],y]};proposals.set(id,{v,change,clearance});ix.get(id).notes.push('محاذاة مراجعة محسوبة بين الجنبين: '+fmt(change)+' مم في العرض'+(alignIds.flushTop?' و'+fmt(y-p.at[2])+' في الارتفاع لوش القرصة مع نهاية الجنبين حسب STEP':'')+'؛ خلوص '+fmt(clearance/2)+' عند كل طرف. المقاسات والملف الأصلي لم يتغيروا.');
    }
  }}
  function alignmentContact(P,Q,pid,qid){const exact=A.contact(P,Q);if(exact)return exact;
   const moveId=proposals.has(pid)?pid:proposals.has(qid)?qid:null;if(!moveId)return null;
   const p=moveId===pid?P:Q,q=moveId===pid?Q:P,ph=Number(q.at[0]>p.at[0]),delta=ph?q.at[0]-(p.at[0]+p.size[0]):p.at[0]-(q.at[0]+q.size[0]);
   if(delta<-.002||delta>nearGap)return null;
   const from=p.at.map((v,i)=>Math.max(v,q.at[i])),to=p.at.map((v,i)=>Math.min(v+p.size[i],q.at[i]+q.size[i]));if(to[1]-from[1]<=.5||to[2]-from[2]<=.5)return null;
   const f=ph?['right','left']:['left','right'];return {axis:0,faces:moveId===pid?f:f.reverse(),from,to,nominal:true};
  }
  const fixedDatum=id=>upgraded&&def.id==='K3CB4'&&id==='R26P1'?2:-1;
  function evaluate(j){
   const [a,b]=j.parts, P=proposals.get(a)?.v||ix.get(a)?.p,Q=proposals.get(b)?.v||ix.get(b)?.p;
   const P0=manifest.parts[a],Q0=manifest.parts[b],A0=[P,Q],R0=[P0,Q0];
   if(shapeBad(P)||shapeBad(Q))throw Error('لوح غير موجود، غير مستطيل، مدوّر أو عليه تخريم سابق.');
   const touch=alignmentContact(P,Q,a,b);if(!touch)throw Error('سطحا الوصلة مش متلامسين في النموذج الحالي.');
   const out=Object.fromEntries(j.parts.map(k=>[k,[]])),join=a+'-'+b;
   for(const ps of j.pairs){
    const from=ps.map((k,i)=>R0[i].rows[k-1]);const holes=from.map((r,i)=>{
     if(r.face!==touch.faces[i])throw Error('وجه الدخول في STEP لا يطابق التلامس الحالي.');
     const depth=r.observedExtent&&j.extras.some(([pid,h])=>{
      if(pid!==j.parts[i])return false;const k=R0[i].rows[h-1],X=D.point({size:R0[i].size}, {side:r.face,u:r.u,v:r.v}),Y=D.point({size:R0[i].size},{side:k.face,u:k.u,v:k.v});const x=D.dims({size:R0[i].size},r.face).n,y=D.dims({size:R0[i].size},k.face).n;
      return x!==y&&near(X[3-x-y],Y[3-x-y]);
     });return op(A0[i],R0[i],r,depth?'CAM EDGE PASSAGE':'MATCHED JOINT BORE',join,fixedDatum(j.parts[i]));
    });
    if(upgraded&&def.id==='K3CU5'&&m.workshopStockFit24==='K3CU5'){
     const k=j.parts.findIndex(id=>/^R60P[12]$/.test(id)),c=1-k,s=A0[k],panel=A0[c],sz=R0[k],pp=R0[c],hSide=holes[k],hPanel=holes[c];if(k<0||s.size.join()!=='18,330,360'||!['0,0,18','582,0,18'].includes(s.at.join())||sz.size.join()!=='17,330,373'||pp.size[2]!==17||panel.size[2]!==18||holes.some(h=>h.diam!==8))throw Error('U5 alternate stock datum not recognised.');
     if(panel.id==='R59P2'&&panel.size.join()==='600,330,18'&&panel.at.join()==='0,0,0'&&touch.axis===2&&hPanel.side==='top'&&hSide.side==='bottom'&&[8,9].includes(from[k].u)&&[8,592].includes(from[c].u)){
      hSide.u=9;hPanel.u=s.at[0]+9;
     }else if(panel.id==='R59P1'&&panel.size.join()==='564,330,18'&&panel.at.join()==='18,0,360'&&touch.axis===0&&from[k].v===365&&from[c].v===9){
      hPanel.v=9;hSide.v=panel.at[2]+9-s.at[2];
     }else throw Error('U5 matched contact face changed.');
    }
    let [x,y]=holes.map((r,i)=>rawWorld(A0[i],r));
    if((touch.nominal||(m.workshopStockFit24===def.id&&['K3CU2','K3CU8'].includes(def.id)&&(proposals.has(a)!==proposals.has(b))&&touch.axis===0))&&Math.abs(x[2]-y[2])<=1.002){const aIs=proposals.has(a),k=aIs?1:0,other=1-k,side=holes[k],part=A0[k],temp=D.dims(part,side.side);if(temp.v===2){side.v=fmt((other===0?x[2]:y[2])-part.at[2]);if(side.v-side.diam/2<.25||side.v+side.diam/2>temp.l-.25)throw Error('محور الاستقبال خارج الجنب.');[x,y]=holes.map((r,i)=>rawWorld(A0[i],r));}}
    if(x.some((a,i)=>!(touch.nominal&&i===touch.axis&&Math.abs(a-y[i])<=nearGap)&&!near(a,y[i])))throw Error('المحوران لا يرجعان لنفس المركز بعد تغيير المقاس.');
    const r=holes[0].diam/2;if(x.some((a,i)=>i!==touch.axis&&(a-r<touch.from[i]+.25-eps||a+r>touch.to[i]-.25+eps)))throw Error('مركز الوصلة خارج مساحة التلامس.');
    for(let i=0;i<2;i++)out[j.parts[i]].push(holes[i]);
   }
   for(const [pid,n] of j.extras){const q=ix.get(pid),src=manifest.parts[pid],r=src.rows[n-1];out[pid].push(op(q.p,src,r,'PAIRED CAM POCKET',join,fixedDatum(pid)));}
   for(const pid of j.parts)overlap([],out[pid]);
   return out;
  }
    if(upgraded&&['K3CU4','K3CU6'].includes(def.id)){
   const ids=def.id==='K3CU4'?['R55P1','R55P2','R57P1','R57P2']:['R62P1','R62P2','R64P1','R64P2'];
   for(const [j,id] of ids.slice(0,2).entries()){
    const q=ix.get(id),S=ids.slice(2).map(k=>ix.get(k));try{
     if([q,...S].some(o=>shapeBad(o?.p))||q.p.size[1]!==330||q.p.size[2]!==18||S.some(o=>o.p.size[0]!==18||o.p.size[1]!==330))throw Error('مش نفس قطاع 330 × 18 لمرجع U3.');
     const staged=S.map(()=>[]),plate=[],P=q.p,cams=[64,288],zs=[64,96,256,288],cap=j?'bottom':'top';
     for(let i=0;i<2;i++){
      const side=i?'right':'left',face=i?'left':'right',m=S[i].p,t=A.contact(P,m);if(!t||t.faces[0]!==side||t.faces[1]!==face||Math.abs(t.to[1]-t.from[1]-330)>.002)throw Error('الطرفان غير متلامسين حسب قاعدة الورشة.');
      for(const z of zs){const h={side,u:z,v:P.size[2]/2,diam:8,depth:cams.includes(z)?null:30,label:'WALL CABINET EDGE',source:'U3 WORKSHOP TEMPLATE',pair:id+'-'+S[i].id};const g=rawWorld(P,h),u=fmt(g[1]-m.at[1]),v=fmt(g[2]-m.at[2]);if(v<4.25||v>m.size[2]-4.25)throw Error('مركز الاستقبال خارج اللوح.');plate.push(h);staged[i].push({...h,side:face,u,v,depth:10,label:'WALL CABINET RECEIVER'});}
      for(const z of cams)plate.push({side:cap,u:i?P.size[0]-34:34,v:z,diam:15,depth:14,label:'WALL CAM POCKET',source:'U3 WORKSHOP TEMPLATE',pair:id+'-'+S[i].id});
     }
     overlap(q.ops,plate);S.forEach((o,i)=>overlap(o.ops,staged[i]));q.ops.push(...plate);q.paired=true;q.notes.push('القطعة الأصلية بدون تخريم. النمط هنا تطبيق جديد من قطاع U3 المطابق وقاعدة العلوية: القرصة والقاعدة بين الجنبين.');S.forEach((o,i)=>{o.ops.push(...staged[i]);o.paired=true;o.notes.push('استقبال مطابق لقاعدة U3 على نفس قطاع الجنب.');});
    }catch(e){q?.notes.push('نمط خزانة 330: '+e.message);}
   }
  }
  const trials=manifest.joints.map(j=>{try{return {j,ops:evaluate(j)}}catch(e){return {j,reason:e.message}}});
  for(const pid of manifest.dual){const ts=trials.filter(t=>t.j.parts.includes(pid));if(ts.some(t=>t.reason))for(const t of ts)if(!t.reason)t.reason='اللوح يتطلب موافقة الطرفين؛ الطرف الآخر مش متصل أو غير مطابق.';}
  for(const t of trials){const [a,b]=t.j.parts;let msg=t.reason;
   if(!msg)try{for(const id of t.j.parts)overlap(ix.get(id).ops,t.ops[id]);}catch(e){msg=e.message;}
   if(msg){for(const [id,other] of [[a,b],[b,a]])ix.get(id)?.notes.push('وصلة '+other+' متوقفة: '+msg);continue;}
   for(const id of t.j.parts){const q=ix.get(id);q.ops.push(...t.ops[id]);q.paired=true;for(const adj of t.j.parts.filter(k=>proposals.has(k))){const P=proposals.get(adj),orig=ix.get(adj).p,tag=`FIT CHECK ${adj}: SHIFT X ${fmt(P.change)} MM, Y ${fmt(P.v.at[2]-orig.at[2])} MM; SIDE GAP ${fmt(P.clearance/2)} MM`;q.preconditions??=[];if(!q.preconditions.includes(tag))q.preconditions.push(tag);}}
  }
  for(const [id,keys] of Object.entries(manifest.shelf)){
   if(!keys.length)continue;const q=ix.get(id);if(!q||shapeBad(q.p)){q?.notes.push('صفوف الرف متوقفة بسبب تعديل الشكل.');continue;}
   try{const matches=def.parts.filter(p=>p.name.includes('متحرك'));if(!matches.length)throw Error('مفيش رف متحرك معروف في هذا التعريف.');const P0=manifest.parts[id];const parts=keys.map(k=>op(q.p,P0,P0.rows[k-1],'ADJUSTABLE SHELF PIN','SHELF SUPPORT'));
    for(const h of parts){const c=rawWorld(q.p,h),s=D.dims(q.p,h.side).n,k=s===0?1:0;if(!matches.some(f=>c[k]>f.at[k]+3&&c[k]<f.at[k]+f.size[k]-3&&Math.abs(c[2]-f.at[2])<85))throw Error('موضع الرف الحالي مش مطابق لمجموعة المخطط.');}
    overlap(q.ops,parts);q.ops.push(...parts);q.notes.push('صفوف رف متحرك مثبتة في STEP؛ ما اتنقلتش لكل خزانة تلقائيًا.');
   }catch(e){q.notes.push('صفوف الرف: '+e.message);}
  }
  if(upgraded&&['K3CB6','K3CU2'].includes(def.id)){
   const map=def.id==='K3CB6'?[['R84P1','R81P2'],['R84P2','R81P1']]:[['R50P1','R47P1'],['R50P2','R47P2']];
   for(const [i,[id,other]] of map.entries()){
    const door=ix.get(id),side=ix.get(other),p=door?.p,s=side?.p;
    try{
     if(shapeBad(p)||shapeBad(s)||p.size[1]<16||p.size[1]>22||s.size[0]!==18||!p.name.includes('ضلف'))throw Error('شكل أو سماكة الضلفة والجنب غير مناسبين.');
     const outer=i?p.at[0]+p.size[0]:p.at[0];if(Math.abs(s.at[1]+s.size[1]-p.at[1])>2||outer<s.at[0]-2||outer>s.at[0]+s.size[0]+2||p.size[2]<600||p.size[2]>850)throw Error('حافة الضلفة مش قدام الجنب في وضع تركيب مناسب.');
     const hData=m.kitchenPrivateProfile?.workshop?.hinge2||window.KitchenWorkshopEvidenceData?.hinge2;
     if(!hData)throw Error('مرجع مفصلة الورشة غير محمّل.');
     const dir=i?'left':'right',projectRows=manifest.cups[id],cupX=v=>i?p.size[0]-v:v;
     const yy=projectRows?.length?projectRows.map(k=>{const spec=manifest.parts[id];const src=spec.rows[k-1];return anchor(src.v,spec.size[2],p.size[2],false);}):[hData.end[0],p.size[2]-hData.end[1]];
     const d=[],r=[];
     const dr=(u,v,diam,depth,label)=>d.push({side:'back',u,v,diam,depth,label,source:'SHORT DOOR WORKSHOP / STEP CAD',pair:id+'-'+other});
     for(const y of yy){dr(cupX(hData.cupCross),y,hData.cupDia,12,'HINGE CUP');for(const k of [-1,1]){dr(cupX(hData.fixCross),y+k*hData.fixHalfPitch,hData.fixDia,5,'HINGE FIXING');const M=38,N=16;const q=fmt(p.at[2]+y-s.at[2]+k*N);if(q<2.75||q>s.size[2]-2.75)throw Error('مسمار القاعدة خرج من الجنب.');r.push({side:dir,u:s.size[1]-M,v:q,diam:5,depth:5,label:'HINGE PLATE RECEIVER',source:'SHORT DOOR WORKSHOP / DWG',pair:id+'-'+other});}}
     overlap(door.ops,d);overlap(side.ops,r);door.ops.push(...d);side.ops.push(...r);door.paired=side.paired=true;
     door.notes.push(projectRows?.length?'مراكز الأكوب من STEP، والتثبيت وقاعدة المفصلة من نمط الكوفي كورنر الموافق للضلفة القصيرة؛ تأكد من طقم المفصلة.':'نمط الضلفة القصيرة من الكوفي كورنر متكيّف على ضلفتين متماثلتين. STEP لم يثبت مفصلة هذه الضلفة؛ اعتمد نوع المفصلة قبل التصنيع.');side.notes.push('قاعدة المفصلة المقابلة تولّدت من نفس مركز الكوب ومرجع الحافة.');
    }catch(e){door?.notes.push('وصلة المفصلة مش كاملة: '+e.message);}
   }
  }
  for(const [id,keys] of Object.entries(manifest.cups)){
   const q=ix.get(id),P0=manifest.parts[id];if(!q||shapeBad(q.p)||!keys.length||q.ops.length)continue;
   try{q.preview=keys.map(k=>op(q.p,P0,P0.rows[k-1],'EXISTING CUP REFERENCE ONLY','MOUNTING PLATE UNVERIFIED'));q.notes.push('معاينة للأكواب المحفورة في الأصل فقط. قاعدة المفصلة أو القلاب المقابلة مش مؤكدة، فلا تصدير.');}
   catch(e){q.notes.push(e.message);}
  }
  for(const q of ix.values()){
   if(q.ops.length){q.blocked=false;q.state='ready';q.notes.push(q.paired?'وصلة متقابلة من مرجع هذا الستاندر. لو في وصلة موقوفة على القطعة، ليست ضمن الملف.':'مراكز حوامل الرف، مش تخريم لوح الرف نفسه.');}
   else if(q.preview?.length)q.ops=q.preview;
   else if(q.state!=='no-bores')q.notes.push('لا يوجد زوج قابل للتوليد لهذه القطعة في النموذج الحالي.');
   q.ops.forEach((r,i)=>r.id='H'+(i+1));
  }
  return [...ix.values()];
 }
 window.KitchenStepDrillExt=Object.freeze({revision,supported,defaults,check,plan});
})();
