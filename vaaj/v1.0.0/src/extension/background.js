/* Chromium uses a service worker, Firefox uses a nonpersistent background page. */
if(typeof importScripts==='function')importScripts('common.js');
const api=globalThis.browser||chrome;
const {sources,names,options,clean,phrase}=Vaaj;
const native=api.menus||api.contextMenus;
async function rebuild(){
  await native.removeAll();
  for(let i=0;i<4;i++){
    const item={id:sources[i],title:names[i],contexts:i===3?['selection']:['page','selection','editable','link']};
    if(globalThis.browser?.menus && (i===1||i===2))item.icons={16:'img/'+sources[i]+'.png'};
    native.create(item);
  }
  native.create({id:'prefs',title:'تنظیمات واژ',contexts:['page','selection','editable','link']});
}
api.runtime.onInstalled.addListener(rebuild);
if(globalThis.browser?.menus?.onShown){
  browser.menus.onShown.addListener(async info=>{
    await browser.menus.update('movie',{visible:phrase(info.selectionText)});
    await browser.menus.refresh();
  });
}
async function launch(src,raw){
  const q=clean(raw);
  if(!sources.includes(src))src='abadis';
  const config=options((await api.storage.local.get('config')).config);
  // Keep the text out of browser history and remove the one-time message on receipt.
  const key='launch_'+crypto.randomUUID();
  await api.storage.session.set({[key]:{src,q:q.slice(0,321)}});
  try{
    await api.windows.create({url:api.runtime.getURL('index.html#'+key),type:'popup',
      width:config.width,height:config.height});
  }catch(e){await api.storage.session.remove(key);throw e}
}
api.runtime.onMessage.addListener((msg,sender,send)=>{
  if(sender.id!==api.runtime.id || msg?.op!=='lookup' || !sources.includes(msg.src) || typeof msg.q!=='string')return;
  launch(msg.src,msg.q).then(()=>send(true),()=>send(false));
  return true;
});
native.onClicked.addListener(async(info,tab)=>{
  if(info.menuItemId==='prefs'){api.runtime.openOptionsPage();return}
  let q=info.selectionText;
  if(!q && tab?.id!=null){
    try{q=await api.tabs.sendMessage(tab.id,{op:'getWord'},{frameId:info.frameId||0})}catch{}
  }
  await launch(info.menuItemId,q);
});
api.action.onClicked.addListener(()=>launch('abadis',''));
