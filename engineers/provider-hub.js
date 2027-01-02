'use strict';
window.MihwarProviderHub=function mountProviderHub({container,request}){
 const make=(tag,text,classes)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(classes)el.className=classes;return el;};
 const home=make('div',null,'pa-home'),title=make('header',null,'pa-head');
 title.append(make('p','إدارة الأنظمة','pa-kicker'),make('h2','إدارة محور والمُسعِّر'),make('p','اختار النظام اللي عايز تديره.','pa-muted'));
 const choices=make('div',null,'pa-home-grid');
 const area=make('div',null,'pa-area');area.hidden=true;
 const bar=make('div',null,'pa-area-bar');const back=make('button','رجوع للوحة المزوّد');back.type='button';bar.append(back);
 const mihwarWrap=make('section'),mihwarSlot=make('div'),legacySlot=make('div'),pricingSlot=make('section');mihwarWrap.hidden=true;legacySlot.hidden=true;pricingSlot.hidden=true;mihwarWrap.append(mihwarSlot,legacySlot);area.append(bar,mihwarWrap,pricingSlot);
 const mihwar=window.MihwarProviderAdmin({container:mihwarSlot,request});
 const legacy=window.MihwarLegacyAdmin?.({container:legacySlot,request});
 const pricing=window.MihwarPricingAdmin?.({container:pricingSlot,request});
 function tile(icon,label,detail,run){
  const b=make('button',null,'pa-home-tile');b.type='button';const stamp=make('span',icon,'pa-home-icon');stamp.setAttribute('aria-hidden','true');
  const copy=make('span');copy.append(make('strong',label),make('small',detail));b.append(stamp,copy);b.onclick=run;return b;
 }
 const select=id=>{
  const active=id==='mihwar'?mihwar:pricing;
  if(!active||id==='pricing'&&pricingButton.disabled)return;
  home.hidden=true;area.hidden=false;mihwarWrap.hidden=id!=='mihwar';pricingSlot.hidden=id!=='pricing';back.focus();void active.load();
 };
 const mihwarButton=tile('م','محور','المهندسين وصلاحيات الأدوات',()=>select('mihwar'));
 const pricingButton=tile('س','المُسعِّر','الورش والفرق والاشتراكات',()=>select('pricing'));pricingButton.disabled=true;
 choices.append(mihwarButton,pricingButton);home.append(title,choices);container.classList.add('pa');container.append(home,area);
 function reset(focus=false){home.hidden=false;area.hidden=true;mihwarWrap.hidden=true;pricingSlot.hidden=true;if(focus)mihwarButton.focus();}
 back.onclick=()=>reset(true);
 return Object.freeze({show(){reset();title.querySelector('h2').setAttribute('tabindex','-1');title.querySelector('h2').focus({preventScroll:true});},
   setCapabilities(c){mihwar.enableEnrollment(c.engineerEnrollment);legacySlot.hidden=c.legacyAdmin!==true||!legacy;pricingButton.disabled=c.pricingAdmin!==true||!pricing;pricing?.enableAssignment(c.pricingAssignment,c.ownerIdentity);},
   clear(){mihwar.clear();legacy?.clear();legacySlot.hidden=true;pricing?.clear();pricingButton.disabled=true;reset();}
 });
};
