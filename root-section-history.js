(()=>{'use strict';
 const $=id=>document.getElementById(id),body=document.body,query=new URLSearchParams(location.search);
 if(window.top!==window.self||!window.MihwarSectionHistory||!window.__hubMode||query.get('tool')==='1'||query.has('step'))return;
 const buttons={hub:'backhub',t1:'hubt1',t2:'hubt2',t3:'hubt3',t4:'hubt4',t5:'hubt5',t6:'hubt6'};
 const old=Object.fromEntries(Object.entries(buttons).map(([screen,id])=>[screen,$(id)?.onclick]));
 const nav=MihwarSectionHistory(screen=>{if(body.classList.contains('gated'))return;if(screen==='t5'||screen==='t6'){
  for(const k of ['hub','t2','t3','t4','t5','t6'])body.classList.toggle(k==='hub'?'hubmode':k+'mode',k===screen);window['__'+screen+'show']?.();window.scrollTo(0,0);
 }else old[screen]?.call($(buttons[screen]));});
 const transition=id=>{const e=$(id),fn=e?.onclick;if(!fn)return;e.onclick=function(event){const local=!body.classList.contains('gated');if(local&&nav.current===null)nav.start(window.__hubMode());const result=fn.call(this,event);if(local&&!body.classList.contains('gated'))nav.record(window.__hubMode());return result;};};
 for(const id of ['hubt1','hubt2','hubt3','hubt4','backhub','t2back','t3back','t4back','t5back','t6back'])transition(id);
 new MutationObserver(()=>{if(body.classList.contains('gated'))nav.stop();else if(nav.current===null)nav.start(window.__hubMode());}).observe(body,{attributes:true,attributeFilter:['class']});
 if(!body.classList.contains('gated'))nav.start(window.__hubMode());
})();
