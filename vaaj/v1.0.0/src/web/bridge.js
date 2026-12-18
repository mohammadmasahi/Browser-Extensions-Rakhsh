globalThis.Bridge=(()=>{
  const {desktop,options,allowed}=Vaaj;
  const api=globalThis.browser||globalThis.chrome;
  // BEGIN WINDOWS
  const pending=new Map();
  let next=0, onLookup=()=>{};
  if(desktop){
    chrome.webview.addEventListener('message',e=>{
      const m=e.data;
      if(m.event==='lookup'){onLookup(m);return;}
      const item=pending.get(m.id);
      if(!item)return;
      pending.delete(m.id);
      clearTimeout(item.timer);
      if(m.error)item.reject(Error(m.error));else item.resolve(m.value);
    });
  }
  function rpc(op,args={}){
    return new Promise((resolve,reject)=>{
      const id=++next;
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('زمان پاسخ برنامه تمام شد.'));},24000);
      pending.set(id,{resolve,reject,timer});
      chrome.webview.postMessage({id,op,...args});
    });
  }
  // END WINDOWS
  async function start(handler){
    onLookup=handler;
    if(desktop)return rpc('start');
    const config=(await api.storage.local.get('config')).config;
    const token=location.hash.substring(1);
    let request=null;
    if(/^launch_[a-f0-9-]+$/.test(token)){
      request=(await api.storage.session.get(token))[token];
      await api.storage.session.remove(token);
    }
    return {config,request,settings:token==='settings'};
  }
  async function save(config){
    if(desktop)return rpc('save',{config});
    await api.storage.local.set({config:options(config)});
    if(location.hash!=='#settings'){
      try{
        const w=await api.windows.getCurrent();
        if(w.type==='popup')await api.windows.update(w.id,{width:config.width,height:config.height});
      }catch{}
    }
    return true;
  }
  async function fetchText(link,signal){
    if(!allowed(link))throw Error('نشانی غیرمجاز است.');
    if(desktop)return rpc('fetch',{link});
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),16000);
    const stop=()=>ctrl.abort();
    signal.addEventListener('abort',stop,{once:true});
    try{
      const response=await fetch(link,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if(!response.ok)throw Error('سایت پاسخ نداد (HTTP '+response.status+').');
      if(!allowed(response.url)||Number(response.headers.get('content-length'))>4500000)throw Error('پاسخ سایت قابل خواندن نیست.');
      return await response.text();
    }catch(e){
      if(ctrl.signal.aborted)throw Error('زمان انتظار برای پاسخ سایت تمام شد.');
      if(e instanceof TypeError)throw Error('اتصال به منبع برقرار نشد. اینترنت و مجوز دسترسی افزونه را بررسی کنید.');
      throw e;
    }finally{
      signal.removeEventListener('abort',stop);clearTimeout(timer);
    }
  }
  function open(link){
    if(!allowed(link))return;
    if(desktop)rpc('open',{link}).catch(()=>{});
    else api.tabs.create({url:link});
  }
  return {start,save,open,fetchText,hide:()=>desktop?rpc('hide'):window.close(),pin:()=>rpc('pin')};
})();
