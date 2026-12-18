/* Shared between the two WebExtensions and the Windows view. No remote code. */
globalThis.Vaaj = (() => {
  const sources = ['abadis','oxford','cambridge','movie'];
  const names = ['دیکشنری آبادیس','دیکشنری آکسفورد','دیکشنری کمبریج','دیدن جمله در فیلم'];
  const desktop = !!globalThis.chrome?.webview?.postMessage && !globalThis.chrome?.runtime?.id;
  const defaults = {
    width: 470, height: 565, custom: true, persian: true, keys: sources.map((_,i) => (desktop?'Ctrl+Alt+':'Alt+') + (i+1))
  };
  const clean = s => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\s]+/gu,' ').trim();
  const word = s => clean(s).replace(/^[^\p{L}\d]+|[^\p{L}\p{M}\d+#]+$/gu,'');
  const phrase = s => (clean(s).match(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g)||[]).length >= 2;
  const validKey = s => /^(?:Ctrl\+(?:Alt\+)?(?:Shift\+)?|Alt\+(?:Shift\+)?)(?:[A-Z0-9]|F(?:[1-9]|1[0-2]))$/.test(s);
  function hotkey(e){
    if (e.metaKey || e.getModifierState?.('AltGraph')) return '';
    const k=e.code.replace(/^(Key|Digit)/,'');
    const v=(e.ctrlKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+k;
    return validKey(v)?v:'';
  }
  function options(raw={}){
    raw=raw||{};
    const clamp=(v,d,l,h)=>Number.isInteger(v)?Math.min(h,Math.max(l,v)):d;
    return {
      width:clamp(raw.width,defaults.width,360,950),height:clamp(raw.height,defaults.height,380,970),
      custom:raw.custom!==false,persian:raw.persian!==false,
      keys:Array.isArray(raw.keys)&&raw.keys.length===4&&raw.keys.every(validKey)&&new Set(raw.keys).size===4?[...raw.keys]:[...defaults.keys]
    };
  }
  const en = s => encodeURIComponent(s).replace(/'/g,'%27');
  function url(src,q){
    const w=word(q).toLowerCase().replace(/’/g,"'");
    const slug=en(w.replace(/\s+/g,'-'));
    switch(src){
      case 'abadis': return 'https://abadis.ir/'+(/[\u0600-\u06ff]/u.test(w)?'fatoen/':'entofa/')+slug+'/';
      case 'oxford': return 'https://www.oxfordlearnersdictionaries.com/search/english/?q='+en(w);
      case 'cambridge': return 'https://dictionary.cambridge.org/dictionary/english/'+slug;
      case 'movie': return 'https://getyarn.io/yarn-find?text='+en(word(q).replace(/’/g,"'"));
      case 'cafe': return 'https://clip.cafe/s/'+slug;
      default: throw Error('منبع نامعتبر است.');
    }
  }
  const hosts=['abadis.ir','www.oxfordlearnersdictionaries.com','dictionary.cambridge.org','getyarn.io','clip.cafe','y.getyarn.io','y.yarn.co'];
  function allowed(link) {
    try {
      const u=new URL(link);
      return u.protocol==='https:' && !u.username && !u.password && !u.port && hosts.includes(u.hostname);
    } catch {return false}
  }
  return {sources,names,desktop,defaults,clean,word,phrase,hotkey,options,url,allowed};
})();
