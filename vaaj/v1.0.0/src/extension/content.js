(()=>{
  'use strict';
  const api=globalThis.browser||chrome;
  const {sources,names,options,clean,phrase,hotkey}=Vaaj;
  const logos=__LOGOS__;
  let config=options(), mouse=null, last='', menu=null;
  api.storage.local.get('config').then(r=>config=options(r.config)).catch(()=>{});
  api.storage.onChanged.addListener((changes,storage)=>{
    if(storage==='local' && changes.config)config=options(changes.config.newValue);
  });
  const blocked=n=>n?.matches?.('input[type=password],input[autocomplete*=password],input[autocomplete=one-time-code]');
  const fields=n=>n instanceof HTMLInputElement||n instanceof HTMLTextAreaElement;
  const textSelection=n=>{
    if(blocked(n))return '';
    if(fields(n) && n.selectionStart!=null)return clean(n.value.slice(n.selectionStart,n.selectionEnd));
    return clean(window.getSelection()?.toString());
  };
  function around(s,at){
    if(!s || at<0)return '';
    const from=Math.max(0,at-130);
    for(const m of s.slice(from,at+130).matchAll(/[\p{L}\d][\p{L}\p{M}\d\u200c]*(?:['’‑-][\p{L}\p{M}\d\u200c]+)*/gu)){
      if(m.index+from<=at && at<=m.index+from+m[0].length)return {s:m[0],start:from+m.index};
    }
    return '';
  }
  function pointed(x,y){
    try{
      const p=document.caretPositionFromPoint?.(x,y);
      const r=p?null:document.caretRangeFromPoint?.(x,y);
      const node=p?.offsetNode||r?.startContainer, offset=p?.offset??r?.startOffset;
      if(node?.nodeType!==Node.TEXT_NODE || node.parentElement?.closest('script,style,[aria-hidden=true]'))return '';
      const word=around(node.data,offset);
      if(!word)return '';
      const range=document.createRange();range.setStart(node,word.start);range.setEnd(node,word.start+word.s.length);
      const inside=Array.from(range.getClientRects()).some(b=>x>=b.left-1&&x<=b.right+1&&y>=b.top-1&&y<=b.bottom+1);
      return inside?word.s:'';
    }catch{return ''}
  }
  function target(n,xy){
    if(blocked(n))return '';
    const selected=textSelection(n);
    if(selected)return selected;
    if(fields(n) && n.selectionStart!=null)return around(n.value,n.selectionStart)?.s||'';
    return xy?pointed(xy.x,xy.y):'';
  }
  function run(src,q){
    close();
    if(!q)return;
    api.runtime.sendMessage({op:'lookup',src,q:q.slice(0,321)}).catch(()=>{});
  }
  function close(){if(menu){menu.remove();menu=null;}}
  function show(x,y,q){
    close();
    const host=document.createElement('div');menu=host;
    const style=(k,v)=>host.style.setProperty(k,v,'important');
    for(const [k,v] of Object.entries({all:'initial',position:'fixed',display:'block',top:'0',left:'0','z-index':'2147483647',width:'max-content',height:'auto',direction:'rtl',visibility:'visible',opacity:'1','pointer-events':'auto'}))style(k,v);
    const shadow=host.attachShadow({mode:'closed'});
    const css=document.createElement('style');css.textContent=
    'section{box-sizing:border-box;width:min(298px,96vw);max-height:94vh;overflow:auto;background:white;color:#19363b;border:1px solid #d5e0dc;box-shadow:0 12px 42px #092f3438,0 2px 6px #092f3410;border-radius:15px;padding:6px;direction:rtl;font:14px/1.6 Tahoma,Arial,sans-serif;text-align:right}'+
    'button{background:white;border:0;border-radius:9px;font:inherit;color:inherit;width:100%;display:flex;align-items:center;gap:8px;cursor:pointer;padding:9px 10px;text-align:right;outline:none}'+
    'button:hover,button:focus-visible{background:#e2f4eb;color:#075957}img{width:17px;height:17px;border-radius:3px}'+
    'kbd{font:600 11px/1.5 Arial,sans-serif;direction:ltr;margin-right:auto;color:#486467;border:1px solid #dae4e0;border-radius:6px;padding:2px 6px}'+
    'div{font:600 14px/1.5 Tahoma,Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:7px 10px 9px;border-bottom:1px solid #e6eeeb;margin:0 0 4px;color:#075957}'+
    'small{display:block;color:#54696b;padding:6px 10px;font-size:11px;border-top:1px solid #e6eeeb;margin-top:3px}';
    const panel=document.createElement('section');panel.setAttribute('role','menu');panel.setAttribute('aria-label','واژ');
    const headline=document.createElement('div');headline.dir='auto';headline.textContent=q.slice(0,90);panel.append(headline);
    const buttons=[];
    for(let i=0;i<4;i++){
      if(i===3&&!phrase(q))continue;
      const b=document.createElement('button');buttons.push(b);b.type='button';b.setAttribute('role','menuitem');
      if(i===1||i===2){const img=document.createElement('img');img.src=logos[sources[i]];img.alt='';b.append(img)}
      b.append(names[i]);const key=document.createElement('kbd');key.textContent=config.keys[i];b.append(key);
      b.addEventListener('click',e=>{if(e.isTrusted)run(sources[i],q)});panel.append(b);
    }
    const tip=document.createElement('small');tip.textContent='منوی مرورگر با Alt و راست‌کلیک';panel.append(tip);
    panel.addEventListener('mousedown',e=>e.preventDefault());
    panel.addEventListener('keydown',e=>{
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const i=buttons.indexOf(shadow.activeElement);
      buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus({preventScroll:true});
    });
    shadow.append(css,panel);document.documentElement.append(host);
    const box=host.getBoundingClientRect();
    style('left',Math.max(3,Math.min(x,innerWidth-box.width-6))+'px');
    style('top',Math.max(3,Math.min(y,innerHeight-box.height-6))+'px');
    if(!window.getSelection()?.toString()&&!fields(document.activeElement))buttons[0].focus({preventScroll:true});
  }
  document.addEventListener('mousemove',e=>{mouse={x:e.clientX,y:e.clientY}},true);
  document.addEventListener('contextmenu',e=>{
    if(!e.isTrusted||e.target===menu)return;
    close();last='';
    const n=e.composedPath()[0];
    if(blocked(n))return;
    last=target(n,{x:e.clientX,y:e.clientY});
    if(!last||!config.custom||e.altKey||e.shiftKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();e.stopPropagation();show(e.clientX,e.clientY,last);
  },true);
  document.addEventListener('keydown',e=>{
    if(menu && e.key==='Escape'){e.preventDefault();close();return;}
    if(!e.isTrusted||e.isComposing||e.repeat)return;
    const index=config.keys.indexOf(hotkey(e));
    if(index<0)return;
    const q=menu?last:target(e.composedPath()[0],mouse);
    if(!q)return;
    e.preventDefault();e.stopPropagation();run(sources[index],q);
  },true);
  document.addEventListener('pointerdown',e=>{if(menu && e.target!==menu)close()},true);
  window.addEventListener('blur',close);window.addEventListener('resize',close);
  window.addEventListener('scroll',close,true);
  api.runtime.onMessage.addListener((msg,sender,send)=>{
    if(msg?.op==='getWord' && sender.id===api.runtime.id)send(last.slice(0,321));
  });
})();
