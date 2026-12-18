'use strict';

// ریشهٔ همهٔ درخواست‌ها ثابت است. هیچ نشانی دیگری از متن کاربر ساخته نمی‌شود.
const rishe_sayt = 'https://clip.cafe/';
const hadde_harf = 8000;
const hadde_jomle = 60;

// یکسان‌سازی فاصله‌ها و دو شکل رایج آپاستروف در متن و زیرنویس.
function pak_kardan(matn_vorudi) {
  return String(matn_vorudi ?? '').normalize('NFKC')
    .replace(/[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[’‘ʼ]/g, "'").replace(/\s+/g, ' ').trim();
}

// مرز کلمه مهم است. مثلاً «he» نباید با بخشی از «the» منطبق شود.
function kalame_ha(matn_vorudi) {
  return pak_kardan(matn_vorudi).toLowerCase().match(/[\p{L}\d]+(?:'[\p{L}\d]+)*/gu) ?? [];
}

// پاراگراف را در پایان جمله و انتهای خط تقسیم کن.
// علامت‌های نقل‌قول، اعداد اعشاری، حروف اول نام و مخفف‌های رایج را حفظ کن.
function joda_kardan(matn_vorudi, yek_ebarat = false) {
  const matn_asli = String(matn_vorudi ?? '').trim();
  if (!matn_asli || !/[a-z]/i.test(matn_asli)) throw Error('یک عبارت انگلیسی وارد کنید.');
  if (matn_asli.length > hadde_harf) throw Error('متن را به بخش‌های حداکثر ۸۰۰۰ نویسه‌ای تقسیم کنید.');
  const bakhsh_ha = [];
  if (yek_ebarat) bakhsh_ha.push(pak_kardan(matn_asli));
  else {
    for (const satre_asli of matn_asli.split(/\r\n?|\n|\u2028|\u2029/)) {
      const satre_jari = pak_kardan(satre_asli);
      let shorue_jomle = 0;
      for (const payane_jomle of satre_jari.matchAll(/[.?!…]+["'”)\]]*(?=\s|$)/gu)) {
        const marze_jari = payane_jomle.index + payane_jomle[0].length;
        const jomle_jari = satre_jari.slice(shorue_jomle, marze_jari).trim();
        // فقط یک حرفِ مستقل یا یک عنوان کوتاه را مخفف می‌دانیم.
        if (marze_jari < satre_jari.length &&
            /(?:^|\s)(?:mr|mrs|ms|dr|prof|sr|jr|st|vs|e\.g|i\.e|etc|(?:[a-z]\.)*[a-z])\.$/i.test(jomle_jari)) continue;
        if (jomle_jari) bakhsh_ha.push(jomle_jari);
        shorue_jomle = marze_jari;
      }
      const baghi_matn = satre_jari.slice(shorue_jomle).trim();
      if (baghi_matn) bakhsh_ha.push(baghi_matn);
    }
  }

  // هیچ جمله‌ای را به‌دلیل طول آن بی‌صدا حذف نکن.
  const jomle_ha = bakhsh_ha.filter(matne_bakhsh => /[a-z]/i.test(matne_bakhsh));
  if (jomle_ha.length > hadde_jomle) throw Error('هر بار حداکثر ۶۰ جمله را جست‌وجو کنید.');
  if (jomle_ha.some(matne_bakhsh => matne_bakhsh.length > 420)) {
    throw Error('عبارت طولانی‌تر از ۴۲۰ نویسه است. از حالت جمله‌به‌جمله استفاده کنید یا متن را با سطر جدید تقسیم کنید.');
  }
  return jomle_ha;
}

// مسیر جست‌وجو از کلمه‌های رمزگذاری‌شده می‌آید، نه از یک نشانی ورودی.
function neshani_jostoju(matne_jomle) {
  return rishe_sayt + 's/' + encodeURIComponent(kalame_ha(matne_jomle).join('-')).replace(/'/g, '%27');
}

// قبل از هر اتصال، پیوند را از نظر مبدأ، پروتکل و اطلاعات ورود بررسی کن.
function neshani_mojaz(matne_peyvand) {
  if (!matne_peyvand) return null;
  try {
    const neshani_jari = new URL(matne_peyvand, rishe_sayt);
    if (neshani_jari.origin !== 'https://clip.cafe' || neshani_jari.username || neshani_jari.password) return null;
    neshani_jari.hash = '';
    return neshani_jari;
  } catch { return null; }
}

// سند بیرونی فقط برای خواندن است. ویژگی‌های فعال را پیش از پردازش خنثی کن.
// هیچ گرهی از این سند به پنجرهٔ افزونه منتقل نمی‌شود.
function sakht_sanad(matne_safhe) {
  const matne_sade = matne_safhe.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<base\b[^>]*>/gi, '')
    .replace(/(\s)(on\w+|style|src|srcset|poster|autoplay)(\s*=)/gi, '$1data-matne_$2$3');
  const ghanune_amniat = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'">';
  const sanade_jari = new DOMParser().parseFromString(ghanune_amniat + matne_sade, 'text/html');
  for (const ozve_zayed of sanade_jari.querySelectorAll('script,style,noscript,svg,iframe,object,link,template')) ozve_zayed.remove();
  return sanade_jari;
}

// ترتیب کلمات و شکل واژه‌ها باید کاملاً یکسان باشند.
// بازهٔ تطابق را هم برگردان تا همان دیالوگ در رابط کاربر برجسته شود.
function yaftan_baze(matne_zirnevis, matne_jomle) {
  const kalame_mabna = kalame_ha(matne_jomle);
  const jaye_kalamat = Array.from(matne_zirnevis.matchAll(/[\p{L}\d]+(?:'[\p{L}\d]+)*/gu));
  if (!kalame_mabna.length) return null;
  for (let shomare_aval = 0; shomare_aval <= jaye_kalamat.length - kalame_mabna.length; shomare_aval++) {
    if (!kalame_mabna.every((matne_kalame, fasele_kalame) =>
      matne_kalame === jaye_kalamat[shomare_aval + fasele_kalame][0].toLowerCase())) continue;
    const kalame_akhar = jaye_kalamat[shomare_aval + kalame_mabna.length - 1];
    return {az_harf: jaye_kalamat[shomare_aval].index, ta_harf: kalame_akhar.index + kalame_akhar[0].length,
      kalame_ezafi: jaye_kalamat.length - kalame_mabna.length};
  }
  return null;
}

// فقط کارت‌های نتیجه با صدای انگلیسی یا زبان نامشخص و متن منطبق پذیرفته می‌شوند.
// مسیرهای تکراری حذف و دیالوگ‌های کوتاه‌تر و نزدیک‌تر زودتر نمایش داده می‌شوند.
function khandan_natije(sanade_jari, matne_jomle, shomare_safhe = 1) {
  const peyvand_ha = new Set();
  const film_ha = [];
  const kart_ha = sanade_jari.querySelectorAll('.searchResultClip');
  for (const karte_jari of kart_ha) {
    const zabane_seda = karte_jari.querySelector('[title^="Audio:"] .pill-code')?.textContent?.trim();
    if (zabane_seda && zabane_seda.toUpperCase() !== 'EN') continue;
    const peyvande_film = neshani_mojaz(karte_jari.querySelector('a.smallClipContainer[href]')?.getAttribute('href'));
    if (!peyvande_film || !/^\/[^/]+\/[^/]+\/?$/.test(peyvande_film.pathname) || peyvand_ha.has(peyvande_film.pathname)) continue;
    const bakhshe_matn = karte_jari.querySelector('.clipTrans');
    if (!bakhshe_matn) continue;
    for (const shekaste_khat of bakhshe_matn.querySelectorAll('br')) shekaste_khat.replaceWith(' ');
    const matne_zirnevis = pak_kardan(bakhshe_matn.textContent).replace(/^Transcript\s*:\s*/i, '').replace(/\s+([?.,!])/g, '$1');
    const baze_tatabogh = yaftan_baze(matne_zirnevis, matne_jomle);
    if (!baze_tatabogh) continue;
    peyvand_ha.add(peyvande_film.pathname);
    film_ha.push({
      neshani_film: peyvande_film.href, matne_zirnevis, baze_tatabogh,
      name_film: pak_kardan(karte_jari.querySelector('.clipMovie')?.textContent) || 'Clip.Cafe',
      modate_film: pak_kardan(karte_jari.querySelector('.videoDuration')?.textContent)
    });
  }
  film_ha.sort((filme_yek, filme_do) => filme_yek.baze_tatabogh.kalame_ezafi - filme_do.baze_tatabogh.kalame_ezafi);

  // برای ادامه فقط پیوند صفحهٔ بعد از خود Clip.Cafe و با شمارهٔ درست معتبر است.
  const peyvande_badi = neshani_mojaz(sanade_jari.querySelector('a.pager-next[href]')?.getAttribute('href'));
  const safhe_badi = peyvande_badi?.pathname === '/' &&
    Number(peyvande_badi.searchParams.get('p')) === shomare_safhe + 1 ? peyvande_badi.href : '';
  if (!kart_ha.length && /just a moment|access denied|captcha|attention required|forbidden/i.test(sanade_jari.title)) {
    throw Error('سایت دسترسی مستقیم را محدود کرده است. پیوند منبع را باز کنید.');
  }
  return {film_ha, safhe_badi};
}

// نشانی ویدئو را از فرادادهٔ رسمی یا تگ پخش‌کنندهٔ خود کلیپ بخوان.
// فقط فایل MP4 از همان مبدأ اجازهٔ ورود به پخش‌کننده را دارد.
function khandan_film(sanade_jari) {
  for (const bakhshe_film of sanade_jari.querySelectorAll('meta[property^="og:video"][content],video source[data-matne_src],video[data-matne_src]')) {
    const masire_film = neshani_mojaz(bakhshe_film.getAttribute('content') || bakhshe_film.getAttribute('data-matne_src'));
    if (masire_film && /^\/videos\/.+\.mp4$/i.test(masire_film.pathname)) return masire_film.href;
  }
  throw Error('پیوند مستقیم این کلیپ در دسترس نیست.');
}

// صف درخواست‌ها برای هر پنجره مستقل است. تنها یک صفحه در هر لحظه خوانده می‌شود.
// حافظهٔ موقت فقط نتیجهٔ پردازش را نگه می‌دارد و همراه جست‌وجوی جدید آزاد می‌شود.
function sakht_khazande(neshane_laghv) {
  const hafeze_movaghat = new Map();
  let safe_darkhast = Promise.resolve();
  let zaman_mojaz = 0;
  let masdud_shode = false;

  // میان درخواست‌ها مکث کوتاه بگذار و در خطای محدودیت نرخ، تلاش خودکار را متوقف کن.
  async function daryaft_safhe(peyvande_safhe) {
    if (!neshani_mojaz(peyvande_safhe)) throw Error('پیوند معتبر نیست.');
    if (masdud_shode) throw Error('دسترسی فعلاً محدود است. بعداً دوباره جست‌وجو کنید.');
    neshane_laghv.throwIfAborted();
    if (Date.now() < zaman_mojaz) await new Promise(edame_kar => setTimeout(edame_kar, zaman_mojaz - Date.now()));
    neshane_laghv.throwIfAborted();
    const kontrole_darkhast = new AbortController();
    const laghve_darkhast = () => kontrole_darkhast.abort();
    const mohlete_darkhast = setTimeout(laghve_darkhast, 16000);
    neshane_laghv.addEventListener('abort', laghve_darkhast, {once: true});
    try {
      const pasokhe_sayt = await fetch(peyvande_safhe, {
        credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
        signal: kontrole_darkhast.signal, redirect: 'error'
      });
      if ([403, 429].includes(pasokhe_sayt.status)) masdud_shode = true;
      if (!pasokhe_sayt.ok) throw Error('پاسخ Clip.Cafe با خطای ' + pasokhe_sayt.status + ' برگشت.');
      if (Number(pasokhe_sayt.headers.get('content-length')) > 4500000) throw Error('صفحه بیش از حد بزرگ است.');
      const matne_safhe = await pasokhe_sayt.text();
      if (!matne_safhe || matne_safhe.length > 4500000) throw Error('پاسخ سایت قابل خواندن نیست.');
      return sakht_sanad(matne_safhe);
    } catch (khataye_sayt) {
      if (neshane_laghv.aborted) throw khataye_sayt;
      if (kontrole_darkhast.signal.aborted) throw Error('زمان انتظار برای سایت به پایان رسید.');
      if (khataye_sayt instanceof TypeError) throw Error('اتصال به Clip.Cafe برقرار نشد. اینترنت و مجوز افزونه را بررسی کنید.');
      throw khataye_sayt;
    } finally {
      clearTimeout(mohlete_darkhast);
      neshane_laghv.removeEventListener('abort', laghve_darkhast);
      zaman_mojaz = Date.now() + 450;
    }
  }

  // درخواست‌های یکسان حتی هنگام بارگذاری مشترک‌اند. خطا را ذخیره نمی‌کنیم تا امکان تکرار باشد.
  function khande_safhe(peyvande_safhe, tabe_khandan) {
    if (hafeze_movaghat.has(peyvande_safhe)) return hafeze_movaghat.get(peyvande_safhe);
    const natije_jari = safe_darkhast.then(() => daryaft_safhe(peyvande_safhe)).then(tabe_khandan);
    safe_darkhast = natije_jari.catch(() => hafeze_movaghat.delete(peyvande_safhe));
    hafeze_movaghat.set(peyvande_safhe, natije_jari);
    if (hafeze_movaghat.size > 160) hafeze_movaghat.delete(hafeze_movaghat.keys().next().value);
    return natije_jari;
  }

  // این دو مسیر، مرز بین پردازش HTML و رابط کاربرند.
  return {
    gereftan_natije: (matne_jomle, peyvande_safhe = neshani_jostoju(matne_jomle), shomare_safhe = 1) =>
      khande_safhe(peyvande_safhe, sanade_jari => khandan_natije(sanade_jari, matne_jomle, shomare_safhe)),
    gereftan_film: peyvande_film => khande_safhe(peyvande_film, khandan_film)
  };
}
