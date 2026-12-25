/* Survey model. Legacy interchange remains step-tool-survey-v1; the namespaced extension is optional. */
((host)=>{'use strict';
const Site=host.MihwarSite,E=1e-6;
const kinds={door:['فتحة باب','#a04317',900,2100,0,1],window:['فتحة شباك','#136989',1200,1200,900,1],socket:['فيشة كهرباء','#783a98',85,85,300,25],ac:['تكييف','#127960',850,320,2100,220],gypsum:['جبس ساقط','#6d5ab9',1200,0,2450,300],skirting:['نعلة','#526d18',1000,100,0,18],column:['عمود','#694b31',300,2400,0,300,0],plumbing:['سباكة','#21668c',130,250,350,100,0],obstacle:['عائق','#924362',400,450,0,350,0],none:['لا كهرباء (تم التحقق)','#53645f']};
const offsetKind=t=>['column','plumbing','obstacle'].includes(t);
const opening=t=>t==='door'||t==='window',round=v=>Math.round(v*1e6)/1e6, snap=v=>Math.round(v/10)*10, pt=(x,y)=>({x,y});
const ids=(p,prefix)=>p.map((_,i)=>prefix+(i+1)), clone=x=>structuredClone(x),fail=s=>{throw Error(s);};
const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y;},0)/2;
const minus=(a,b)=>pt(a.x-b.x,a.y-b.y),dot=(a,b)=>a.x*b.x+a.y*b.y,cross=(a,b)=>a.x*b.y-a.y*b.x;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function walls(d){const sign=Math.sign(signed(d.p));return d.p.map((a,i)=>{const b=d.p[(i+1)%d.p.length],len=dist(a,b),u=pt((b.x-a.x)/len,(b.y-a.y)/len),n=pt(-sign*u.y,sign*u.x);return {i,id:d.walls[i],a,b,len,u,n,at:(s,t=0)=>pt(a.x+s*u.x+t*n.x,a.y+s*u.y+t*n.y)};});}
function angle(d,i){const p=d.p,n=p.length,a=minus(p[(i+n-1)%n],p[i]),b=minus(p[(i+1)%n],p[i]),v=Math.atan2(Math.abs(cross(a,b)),dot(a,b))*180/Math.PI;return cross(a,b)*signed(p)>0?360-v:v;}
const rect=(W,L)=>[pt(0,0),pt(W,0),pt(W,L),pt(0,L)];
function preset(mode,W,L){const x=snap(W*.63),y=snap(L*.62);if(mode==='L')return [pt(0,0),pt(W,0),pt(W,y),pt(x,y),pt(x,L),pt(0,L)];if(mode==='U')return [pt(0,0),pt(W,0),pt(W,L),pt(snap(W*.75),L),pt(snap(W*.75),y),pt(snap(W*.25),y),pt(snap(W*.25),L),pt(0,L)];return rect(W,L);}
function empty(){const p=rect(3000,2400);return {p,h:2600,mode:'rect',walls:ids(p,'W'),items:[],parked:[],seq:5,featureSeq:1,name:'',thickness:120,floor:false,ceiling:false,slab:100};}
const legacyMode=m=>m==='rect'?'rect':m==='free'?'custom':'jog';
function legacy(d){return {format:'step-tool-survey-v1',room:{p:d.p,h:d.h,mode:legacyMode(d.mode)},features:d.items.map(({id,wallId,...f})=>({...f,wall:d.walls.indexOf(wallId)}))};}
function exportJSON(d){const {mode,walls,seq,featureSeq,name,thickness,floor,ceiling,slab}=d;const parked=d.parked||[];return {...legacy(d),mihwarEditor:{version:parked.length?2:1,mode,walls,items:d.items.map(f=>f.id),seq,featureSeq,name,thickness,floor,ceiling,slab,...(parked.length?{parked}: {})}};}
const wallId=/^W[1-9]\d{0,5}$/,featureId=/^S[1-9]\d{0,5}$/;
const parkReasons={noWall:'لا توجد حيطة مطابقة للمكان السابق.',outside:'المقاس أو الموقع خارج البلان الحالي.',overlap:'العنصر بيتداخل أو بيتعارض مع عنصر آخر.'};
function parkedRead(x){if(!x||Object.keys(x).sort().join()!=='item,reason,source'||!Object.hasOwn(parkReasons,x.reason))fail('سجل العناصر المعلّقة غير صالح.');
 const f=x.item,src=x.source,validPoint=q=>q&&Object.keys(q).sort().join()==='x,y'&&validNumber(q.x,-12000,12000)&&validNumber(q.y,-12000,12000);
 if(!f||!featureId.test(f.id)||!wallId.test(f.wallId)||!Object.hasOwn(kinds,f.t)||src!==null&&(!src||Object.keys(src).sort().join()!=='a,b'||!validPoint(src.a)||!validPoint(src.b)||dist(src.a,src.b)<20))fail('بيانات العنصر المعلّق غير صالحة.');
 const keys=['id','t','wallId',...(f.t==='none'?[]:['offset','width','depth','bottom',...(f.t==='gypsum'?[]:['height']),...(offsetKind(f.t)?['inset']:[])])];
 if(Object.keys(f).sort().join()!==keys.sort().join()||f.t!=='none'&&(!validNumber(f.offset,0,25000)||!validNumber(f.width,1,25000)||!validNumber(f.depth,Number.MIN_VALUE,25000)||!validNumber(f.bottom,0,4000)||f.t!=='gypsum'&&!validNumber(f.height,1,4000)||opening(f.t)&&f.depth!==1||['door','skirting'].includes(f.t)&&f.bottom!==0||offsetKind(f.t)&&!validNumber(f.inset,0,24000)))fail('أبعاد العنصر المعلّق غير صالحة.');
 return clone(x);
}
function read(j){const base=Site.read(j,{allowParked:true}),x=j.mihwarEditor,d=empty();d.p=base.room.p;d.h=base.room.h;d.mode=base.room.mode==='custom'?'free':base.room.mode==='jog'?(d.p.length===6?'L':d.p.length===8?'U':'orth'):'rect';
 d.walls=ids(d.p,'W');d.seq=d.p.length+1;let itemIds=ids(base.features,'S');d.featureSeq=itemIds.length+1;
 if(x!==undefined){
  const validIds=(a,rx,l)=>Array.isArray(a)&&a.length===l&&a.every(v=>typeof v==='string'&&rx.test(v))&&new Set(a).size===a.length;
  const next=(n,a)=>Number.isInteger(n)&&n>Math.max(0,...a.map(v=>Number(v.slice(1))))&&n<=1000000;
  if(!x||![1,2].includes(x.version)||x.version===1&&x.parked!==undefined||x.version===2&&(!Array.isArray(x.parked)||!x.parked.length||x.parked.length+base.features.length>48)||!['rect','L','U','orth','free'].includes(x.mode)||legacyMode(x.mode)!==base.room.mode||!validIds(x.walls,wallId,d.p.length)||!validIds(x.items,featureId,base.features.length)||!next(x.seq,x.walls)||!next(x.featureSeq,[...x.items,...(x.parked||[]).map(v=>v?.item?.id||'')])||typeof x.name!=='string'||x.name.length>100||typeof x.floor!=='boolean'||typeof x.ceiling!=='boolean'||!validNumber(x.thickness,30,600)||!validNumber(x.slab,30,600))fail('بيانات محرر رفع المقاس غير صالحة. لم يتغيّر المشروع المفتوح.');
  Object.assign(d,{mode:x.mode,walls:x.walls.slice(),seq:x.seq,featureSeq:x.featureSeq,name:x.name,floor:x.floor,ceiling:x.ceiling,thickness:x.thickness,slab:x.slab,parked:(x.parked||[]).map(parkedRead)});itemIds=x.items;const all=[...itemIds,...d.parked.map(v=>v.item.id)];if(new Set(all).size!==all.length)fail('فيه رقم عنصر مكرر في رفع المقاس.');
 }
 d.items=base.features.map(({wall,...f},i)=>({...f,id:itemIds[i],wallId:d.walls[wall]}));geometry(d);return d;
}
const validNumber=(x,lo,hi)=>typeof x==='number'&&isFinite(x)&&x>=lo&&x<=hi;
function geometry(d){
 if(d.mode==='L'&&d.p.length!==6||d.mode==='U'&&d.p.length!==8)fail('عدد الحيطان لا يطابق الشكل. اعتمد شكل حر لو عايز تغيّر العدد.');
 if(!Site.axisAligned(d.p)&&d.mode!=='free')fail('الشطرة تحتاج زوايا قائمة. اعتمد نفس الإحداثيات كشكل حر.');
 Site.read({...legacy(d),features:[]});
 if(walls(d).some(w=>w.len<20))fail('الحيطة لازم تكون 20 مم أو أطول.');
}
function itemIssue(d,f){const w=walls(d).find(w=>w.id===f.wallId),tag=`${f.id} · ${kinds[f.t]?.[0]||'عنصر'} · ${f.wallId}`;
 if(!w)return `${tag}: مفيش حيطة مقابلة.`;
 if(f.t==='none')return '';
 if(!validNumber(f.offset,0,w.len)||!validNumber(f.width,1,w.len+E-f.offset))return `${tag}: موقعه أو عرضه خارج طول الحيطة (${round(w.len)} مم).`;
 if(opening(f.t)&&(f.offset<1-E||f.offset+f.width>w.len-1+E))return `${tag}: الفتحة تلامس الركن. سيب 1 مم على الأقل عند حد الحيطة.`;
 if(!validNumber(f.bottom,0,d.h)||f.t==='gypsum'&&f.bottom>=d.h||f.t!=='gypsum'&&!validNumber(f.height,1,d.h+E-f.bottom))return `${tag}: العنصر خارج ارتفاع الحيطة (${d.h} مم).`;
 try{Site.read({...legacy(d),features:[legacy({...d,items:[f]}).features[0]]});}catch{return `${tag}: عمق العنصر يدخل في ركن أو يتعدى حدود البلان، أو مقاس العنصر غير صالح.`;}
 return '';
}
function issues(d){const out=d.items.map(f=>({id:f.id,message:itemIssue(d,f)})).filter(x=>x.message);
 for(let i=0;i<d.items.length;i++)for(let j=0;j<i;j++){const a=d.items[j],b=d.items[i];if(a.wallId!==b.wallId)continue;
  if(opening(a.t)&&opening(b.t)&&a.offset<b.offset+b.width+E&&b.offset<a.offset+a.width+E&&a.bottom<b.bottom+b.height+E&&b.bottom<a.bottom+a.height+E)out.push({id:b.id,message:`${b.id} · ${b.wallId}: الفتحة تتداخل أو تلامس ${a.id}.`});
  if(a.t==='none'&&(b.t==='socket'||b.t==='none')||b.t==='none'&&a.t==='socket')out.push({id:b.id,message:`${b.id} · ${b.wallId}: سجل الكهرباء متعارض مع ${a.id}.`});
 }return out;
}
function resized(d,i,point,edge=false){const n=d.p.length,j=(i+1)%n,k=(i+n-1)%n,out=clone(d);const vertical=(a,b)=>Math.abs(a.x-b.x)<E;
 if(d.mode==='free'){if(edge){const w=walls(d)[i],v=dot(minus(point,w.a),w.n),delta=pt(snap(v*w.n.x),snap(v*w.n.y));out.p[i]=pt(w.a.x+delta.x,w.a.y+delta.y);out.p[j]=pt(w.b.x+delta.x,w.b.y+delta.y);}else out.p[i]=pt(snap(point.x),snap(point.y));}
 else if(edge){const axis=vertical(d.p[i],d.p[j])?'x':'y';out.p[i][axis]=out.p[j][axis]=snap(point[axis]);}
 else {const prev=vertical(d.p[k],d.p[i])?'x':'y',next=vertical(d.p[i],d.p[j])?'x':'y';out.p[i]=pt(snap(point.x),snap(point.y));out.p[k][prev]=out.p[i][prev];out.p[j][next]=out.p[i][next];}
 if(d.mode==='rect'){const a=out.p[0];out.p=out.p.map(q=>minus(q,a));}return out;
}
function changeLength(d,i,value){if(!validNumber(value,20,17000))fail('اكتب طولًا صالحًا بالمليمتر.');const n=d.p.length,j=(i+1)%n,k=(i+2)%n,w=walls(d)[i],out=clone(d);out.p[j]=pt(round(w.a.x+w.u.x*value),round(w.a.y+w.u.y*value));if(d.mode!=='free'){const axis=w.u.x===0?'y':'x';out.p[k][axis]=out.p[j][axis];}if(d.mode==='rect'){const a=out.p[0];out.p=out.p.map(q=>minus(q,a));}return out;}
const parkedMsg=(f,reason)=>`${f.id} · ${kinds[f.t][0]} · ${f.wallId}: ${parkReasons[reason]}`;
function parkList(before,features){const ws=walls(before);return features.map(({item,reason})=>{const w=ws.find(z=>z.id===item.wallId);return {item:clone(item),reason,source:w?{a:{...w.a},b:{...w.b}}:null};});}
function quarantine(before,proposed){const errors=issues(proposed);if(!errors.length)return {out:proposed,warnings:[]};const invalid=new Map(errors.map(e=>[e.id,e]));const list=proposed.items.filter(f=>invalid.has(f.id)).map(f=>({item:before.items.find(x=>x.id===f.id)||f,reason:/(تداخل|تعارض)/.test(invalid.get(f.id).message)?'overlap':'outside'}));
 return {out:{...proposed,items:proposed.items.filter(f=>!invalid.has(f.id)),parked:[...(proposed.parked||[]),...parkList(before,list)]},warnings:list.map(({item,reason})=>({id:item.id,message:parkedMsg(item,reason)}))};}
