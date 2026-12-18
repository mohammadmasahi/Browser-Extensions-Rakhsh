/* Parse only an inert document. Never insert material from other sites into the UI. */
globalThis.Reader = (() => {
  const {clean,allowed,url} = Vaaj;
  const txt = n => clean(n?.textContent);
  const one = (n,sel) => txt(n.querySelector(sel));
  const all = (n,sel) => Array.from(n.querySelectorAll(sel));
  const unique = a => [...new Set(a.filter(Boolean))];
  const short = (s,max=460) => s.length>max?s.slice(0,max-1)+'…':s;
  function parse(html){
    const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'">`;
    // Neutralize common resource and event attributes before parsing to avoid network activity
    // and CSP noise. Security still relies on the inert document, CSP and text-only rendering.
    const inert=html.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,'').replace(/<base\b[^>]*>/gi,'')
      .replace(/(\s)(on\w+|style|src|srcset|poster|autoplay)(\s*=)/gi,'$1data-vaaj-$2$3');
    const d=new DOMParser().parseFromString(policy+inert,'text/html');
    for(const n of all(d,'script,style,noscript,svg,iframe,object,form,link,template')) n.remove();
    return d;
  }
  function direct(el){
    if (!el) return '';
    return clean(Array.from(el.childNodes).filter(n=>n.nodeType===3).map(txt).join(' '));
  }
  const normalized=s=>s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u200c]/gu,'').replace(/[^\p{L}\d]+/gu,' ').trim();
  // Count each example once. Break ties in the order used by Abadis.
  function rank(meanings,examples){
    const rows=examples.map(x=>' '+normalized(x)+' ');
    const ranked=meanings.map((label,i)=>{
      const key=normalized(label.replace(/\([^)]*\)/g,' '));
      const root=key.replace(/( کردن| شدن| دادن| بودن|یدن|دن|تن)$/u,(m)=>key.length-m.length>=3 ? (m==='یدن'?'ی':m[0]===' '?'':m[0]) : m);
      const hits=key.length>1 ? rows.filter(r=>r.includes(' '+key+' ') || (root.length>=3 && (r.includes(' '+root)||r.includes(' می'+root)||r.includes(' می '+root)))).length : 0;
      return {label,hits,i};
    });
    return ranked.sort((a,b)=>b.hits-a.hits || a.i-b.i);
  }
  function abadis(d){
    const box=d.querySelector('main .boxMain, .boxMain');
    if(!box) return null;
    const reverse=box.classList.contains('boxFaEn');
    const parts={};
    for(const b of all(box,':scope > b')){
      let line='';
      for(let n=b.nextSibling;n && !/^(HR|B|DIV|BR)$/.test(n.nodeName);n=n.nextSibling) line+=' '+txt(n);
      parts[txt(b).replace(/[:：]/g,'').trim()]=clean(line).replace(/^[:：]\s*/,'');
    }
    const examples=[];
    const evidence=[];
    for(const n of all(d,'main .anaTermMean').slice(0,55)){
      const translations=all(n,'.tm').map(direct).filter(Boolean);
      const fa=translations[0]||direct(n);
      if(!fa)continue;
      evidence.push(fa);
      const en=txt(n.previousElementSibling).replace(/^\s*\d+\.\s*/,'');
      if(en && /[a-z]/i.test(en) && examples.length<3 && en.length<200)examples.push({text:en,fa:short(fa,230)});
    }
    const raw=parts['معنی']||parts['معنی فارسی']||parts['معانی دیگر']||direct(box).replace(/^:\s*/,'');
    const entries=reverse?all(box,'l[w], l').map(txt) : raw.split(/\s*\d+\s*[-–)]\s*|[،؛]/u).map(s=>s.trim()).filter(s=>/[\u0600-\u06FF]/u.test(s));
    const meanings=unique(entries).slice(0,32);
    if(!meanings.length)return null;
    const ranked=rank(meanings,evidence);
    const def=unique(all(d,'.anaRel').map(n=>{
      const b=n.querySelector('b');
      if(!b || !txt(b).includes('تعریف'))return '';
      let v='';
      for(let c=b.nextSibling;c && c.nodeName!=='BR';c=c.nextSibling)v+=' '+txt(c);
      return clean(v);
    })).slice(0,2);
    return {
      title:one(box,'h1'),phonetic:all(box,'#pho').map(direct).join(' ').replace(/\/\//g,'/  /'),
      primary:short(ranked[0].label,190),supported:ranked[0].hits>0,
      others:short(ranked.slice(1,10).map(x=>x.label).join(reverse?', ':'، '),340),
      extra:parts['معانی دیگر']!==raw?short(parts['معانی دیگر']||''):'',
      definitions:def.map(text=>({text:short(text)})),examples,reverse
    };
  }
  function english(d,ox){
    const root=d.querySelector(ox?'#entryContent, .entry, #entry':' .entry-body, .pr.dictionary, .dictionary')||d;
    const seen=new Set(),definitions=[];
    for(const n of all(root,ox?'.sense .def, span.def':'.def-block .def, .ddef_d')){
      const text=txt(n).replace(/:$/,'');
      if(!text || seen.has(text))continue;
      const area=n.closest(ox?'.sense':'.def-block');
      const example=area && one(area,ox?'.examples .x, .examples li':'.examp .eg, .dexamp .deg');
      seen.add(text); definitions.push({text:short(text),example:short(example||'',200)});
      if(definitions.length===5) break;
    }
    if(!definitions.length) return null;
    let phonetic=one(root,ox?'.phons_br .phon, .phon':'.uk .ipa, .ipa');
    if(phonetic && !phonetic.startsWith('/'))phonetic='/'+phonetic+'/';
    return {title:one(d,ox?'h1.headword, .headword':'.hw.dhw, .headword .hw, .di-title .hw'),phonetic,
      pos:one(root,ox?'.pos':'.pos.dpos, .pos'),definitions,examples:[]};
  }
  function clips(d,cafe,q){
    const rows=all(d,cafe?'.searchResultClip':'.card'), list=[],seen=new Set();
    const host=cafe?'https://clip.cafe':'https://getyarn.io';
    for(const row of rows){
      const a=row.querySelector(cafe?'a.smallClipContainer[href]':'a[href*="/yarn-clip/"]');
      if(!a)continue;
      const link=new URL(a.getAttribute('href'),host+'/');
      if(link.origin!==host || seen.has(link.href))continue;
      if(cafe?!/^\/[^/]+\/[^/]+\/?$/.test(link.pathname):!/^\/yarn-clip\/[a-f0-9-]{36}\/?$/i.test(link.pathname))continue;
      const caption=row.querySelector(cafe?'.clipTrans':'.transcript');
      if(!caption)continue;
      for(const br of all(caption,'br'))br.replaceWith(' ');
      const line=txt(caption).replace(/^Transcript:\s*/i,'');
      const needle=normalized(q), spoken=normalized(line);
      if(!needle||!(' '+spoken+' ').includes(' '+needle+' '))continue;
      seen.add(link.href);
      list.push({source:cafe?'Clip.Cafe':'Yarn',link:link.href,title:one(row,cafe?'.clipMovie':'.title'),
        caption:short(line,395),exact:spoken===needle});
      if(list.length===12)break;
    }
    return list.sort((a,b)=>Number(b.exact)-Number(a.exact));
  }
  function media(d,clip){
    const hosts=clip.source==='Yarn'?['y.getyarn.io','y.yarn.co']:['clip.cafe'];
    for(const el of all(d,'meta[property^="og:video"][content],video source[data-vaaj-src],video[data-vaaj-src]')){
      const v=el.getAttribute('content')||el.getAttribute('data-vaaj-src');
      if(!v)continue;
      const u=new URL(v,clip.link);
      if(allowed(u.href)&&hosts.includes(u.hostname)&&/\.mp4$/i.test(u.pathname))return u.href;
    }
    return '';
  }
  const cache=new Map();
  async function load(link,signal,fetchText){
    if(!allowed(link))throw Error('این نشانی معتبر نیست.');
    const previous=cache.get(link);
    if(previous && Date.now()-previous.at<300000)return parse(previous.html);
    const html=await fetchText(link,signal);
    if(signal?.aborted)throw new DOMException('Aborted','AbortError');
    if(!html || html.length>4500000)throw Error('پاسخ سایت قابل خواندن نیست.');
    if(cache.size>=12)cache.delete(cache.keys().next().value);
    cache.set(link,{at:Date.now(),html});
    return parse(html);
  }
  async function search(src,q,signal,fetchText){
    const d=await load(url(src,q),signal,fetchText);
    if(src==='movie'||src==='cafe')return clips(d,src==='cafe',q);
    const result=src==='abadis'?abadis(d):english(d,src==='oxford');
    if(!result)throw Error('مدخل قابل خواندن پیدا نشد. املای واژه را بررسی کنید یا صفحهٔ منبع را ببینید.');
    return result;
  }
  async function video(clip,signal,fetchText){
    return media(await load(clip.link,signal,fetchText),clip);
  }
  return {parse,abadis,english,clips,media,search,video,rank};
})();
