(()=>{'use strict';
const D=window.KitchenDrill,P=window.KitchenDrillPatterns;
const sourceId='generator-5ac5e3785d', rule='k3-b3-shelf32-v1';
const round=x=>Math.round(x*10000)/10000;
const same=(a,b)=>Math.abs(a-b)<.001;
const box=p=>p?.yaw===0&&!p.poly&&!p.hole&&!p.holes?.length&&!p.round?.length;
const faces=[['left','right'],['back','front'],['bottom','top']];
function contact(a,b){
 if(!box(a)||!box(b))return null;
 const from=a.at.map((v,i)=>Math.max(v,b.at[i])),to=a.at.map((v,i)=>Math.min(v+a.size[i],b.at[i]+b.size[i]));
 const closed=from.map((v,i)=>same(v,to[i])?i:-1).filter(i=>i>=0);
 if(closed.length!==1||from.some((v,i)=>to[i]<v-.001))return null;
 const axis=closed[0],ah=Number(same(a.at[axis]+a.size[axis],b.at[axis]));
 if(!ah&&!same(a.at[axis],b.at[axis]+b.size[axis]))return null;
 return {parts:[a.id,b.id],faces:[faces[axis][ah],faces[axis][1-ah]],from:from.map(round),to:to.map(round),axis};
}
const detectB2=d=>{
 const p=id=>d.parts.find(x=>x.id===id),checks=[];
 for(const [side,a] of [['الجنب الشمال','R11P1'],['الجنب اليمين','R11P2']]){
  for(const [label,b] of [['القاعدة','R10P1'],['المراية الأمامية','R17P1'],['المراية الخلفية','R17P2']]){
   checks.push({label:side+' مع '+label,pair:contact(p(a),p(b))});
  }
 }
 return checks;
};
// The generator's Base_Cabinet_560mm code defines design-review defaults only.
// It is not the native Ahmed feature, and it is not workshop verification.
const example=Object.freeze({front:37,rear:485,start:128,count:10,pitch:32,diam:5,depth:12});
function shelfCandidates(d){
 const p=id=>d.parts.find(x=>x.id===id),a=p('R20P1'),b=p('R20P2'),s=p('R22P1');
 if(![a,b,s].every(box)||![a,b].every(q=>same(q.size[0],18))||!same(s.size[2],18)||!s.name.includes('رف متحرك')||!same(b.at[1],a.at[1])||!same(b.at[2],a.at[2])||!same(b.size[1],a.size[1])||!same(b.size[2],a.size[2]))throw Error('قالب الرف والجنبين اتغيّر، راجع الشكل قبل توليد النمط.');
 const x0=a.at[0]+a.size[0],x1=b.at[0],s1=s.at[0]+s.size[0];
 if(x1<=x0||s.at[0]<x0-.001||s1>x1+.001||s.at[0]-x0>2||x1-s1>2)throw Error('الرف مش بين الجنبين في موضع مناسب للنمط المرجعي.');
 if(s.at[2]<a.at[2]||s.at[2]+s.size[2]>a.at[2]+a.size[2])throw Error('ارتفاع الرف خارج الجنبين.');
 return [[a,'right'],[b,'left']].map(([q,side])=>({part:q,patterns:[['front',example.front],['rear',example.rear]].map(([key,u])=>{
  const z=q.at[1]+q.size[1]-u;
  if(z<s.at[1]+example.diam/2||z>s.at[1]+s.size[1]-example.diam/2)throw Error('أحد صفوف التثبيت المفترض خارج عمق الرف. لم تُضف أي فتحات.');
  return {key,sourceId,cfg:{side,uEdge:'far',vEdge:'near',axis:'V',u,v:example.start,count:example.count,pitch:example.pitch,diam:example.diam,depth:example.depth}};
 })}));
}
function simulate(d){
 if(d?.id!=='K3CB3')throw Error('نمط الرف المرجعي الآلي متاح لمعاينة B3 فقط.');
 return shelfCandidates(d).map(({part,patterns})=>{
  const q={...part};let added=0;
  for(const r of patterns){
   if(P.placements(q).some(x=>x.origin?.rule===rule&&x.origin?.key===r.key))continue;
   q.drill=P.apply(q,r.sourceId,r.cfg,null,{rule,key:r.key});added+=r.cfg.count;
  }
  return {id:q.id,rows:q.drill,added};
 });
}
window.KitchenDrillAuto=Object.freeze({contact,detectB2,simulate,rule,sourceId,example});
})();