function alter(d,p,mode){const out={...clone(d),p,mode},old=walls(d);out.walls=p.map(()=>null);const now=walls(out),assigned=new Set();
 const orientation=Math.sign(signed(out.p))*Math.sign(signed(d.p));
 const sameLine=(a,b)=>dot(a.u,b.u)*orientation>0.9999999&&Math.abs(dot(minus(b.a,a.a),a.n))<E;
 function overlap(a,b){if(!sameLine(a,b))return 0;const from=dot(minus(b.a,a.a),a.u),to=dot(minus(b.b,a.a),a.u);return Math.max(0,Math.min(a.len,Math.max(from,to))-Math.max(0,Math.min(from,to)));}
 const pairs=now.flatMap(b=>old.map(a=>({a,b,l:overlap(a,b)}))).filter(x=>x.l>E).sort((x,y)=>y.l-x.l||x.b.i-y.b.i||x.a.i-y.a.i);
 for(const {a,b} of pairs){if(out.walls[b.i]||assigned.has(a.id))continue;out.walls[b.i]=a.id;assigned.add(a.id);}
 for(let i=0;i<out.walls.length;i++)if(!out.walls[i])out.walls[i]='W'+out.seq++;
 const impacted=[],kept=[];
 for(const item of out.items){const a=old.find(w=>w.id===item.wallId);if(!a){impacted.push({item,reason:'noWall'});continue;}
  if(item.t==='none'){const match=now.find(b=>Math.abs(overlap(a,b)-a.len)<E&&Math.abs(b.len-a.len)<E);if(match)kept.push({...item,wallId:out.walls[match.i]});else impacted.push({item,reason:'noWall'});continue;}
  const start=a.at(item.offset+(orientation<0?item.width:0));const matches=now.filter(b=>overlap(a,b)>E).map(b=>({b,offset:round(dot(minus(start,b.a),b.u))})).filter(({b,offset})=>offset>=-E&&offset+item.width<=b.len+E);
  if(matches.length!==1){impacted.push({item,reason:pairs.some(x=>x.a.id===a.id)?'outside':'noWall'});continue;}
  const {b,offset}=matches[0];kept.push({...item,wallId:out.walls[b.i],offset:Math.max(0,offset)});}
 out.items=kept;out.parked??=[];out.parked.push(...parkList(d,impacted));return {out,dropped:impacted.map(({item,reason})=>({id:item.id,message:parkedMsg(item,reason)}))};
}
function insert(d,i,p){const out=clone(d),w=walls(d)[i],j=i+1,def=w.at(w.len/2,Math.min(250,w.len/5));out.mode='free';out.p.splice(j,0,p||pt(snap(def.x),snap(def.y)));out.walls.splice(j,0,'W'+out.seq++);return out;}
function remove(d,i){if(d.p.length<=3)fail('الغرفة تحتاج 3 أركان على الأقل.');const p=d.p.slice();p.splice(i,1);return alter(d,p,'free');}
function fromAR(j){if(!j?.room||!['step-tool-ar-measure-v1','step-tool-ar-measure-v2'].includes(j.format))fail('قياس الكاميرا مش صالح.');const r=j.room,poly=j.format==='step-tool-ar-measure-v2';return {p:poly&&Array.isArray(r.poly)?r.poly.map(q=>pt(q.x,q.z)):rect(r.W,r.L),h:r.H,mode:poly?'orth':'rect'};}
host.MihwarSurveyModel=Object.freeze({kinds,opening,offsetKind,parkReasons,quarantine,round,snap,pt,clone,signed,dist,dot,cross,minus,angle,preset,walls,empty,read,legacy,exportJSON,geometry,issues,resized,changeLength,alter,insert,remove,fromAR,validNumber});
})(globalThis);
