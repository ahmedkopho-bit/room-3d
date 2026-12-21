(()=>{'use strict';
const eps=1e-5,finite=n=>Number.isFinite(n)&&n>=0&&n<=12000,coord=n=>Number.isFinite(n)&&Math.abs(n)<=12000;
const rule=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const on=(a,b,c)=>Math.abs(rule(a,b,c))<eps&&c.every((x,i)=>x>=Math.min(a[i],b[i])-eps&&x<=Math.max(a[i],b[i])+eps);
const intersects=(a,b,c,d)=>rule(a,b,c)*rule(a,b,d)<-eps&&rule(c,d,a)*rule(c,d,b)<-eps||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
function inside(x,z,p){let hit=false;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(on(a,b,[x,z]))return true;if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function crossesOpen(a,b,r){let lo=0,hi=1;for(const [i,end,offset] of [[0,r.x+r.fx,r.x],[1,r.z+r.fz,r.z]]){const d=b[i]-a[i],m=offset+eps,n=end-eps;if(Math.abs(d)<eps){if(a[i]<=m||a[i]>=n)return false;continue;}const s=(m-a[i])/d,t=(n-a[i])/d;lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t));if(hi<=lo)return false;}return true;}
function fits(r,p){return [[r.x,r.z],[r.x+r.fx,r.z],[r.x+r.fx,r.z+r.fz],[r.x,r.z+r.fz]].every(([x,z])=>inside(x,z,p))&&!p.some((a,i)=>crossesOpen(a,p[(i+1)%p.length],r));}
function shares(a,b){return a.x<b.x+b.fx-eps&&a.x+a.fx>b.x+eps&&a.z<b.z+b.fz-eps&&a.z+a.fz>b.z+eps;}
function validate(points,height,columns){if(!Number.isFinite(height)||height<1800||height>4000)throw Error('ارتفاع الجدار من 1800 لـ 4000 مم.');if(points.length<3||points.length>24||points.some(v=>!v.every(coord)))throw Error('ادخل من 3 لـ 24 ركن بالملليمتر من -12000 لـ 12000.');const n=points.length;if(new Set(points.map(p=>p.join())).size!==n)throw Error('الركن مكرر؛ ما تكتبش أول نقطة تاني.');let area=0;for(let i=0;i<n;i++){const a=points[i],b=points[(i+1)%n];area+=(a[0]*b[1]-b[0]*a[1]);if(Math.abs(rule(a,b,points[(i+2)%n]))<eps)throw Error('فيه ثلاث زوايا على خط واحد. احذف الركن الزايد.');for(let j=i+2;j<n;j++)if(!(i===0&&j===n-1)&&intersects(a,b,points[j],points[(j+1)%n]))throw Error('الحيطان بتتقاطع. رتّب الإحداثيات حول محيط الغرفة.');}
if(Math.abs(area)/2<250000)throw Error('مساحة البلان صغيرة جدًا. راجع ترتيب الزوايا.');if(columns.length>12)throw Error('حد الأعمدة في المراجعة 12 عمود.');for(const [i,c] of columns.entries()){if(![c.x,c.z].every(coord)||![c.fx,c.fz,c.y].every(finite)||c.fx<60||c.fz<60||c.y<100||c.y>height||!fits(c,points)||columns.slice(0,i).some(b=>shares(c,b)))throw Error(`عمود ${i+1}: راجع المكان، العرض والعمق (60 مم على الأقل)، والارتفاع من الأرض.`);}return {points,height,columns};}
const footprint=(o,M)=>({...o,...M.footprint(o.w,o.d,o.yaw)});
function rejects(room,r,others,M){const f=footprint(r,M);if(!fits(f,room.points))return 'الوحدة بتخرج عن حدود البلان.';if(r.y<0||r.y+r.h>room.height+eps)return 'ارتفاع الوحدة يتعدّى ارتفاع الغرفة.';if(room.columns.some(c=>r.y<c.y-eps&&shares(c,f)))return 'الوحدة بتتداخل مع عمود.';if(others.some(o=>r.y<o.y+o.h-eps&&r.y+r.h>o.y+eps&&shares(footprint(o,M),f)))return 'الوحدة بتتداخل مع وحدة ثانية.';return '';}
function snap(room,o,others,M){let f=footprint(o,M);const all=[{...o}],add=(x,z)=>{if(Math.hypot(x-o.x,z-o.z)<=110)all.push({...o,x,z});};for(const a of others.filter(v=>Math.abs(v.y-o.y)<eps)){const q=footprint(a,M);add(q.x+q.fx,q.z);add(q.x-f.fx,q.z);add(q.x,q.z+q.fz);add(q.x,q.z-f.fz);}for(const [i,a] of room.points.entries()){const b=room.points[(i+1)%room.points.length];if(a[0]===b[0]){add(a[0],o.z);add(a[0]-f.fx,o.z);}if(a[1]===b[1]){add(o.x,a[1]);add(o.x,a[1]-f.fz);}}const valid=all.filter(t=>!rejects(room,t,others,M));const got=all.slice(1).filter(t=>!rejects(room,t,others,M)).sort((a,b)=>Math.hypot(a.x-o.x,a.z-o.z)-Math.hypot(b.x-o.x,b.z-o.z))[0]||valid[0]||o;const reason=rejects(room,got,others,M);return {...got,blocked:!!reason,reason,snap:!reason&&(got.x!==o.x||got.z!==o.z)};}
// Gap is measured to the nearest face; along is measured from the first corner in the listed wall direction.
function mate(room,o,wall,along,gap,M){
 const a=room.points[wall],b=room.points[(wall+1)%room.points.length];
 if(!a||!b||a[0]!==b[0]&&a[1]!==b[1])throw Error('اختار جدار موازي لأحد محوري البلان.');
 if(![along,gap].every(n=>Number.isInteger(n)&&n>=0&&n<=12000))throw Error('اكتب مسافات صحيحة غير سالبة بالملليمتر.');
 const s=Math.sign(room.points.reduce((n,p,i)=>{const q=room.points[(i+1)%room.points.length];return n+p[0]*q[1]-q[0]*p[1];},0));
 const dx=Math.sign(b[0]-a[0]),dz=Math.sign(b[1]-a[1]),nx=-s*dz,nz=s*dx;
 const {fx,fz}=M.footprint(o.w,o.d,o.yaw),span=dx?fx:fz,len=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);
 if(along+span>len+eps)throw Error('طول الوحدة والمسافة يتعدّوا نهاية الجدار.');
 return {x:a[0]+dx*along+nx*gap-(dx<0||nx<0?fx:0),z:a[1]+dz*along+nz*gap-(dz<0||nz<0?fz:0)};
}
window.MihwarRoomPlan=Object.freeze({validate,rejects,snap,mate,inside,fits});
})();
