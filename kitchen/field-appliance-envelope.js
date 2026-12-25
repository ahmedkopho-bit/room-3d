/* Layout-only fixture profiles. No cabinet settings, hardware, or fabricated parts. */
((host)=>{'use strict';
 const labels=Object.freeze({applianceDishwasher:'غسالة أطباق',applianceHood:'شفاط',applianceMicrowave:'ميكروويف مستقل'});
 const keys=['t','wall','o','inset','w','d','h','b'];
 const is=u=>typeof u?.t==='string'&&Object.hasOwn(labels,u.t);
 const namespace=u=>typeof u?.t==='string'&&u.t.startsWith('appliance');
 const inLayout=d=>Array.isArray(d?.items)&&d.items.some(namespace);
 const inPayload=(d,h)=>inLayout(d)||[h?.past,h?.future].some(a=>Array.isArray(a)&&a.some(inLayout));
 const range=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const valid=(u,walls)=>is(u)&&Object.keys(u).length===keys.length&&keys.every(k=>Object.hasOwn(u,k))&&Number.isInteger(u.wall)&&range(u.wall,0,walls-1)&&range(u.w,120,100000)&&range(u.d,60,100000)&&range(u.h,120,12000)&&range(u.b,0,12000)&&range(u.o,0,100000)&&range(u.inset,0,100000);
 const contract=Object.freeze({labels,is,namespace,inLayout,inPayload,valid});
 if(typeof module==='object'&&module.exports)module.exports=contract;else host.MihwarKitchenAppliances=contract;
})(globalThis);
