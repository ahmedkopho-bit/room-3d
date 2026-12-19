/* Versioned B2 workshop review rules. All dimensions are millimetres. */
(function (root, factory) {
  'use strict';
  const rules = factory();
  if (typeof module === 'object' && module.exports) module.exports = rules;
  else root.KitchenB2Rules = rules;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  function freeze(value) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }

  // Append future rule revisions. Do not edit a profile used in a saved project.
  // PDF dimensions, workshop guidance and provisional model dimensions are different fields.
  const currentId = 'k3-b2-review-1';
  const priorWorkshopId = 'k3-b2-workshop-1';
  const depthWorkshopId = 'k3-b2-workshop-2';
  const workshopId = 'k3-b2-workshop-3';
  const legacy = {
      id: currentId,
      schema: 1,
      definitionId: 'K3CB2',
      baselineWidth: 450,
      widthReviewRange: [350, 650],
      material: { carcassThickness: 18, backThickness: 8 },
      top: { retiredRow: 9, railRow: 17, sourceSize: [414, 75, 18], count: 2, reviewDepth: 70 },
      workshopExamples: { rearSetback: 14, grooveDepth: 7, sideMountGap: 13, underMountGap: 7 },
      hardwareReport: { length: 500, qty: 3, mount: null, eachSideGap: null },
      geometry: {
        axes: {9:[0,1,2],10:[0,1,2],11:[2,1,0],12:[2,0,1],13:[2,0,1],14:[1,2,0],15:[0,2,1],16:[1,0,2],17:[0,1,2]},
        widthAxis: {9:0,10:0,12:0,13:0,15:0,16:0,17:0},
        moveRight: ['R11P2','R14P2','R14P4','R14P6']
      },
      verifiedFit: { finishedRailDepth: null, handleRelief: null, groove: null, runnerTravel: null },
      release: 'review-only'
    };
  const defaults = {frontRail:70,rearRail:70,reliefDown:60,reliefWidth:20,grooveWidth:8,grooveDepth:8,grooveSetback:14,sideLength:400,sideLeft:13,sideRight:13,underLength:400,underLeft:7,underRight:7,mount:'side'};
  const ranges={frontRail:[1,598],rearRail:[1,598],reliefDown:[1,794],reliefWidth:[1,598],grooveWidth:[1,598],grooveDepth:[1,18],grooveSetback:[0,598],sideLength:[1,598],sideLeft:[0,150],sideRight:[0,150],underLength:[1,598],underLeft:[0,150],underRight:[0,150]};
  const profiles = freeze({[currentId]:legacy,[priorWorkshopId]:{...legacy,id:priorWorkshopId,workshop:true,defaults,ranges},[depthWorkshopId]:{...legacy,id:depthWorkshopId,workshop:true,defaults,ranges,runnerSizes:[300,400,450,500],drawerFromRunner:true},[workshopId]:{...legacy,id:workshopId,workshop:true,defaults,ranges,runnerSizes:[300,400,450,500],drawerFromRunner:true,drawerWidthFromRunner:true,drawerSideThickness:18,previewFloorInset:5}});

  function forId(id) {
    if (typeof id !== 'string' || !Object.hasOwn(profiles, id)) throw new Error('نسخة قواعد B2 غير معروفة. افتح الملف من نسخة تدعم القواعد دي.');
    return profiles[id];
  }

  function validateSaved(raw, hasB2) {
    if (raw == null) return hasB2 ? {schema:1, b2:currentId} : null;
    if (typeof raw !== 'object' || Array.isArray(raw) || raw.schema !== 1 || Object.keys(raw).some(k => !['schema','b2','b2Workshop'].includes(k))) {
      throw new Error('نسخة قواعد مراجعة المطبخ غير مدعومة.');
    }
    // Validate versions rather than silencing unknown profiles from newer projects.
    const active = forId(raw.b2);
    if(!active.workshop && raw.b2Workshop != null) throw new Error('إعدادات الورشة لا تتوافق مع نسخة القواعد.');
    if(!hasB2)return null;
    return active.workshop ? {schema:1,b2:active.id,b2Workshop:validateWorkshop(raw.b2Workshop, active)} : {schema:1,b2:active.id};
  }

  function validateWorkshop(raw, active=forId(workshopId)) {
    if (!raw || typeof raw!=='object' || Array.isArray(raw) || Object.keys(raw).length!==Object.keys(active.defaults).length) throw Error('إعدادات B2 غير كاملة.');
    if (!['side','under'].includes(raw.mount)) throw Error('اختار نوع المجر.');
    const n={mount:raw.mount};
    for(const [key,[min,max]] of Object.entries(active.ranges)){
      if(typeof raw[key]!=='number'||!Number.isFinite(raw[key])||raw[key]<min||raw[key]>max)throw Error('راجع المقاسات: قيمة فاضية أو خارج نطاق المعاينة.');
      n[key]=Math.round(raw[key]*1000)/1000;
    }
    if(n.reliefWidth>n.frontRail||n.grooveSetback+n.grooveWidth>n.rearRail)throw Error('الخلع أو المجرى أكبر من حدود المراية.');
    return n;
  }

  function projectProfile(project) {
    return forId(project?.reviewProfiles?.b2 ?? currentId);
  }

  function railSpan(width, profile = forId(currentId)) {
    return Math.round((width - 2 * profile.material.carcassThickness) * 1000) / 1000;
  }

  function drawerWidths(unitWidth,values,profile=forId(workshopId)){
    const key=values.mount==='side'?'side':'under',inside=railSpan(unitWidth,profile),left=values[key+'Left'],right=values[key+'Right'],sideThickness=profile.drawerSideThickness,cut=n=>Math.round(n*1000)/1000;
    const outside=cut(inside-left-right),frontBack=cut(outside-2*sideThickness);
    return {inside,left,right,outside,sideThickness,frontBack,floor:cut(frontBack+2*profile.previewFloorInset)};
  }

  function reviewWidth(width, profile = forId(currentId)) {
    return typeof width === 'number' && Number.isFinite(width) && width >= profile.widthReviewRange[0] && width <= profile.widthReviewRange[1];
  }

  return Object.freeze({currentId, workshopId, forId, validateSaved, validateWorkshop, projectProfile, railSpan, drawerWidths, reviewWidth});
});
