(()=>{
  'use strict';
  const {sources,names,desktop,defaults,options,clean,word,phrase,url,hotkey}=Vaaj;
  const $=id=>document.getElementById(id);
  const el=(tag,cls='',value='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
  const make=(parent,tag,cls='',value='',dir='')=>{const n=el(tag,cls,value);if(dir)n.dir=dir;parent.append(n);return n};
  const button=(p,label,fn,cls='text')=>{const n=make(p,'button',cls,label);n.type='button';n.onclick=fn;return n};
  const link=(p,label,href,cls='')=>{
    if(!Vaaj.allowed(href))return;
    const a=make(p,'a',cls,label);a.href=href;a.target='_blank';a.rel='noreferrer noopener';
    a.onclick=e=>{e.preventDefault();Bridge.open(href)};
  };
  const fa=n=>String(n).replace(/\d/g,x=>'۰۱۲۳۴۵۶۷۸۹'[+x]);
  const result=$('result'), query=$('query'), links=$('links');
  let config=options(),active='abadis',req=null,player=null,timer,record=-1,keys=[];
  function notice(msg){
    $('notice').textContent=msg;$('notice').hidden=false;clearTimeout(timer);
    timer=setTimeout(()=>$('notice').hidden=true,4200);
  }
  function stop(){
    if(player){player.onerror=null;player.pause();player.removeAttribute('src');player.load();player=null;}
  }
  function status(p,msg,kind='wait',retry){
    const box=make(p,'div','status '+kind,msg);
    if(retry)button(box,'تلاش دوباره',retry);
    return box;
  }
  function keyRow(container,i,key,editable=false){
    const row=make(container,'div','shortcut');
    const label=make(row,'span','keyname');
    if(i===1||i===2){const img=make(label,'img');img.src='img/'+sources[i]+'.png';img.alt=''}
    label.append(names[i]);
    if(editable){
      const b=button(row,key,()=>{
        cancelRecord();record=i;b.textContent='فشار دهید…';b.classList.add('recording');
        $('feedback').textContent='';
      },'capture');
      b.onblur=()=>{if(record===i)cancelRecord()};
      b.setAttribute('aria-label','میان‌بر '+names[i]+' '+key);
    }else make(row,'kbd','',key);
  }
  function welcome(info=''){
    result.replaceChildren();links.replaceChildren();
    const box=make(result,'div','welcome');
    make(box,'h1','',info || 'از یک واژه شروع کنید');
    make(box,'p','',desktop?'در Word یا یک ویرایشگر، متن را انتخاب کنید و میان‌بر بزنید. می‌توانید اینجا هم تایپ کنید.':'روی یک واژه راست‌کلیک کنید یا متن را انتخاب کنید و میان‌بر بزنید. برای دیدن دیالوگ، چند کلمهٔ انگلیسی انتخاب کنید.');
    config.keys.forEach((v,i)=>keyRow(box,i,v));
    if(!desktop)make(result,'p','hint',config.custom?'برای منوی اصلی مرورگر، Alt را نگه دارید و راست‌کلیک کنید.':'منوی اصلی مرورگر فعال است.');
    else make(result,'p','hint','با بستن پنجره، واژ کنار ساعت می‌ماند. برای خروج روی نماد آن راست‌کلیک کنید.');
  }
  function title(p,data,q){
    if(!data.phonetic&&!data.pos&&(!data.title||data.title===q))return;
    const h=make(p,'div','headline');
    make(h,'span','headword',data.title||q,'auto');
    if(data.pos)make(h,'span','pos',data.pos);
    if(data.phonetic)make(h,'span','pron',data.phonetic);
  }
  function meaning(p,data,compact=false){
    const b=make(p,'div','meaning');
    make(b,'div','eyebrow',compact?'ترجمهٔ آبادیس':data.supported?'معنی پیشنهادی از روی مثال‌ها':'معنی پیشنهادی آبادیس');
    make(b,'div','primaryWord',data.primary,'auto');
    if(data.others)make(b,'div','others',data.others,'auto');
    if(data.extra&&!compact){
      const more=make(b,'details');
      make(more,'summary','','معانی بیشتر');make(more,'p','',data.extra,'auto');
    }
  }
  function definitions(p,data){
    if(data.definitions.length){
      make(p,'h2','','تعریف انگلیسی');
      const box=make(p,'div','box');
      data.definitions.forEach(({text,example},i)=>{
        const block=make(box,'div','definition','','ltr');
        make(block,'span','index',String(i+1));
        block.append(text);
        if(example)make(block,'p','sample',example);
      });
    }
    if(data.examples.length){
      make(p,'h2','','مثال‌ها');
      const box=make(p,'div','box');
      data.examples.forEach(x=>{
        const row=make(box,'div','example','','ltr');
        make(row,'div','',x.text);make(row,'div','trans',x.fa,'rtl');
      });
    }
  }
  function newSearch(src,q){
    $('notice').hidden=true;req?.abort();stop();req=new AbortController();
    result.replaceChildren();links.replaceChildren();
    active=src;query.value=q;
    for(const n of $('sources').children)n.setAttribute('aria-pressed',String(n.dataset.src===active));
    window.scrollTo(0,0);
    return req.signal;
  }
  async function lookup(src=active,raw=query.value){
    if(!sources.includes(src))src='abadis';
    const q=clean(raw);
    const signal=newSearch(src,q.length<=320?q:'');
    if(!q){welcome();query.focus();return;}
    if(q.length>320 || !word(q) || word(q)==='..'){welcome('یک متن کوتاه‌تر و معتبر انتخاب کنید.');return;}
    if(src==='movie'){
      if(!phrase(q)){status(result,'برای فیلم، یک عبارت یا جمله با دست‌کم دو کلمهٔ انگلیسی وارد کنید.','');return;}
      return movies(q,signal);
    }
    if(q.length>110){status(result,'برای دیکشنری، یک واژه یا عبارت کوتاه‌تر انتخاب کنید. برای دیالوگ روی «فیلم» بزنید.','');return;}
    if(src!=='abadis' && !/[a-z]/i.test(q)){
      status(result,'برای این منبع یک واژهٔ انگلیسی وارد کنید. برای ترجمه از فارسی گزینهٔ آبادیس را بزنید.','');
      button(result,'جست‌وجو در آبادیس',()=>lookup('abadis',q),'primary');return;
    }
    link(links,'مدخل '+names[sources.indexOf(src)].replace('دیکشنری ',''),url(src,q));
    const top=make(result,'div'),summary=make(result,'div'),main=make(result,'div');
    if(src!=='abadis'&&config.persian){
      link(links,'ترجمه در آبادیس',url('abadis',q));
      status(summary,'دریافت ترجمهٔ فارسی…');
      Reader.search('abadis',q,signal,Bridge.fetchText).then(data=>{
        if(signal.aborted)return;
        summary.replaceChildren();meaning(summary,data,true);
      }).catch(()=>{if(!signal.aborted){summary.replaceChildren();make(summary,'p','hint','ترجمهٔ آبادیس در دسترس نیست.')}});
    }
    status(main,'جست‌وجو در '+names[sources.indexOf(src)]+'…');
    try{
      const data=await Reader.search(src,q,signal,Bridge.fetchText);
      if(signal.aborted)return;
      main.replaceChildren();title(top,data,q);
      if(src==='abadis')meaning(summary,data);
      definitions(main,data);
    }catch(e){
      if(signal.aborted)return;
      main.replaceChildren();status(main,e.message,'error',()=>lookup(src,q));
    }
  }
  function movies(q,signal){
    const panels={},errors={},list={movie:null,cafe:null};
    const area=make(result,'div'), controls=make(result,'div','control'), info=make(result,'p','hint');
    const filters=make(controls,'div','filters');
    let source='',at=0,ticket=0;
    link(links,'جست‌وجو در Yarn',url('movie',q));link(links,'جست‌وجو در Clip.Cafe',url('cafe',q));
    const counter=make(controls,'span','');
    const buttons=make(controls,'div','row');
    const prev=button(buttons,'قبلی',()=>play(source,at-1),'');
    const next=button(buttons,'بعدی',()=>play(source,at+1),'');
    function update(){
      for(const src of Object.keys(panels)){
        panels[src].disabled=!list[src]?.length;
        panels[src].classList.toggle('current',source===src);
        panels[src].title=errors[src]||'';
      }
      const count=list[source]?.length||0;
      counter.textContent=count?fa(at+1)+' از '+fa(count):'';
      buttons.hidden=count<2;counter.hidden=!count;
      info.textContent=Object.entries(errors).filter(()=>count>0).map(([k])=>(k==='movie'?'Yarn':'Clip.Cafe')+' نتیجه‌ای نداشت.').join(' ');
    }
    async function play(src,i){
      const arr=list[src];if(!arr?.length)return;
      stop();area.replaceChildren();source=src;at=(i+arr.length)%arr.length;update();
      const seq=++ticket;
      const item=arr[at];
      const box=make(area,'div','videoBox');
      status(box,'در حال دریافت کلیپ…');
      make(area,'p','caption',item.caption,'ltr');
      const subtitle=make(area,'div','movieName','','ltr');
      link(subtitle,item.title||item.source,item.link,'clip-link');
      const fail=()=>{
        if(signal.aborted||seq!==ticket)return;
        box.replaceChildren();
        const error=status(box,'پخش این کلیپ در دسترس نیست. کلیپ بعدی یا منبع دیگر را امتحان کنید.','');
        link(error,'مشاهدهٔ صفحهٔ کلیپ',item.link);
      };
      try{
        const file=await Reader.video(item,signal,Bridge.fetchText);
        if(signal.aborted||seq!==ticket)return;
        if(!file){fail();return;}
        box.replaceChildren();player=make(box,'video');
        const video=player;video.controls=true;video.playsInline=true;video.loop=true;video.dir='ltr';
        video.onerror=fail;video.src=file;
        video.play().catch(()=>{if(!video.error && seq===ticket && !signal.aborted)notice('برای پخش با صدا، دکمهٔ پخش را بزنید.')});
      }catch{fail()}
    }
    status(area,'جست‌وجوی دیالوگ در دو منبع…');
    for(const src of ['movie','cafe']){
      panels[src]=button(filters,src==='movie'?'Yarn':'Clip.Cafe',()=>play(src,0),'');
      panels[src].disabled=true;
      Reader.search(src,q,signal,Bridge.fetchText).then(rows=>{
        list[src]=rows;
        if(!rows.length)errors[src]='جملهٔ منطبق پیدا نشد.';
      }).catch(e=>{list[src]=[];errors[src]=e.message}).finally(()=>{
        if(signal.aborted)return;
        if(!source && list[src].length)play(src,0);
        else if(!source && list.cafe && list.movie){
          area.replaceChildren();
          status(area,'Yarn — '+errors.movie+'  |  Clip.Cafe — '+errors.cafe+' عبارت کوتاه‌تری را امتحان کنید.','error',()=>lookup('movie',q));
        }
        update();
      });
    }
    update();
  }
  function cancelRecord(){
    if(record<0)return;
    const b=$('shortcuts').querySelector('.recording');
    if(b){b.textContent=keys[record];b.classList.remove('recording');}
    record=-1;
  }
  function populate(o){
    cancelRecord();keys=[...o.keys];$('shortcuts').replaceChildren();keys.forEach((k,i)=>keyRow($('shortcuts'),i,k,true));
    for(const id of ['width','height']){
      const range=$(id);range.value=o[id];
      range.oninput=()=>document.querySelector('output[for="'+id+'"]').textContent=range.value+' px';
      range.oninput();
    }
    $('custom').checked=o.custom;$('persian').checked=o.persian;$('feedback').textContent='';
  }
  function settings(visible){
    cancelRecord();$('gear').setAttribute('aria-expanded',String(visible));
    $('settings').hidden=!visible;$('lookup').hidden=visible;
    if(visible){player?.pause();populate(config)}
    else if(!query.value)welcome();
    window.scrollTo(0,0);
  }
  $('save').onclick=async()=>{
    cancelRecord();
    if(new Set(keys).size<4){$('feedback').textContent='برای هر گزینه یک میان‌بر متفاوت انتخاب کنید.';notice($('feedback').textContent);return;}
    const next=options({keys,width:+$('width').value,height:+$('height').value,custom:$('custom').checked,persian:$('persian').checked});
    try{
      $('save').disabled=true;
      await Bridge.save(next);
      config=next;settings(false);notice('تنظیمات ذخیره شد.');
      if(query.value && active!=='movie')lookup();
    }catch(e){$('feedback').textContent=e.message;notice(e.message)}
    finally{$('save').disabled=false}
  };
  $('gear').onclick=()=>settings($('settings').hidden);
  $('reset').onclick=()=>populate(defaults);
  $('back').onclick=()=>settings(false);
  $('search').onsubmit=e=>{e.preventDefault();lookup()};
  for(const n of $('sources').children)n.onclick=()=>lookup(n.dataset.src);
  $('customLine').hidden=desktop;
  $('pin').hidden=!desktop;
  $('pin').onclick=async()=>$('pin').setAttribute('aria-pressed',String(await Bridge.pin()));
  $('keyHint').textContent='روی هر میان‌بر بزنید و ترکیب جدید را با Ctrl یا Alt و یک حرف، عدد یا F1 تا F12 فشار دهید. Shift هم مجاز است. از کلیدهای رزروشده دوری کنید.';
  $('privacy').textContent='فقط متن جست‌وجو به منابع مربوط فرستاده می‌شود. برای فیلم، متن به Yarn و Clip.Cafe می‌رود. '+(desktop?'هنگام ثبت کلیدها، میان‌برهای سراسری موقتاً متوقف می‌شوند.':'اگر این منو را خاموش کنید، می‌توانید از زیرمنوی اصلی مرورگر استفاده کنید.');
  document.addEventListener('keydown',e=>{
    if(record>=0){
      e.preventDefault();e.stopPropagation();
      if(e.key==='Escape'){cancelRecord();return}
      if(/^(Control|Alt|Shift)(Left|Right)$/.test(e.code))return;
      const key=hotkey(e);
      if(!key){$('feedback').textContent='این ترکیب پشتیبانی نمی‌شود.';return;}
      keys[record]=key;cancelRecord();$('feedback').textContent='';return;
    }
    if(e.key==='Escape'){
      e.preventDefault();
      if(!$('settings').hidden)settings(false);else{stop();Bridge.hide()}
    }
    if($('settings').hidden){
      const i=config.keys.indexOf(hotkey(e));
      if(i>=0){e.preventDefault();lookup(sources[i])}
    }
  });
  function receive(m){
    if(m.hidden){player?.pause();return;}
    settings(false);lookup(m.src,m.q||'');
    if(m.message)notice(m.message);
  }
  Bridge.start(receive).then(m=>{
    config=options(m.config);
    if(m.request)receive(m.request);else{welcome();query.focus()}
    if(m.settings)settings(true);
    if(m.warning)notice(m.warning);
  }).catch(e=>status(result,e.message,'error'));
})();
