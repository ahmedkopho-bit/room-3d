/* Local screen history. Keep drafts and credentials out of browser history. */
(()=>{'use strict';
 const field='mihwarScreenV1';
 window.MihwarSectionHistory=(restore)=>{
  let run=0,serial=0,live=false,current=null,applying=false;
  const screens=new Map(),entry=()=>history.state?.[field];
  const save=(method,id,previous=null)=>{try{history[method]({...history.state,[field]:{run,id,previous}},'');}catch{}};
  function start(screen){run++;serial=0;screens.clear();current=screen;live=true;screens.set(serial,screen);save('replaceState',serial);}
  function record(screen){if(applying||screen===current)return;if(!live){start(screen);return;}const old=entry();const previous=old?.run===run?old.id:null;current=screen;screens.set(++serial,screen);save('pushState',serial,previous);}
  function replace(screen){const m=entry();if(m?.run!==run)return;current=screen;screens.set(m.id,screen);}
  function back(){const m=entry();if(!live||m?.run!==run||!screens.has(m.previous))return false;history.back();return true;}
  function stop(){live=false;current=null;screens.clear();}
  addEventListener('popstate',()=>{const mark=entry();if(!live||mark?.run!==run||!screens.has(mark.id))return;const screen=screens.get(mark.id);if(screen===current)return;current=screen;applying=true;try{restore(screen);}finally{applying=false;}});
  return {start,record,replace,back,stop,get current(){return current;}};
 };
})();
