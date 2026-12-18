'use strict';

// همهٔ شناسه‌های نمای پخش در همین صفحه تعریف شده‌اند.
const gereftan_ozv = shenase_ozv => document.getElementById(shenase_ozv);
const adade_farsi = adade_asli => String(adade_asli).replace(/\d/g, ragham_jari => '۰۱۲۳۴۵۶۷۸۹'[ragham_jari]);
const pakhsh_konande = gereftan_ozv('pakhsh_konande');

// هر جست‌وجو یک نشست جدا با فهرست جمله‌ها، شمارهٔ دور و کنترل لغو دارد.
let neshaste_jari = null;
let shenase_namayesh = 0;
let zaman_parash = 0;
let zaman_entezar = 0;
let pakhsh_mojaz = true;

// در تغییر کلیپ، رویدادهای ویدئوی قبلی را جدا کن تا یک خطای دیررس مسیر پخش را عوض نکند.
function pak_kardane_film() {
  clearTimeout(zaman_parash);
  clearTimeout(zaman_entezar);
  pakhsh_konande.onended = null;
  pakhsh_konande.onerror = null;
  pakhsh_konande.onplaying = null;
  pakhsh_konande.onloadedmetadata = null;
  pakhsh_konande.pause();
  pakhsh_konande.removeAttribute('src');
  pakhsh_konande.load();
  pakhsh_konande.hidden = true;
}

// درخواست‌های ناتمام و حافظهٔ نشست قبلی هنگام ویرایش یا جایگزینی متن کنار می‌روند.
function bastane_neshast() {
  shenase_namayesh++;
  neshaste_jari?.kontrole_laghv.abort();
  neshaste_jari = null;
  pak_kardane_film();
}

// هنگام ورود به تنظیمات یا باز شدن یک پنجرهٔ دیگر، پخش خودکار را معلق کن.
function tavaghof_pakhsh() {
  pakhsh_mojaz = false;
  clearTimeout(zaman_parash);
  pakhsh_konande.pause();
}

// پیام در قاب خود فیلم نمایش داده می‌شود و بارگذاری با خطا تفاوت دارد.
function namayeshe_payam(matne_payam, dar_entezar = false, ejaze_tekrar = false) {
  gereftan_ozv('payame_film').hidden = false;
  gereftan_ozv('neshane_entezar').hidden = !dar_entezar;
  gereftan_ozv('talashe_dobare').hidden = !ejaze_tekrar;
  gereftan_ozv('matne_payam').textContent = matne_payam;
}

// مسیر پخش به ترتیب دور و سپس جمله است. جملهٔ بدون نتیجه در دورهای بعد تکرار نمی‌شود.
function maghsade_badi(jahate_harekat) {
  const {radif_ha, shomare_jomle, shomare_dor} = neshaste_jari;
  const tedade_radif = radif_ha.length;
  const bishtarin_dor = Math.max(1, ...radif_ha.map(radife_jari => radife_jari.film_ha.length));
  let jaye_jari = shomare_dor * tedade_radif + shomare_jomle + jahate_harekat;
  while (jaye_jari >= 0 && jaye_jari < bishtarin_dor * tedade_radif) {
    const jaye_jomle = jaye_jari % tedade_radif;
    const jaye_dor = Math.floor(jaye_jari / tedade_radif);
    if (radif_ha[jaye_jomle].film_ha.length > jaye_dor ||
        (jaye_dor === 0 && radif_ha[jaye_jomle].vaziate_radif !== 'peyda_nashod')) {
      return [jaye_jomle, jaye_dor];
    }
    jaye_jari += jahate_harekat;
  }
  return null;
}

// تنها متن و شمارهٔ جمله را وارد صفحه کن. دادهٔ سایت هیچ‌گاه به‌شکل کد اجرا نمی‌شود.
function nosazie_fehrest() {
  if (!neshaste_jari) return;
  const {radif_ha, shomare_jomle, shomare_dor} = neshaste_jari;
  const radife_jari = radif_ha[shomare_jomle];
  const tedade_film = radife_jari.film_ha.length;
  gereftan_ozv('jaygahe_jomle').textContent = 'جملهٔ ' + adade_farsi(shomare_jomle + 1) + ' از ' + adade_farsi(radif_ha.length);
  gereftan_ozv('navare_pishraft').max = radif_ha.length;
  gereftan_ozv('navare_pishraft').value = shomare_jomle + 1;
  gereftan_ozv('filme_badi').disabled = !maghsade_badi(1);
  gereftan_ozv('filme_ghabli').disabled = !maghsade_badi(-1);
  gereftan_ozv('tekrare_film').disabled = pakhsh_konande.hidden;
  gereftan_ozv('haman_jomle').hidden = !tedade_film;
  gereftan_ozv('haman_jomle').disabled = tedade_film < 2;
  gereftan_ozv('haman_jomle').textContent = 'کلیپ ' + adade_farsi(shomare_dor + 1) + ' از ' +
    adade_farsi(tedade_film) + (tedade_film > 1 ? ' · نمونهٔ بعدی' : '');
  gereftan_ozv('natije_bishtar').hidden = !radife_jari.safhe_badi || radife_jari.shomare_safhe >= 5;
  gereftan_ozv('natije_bishtar').disabled = Boolean(radife_jari.darkhaste_jari);

  // برای جابه‌جایی مستقیم، وضعیت جست‌وجوی هر جمله در فهرست نوشته می‌شود.
  const vaziyat_ha = {montazer_ast: 'در صف', dar_jostoju: 'جست‌وجو', peyda_nashod: 'بدون تطابق', khataye_sayt: 'خطا'};
  const radife_dokmeha = gereftan_ozv('fehreste_jomle').children;
  radif_ha.forEach((radife_list, shomare_list) => {
    const dokme_jari = radife_dokmeha[shomare_list];
    dokme_jari.setAttribute('aria-current', String(shomare_list === shomare_jomle));
    dokme_jari.lastElementChild.textContent = vaziyat_ha[radife_list.vaziate_radif] ?? adade_farsi(radife_list.film_ha.length) + ' کلیپ';
  });
}

// بارگذاری صفحه‌های بعدی فقط با درخواست کاربر انجام می‌شود.
// هر جمله یک درخواست فعال دارد و نتیجه‌های قبلی هنگام دریافت صفحهٔ تازه باقی می‌مانند.
async function por_kardane_radif(neshast_asli, radife_jari, edame_safhe = false) {
  if (radife_jari.darkhaste_jari) return radife_jari.darkhaste_jari;
  if (!edame_safhe && radife_jari.shomare_safhe) return;
  const shomare_safhe = radife_jari.shomare_safhe + 1;
  const peyvande_safhe = shomare_safhe === 1 ? neshani_jostoju(radife_jari.matne_jomle) : radife_jari.safhe_badi;
  if (!peyvande_safhe) return;
  radife_jari.vaziate_radif = 'dar_jostoju';
  radife_jari.darkhaste_jari = neshast_asli.motore_jari.gereftan_natije(radife_jari.matne_jomle, peyvande_safhe, shomare_safhe)
    .then(natije_safhe => {
      if (neshast_asli !== neshaste_jari) return;
      const dide_shode = new Set(radife_jari.film_ha.map(filme_jari => filme_jari.neshani_film));
      const filmhaye_taze = natije_safhe.film_ha.filter(filme_taze => !dide_shode.has(filme_taze.neshani_film));
      radife_jari.film_ha.push(...filmhaye_taze);
      radife_jari.safhe_badi = natije_safhe.safhe_badi;
      radife_jari.shomare_safhe = shomare_safhe;
      radife_jari.vaziate_radif = radife_jari.film_ha.length ? 'amade_ast' : 'peyda_nashod';
    }).catch(khataye_radif => {
      radife_jari.vaziate_radif = radife_jari.film_ha.length ? 'amade_ast' : 'khataye_sayt';
      throw khataye_radif;
    }).finally(() => {
      radife_jari.darkhaste_jari = null;
      if (neshast_asli === neshaste_jari) nosazie_fehrest();
    });
  nosazie_fehrest();
  return radife_jari.darkhaste_jari;
}

// جملهٔ اصلی را وسط بخشی از متن واقعی زیرنویس برجسته کن؛ قبل و بعد آن بافت کوتاهی باقی می‌ماند.
function rang_kardane_goftogu(filme_jari) {
  const {matne_zirnevis, baze_tatabogh: {az_harf, ta_harf}} = filme_jari;
  const bakhshe_goftogu = gereftan_ozv('matne_goftogu');
  const kalame_rangi = document.createElement('mark');
  kalame_rangi.textContent = matne_zirnevis.slice(az_harf, ta_harf);
  const ghabl_matn = (az_harf > 48 ? '…' : '') + matne_zirnevis.slice(Math.max(0, az_harf - 48), az_harf);
  const bad_matn = matne_zirnevis.slice(ta_harf, ta_harf + 58) + (matne_zirnevis.length > ta_harf + 58 ? '…' : '');
  bakhshe_goftogu.replaceChildren(ghabl_matn, kalame_rangi, bad_matn);
  bakhshe_goftogu.hidden = false;
  bakhshe_goftogu.scrollTop = 0;
}

// در صورت منع پخش خودکار، کنترل استاندارد مرورگر در دسترس می‌ماند.
function shorue_pakhsh(shenase_jari) {
  if (!pakhsh_mojaz || shenase_jari !== shenase_namayesh) return;
  pakhsh_konande.play().catch(khataye_pakhsh => {
    if (shenase_jari === shenase_namayesh && khataye_pakhsh.name === 'NotAllowedError') {
      gereftan_ozv('payame_kootah').textContent = 'مرورگر برای پخش با صدا به یک کلیک نیاز دارد. دکمهٔ پخش را بزنید.';
    }
  });
}

// پس از پایان ویدئو، تنها در حالت پیاپی به مورد بعد برو.
function raftan_bad_az_payan() {
  if (!neshaste_jari || !pakhsh_mojaz || !gereftan_ozv('pakhsh_peyvaste').checked) return;
  const maghsade_jari = maghsade_badi(1);
  if (maghsade_jari) namayeshe_film(...maghsade_jari);
  else gereftan_ozv('payame_kootah').textContent = 'پخش این فهرست تمام شد.';
}

// بارگذاری هر فیلم یک شناسه دارد تا پاسخ‌های دیررس نتوانند فیلم انتخاب‌شده را عوض کنند.
async function namayeshe_film(shomare_jomle, shomare_dor = 0) {
  const neshast_asli = neshaste_jari;
  const shenase_jari = ++shenase_namayesh;
  const radife_jari = neshast_asli.radif_ha[shomare_jomle];
  neshast_asli.shomare_jomle = shomare_jomle;
  neshast_asli.shomare_dor = shomare_dor;
  pak_kardane_film();
  pakhsh_mojaz = !gereftan_ozv('namaye_pakhsh').hidden;
  gereftan_ozv('jomle_jari').textContent = radife_jari.matne_jomle;
  gereftan_ozv('peyvande_jostoju').href = neshani_jostoju(radife_jari.matne_jomle);
  gereftan_ozv('peyvande_film').textContent = '';
  gereftan_ozv('peyvande_film').removeAttribute('href');
  gereftan_ozv('modate_film').textContent = '';
  gereftan_ozv('matne_goftogu').hidden = true;
  gereftan_ozv('payame_kootah').textContent = '';
  namayeshe_payam('جست‌وجوی دیالوگ در Clip.Cafe…', true);
  nosazie_fehrest();

  try {
    await por_kardane_radif(neshast_asli, radife_jari);
    if (shenase_jari !== shenase_namayesh) return;
    const filme_jari = radife_jari.film_ha[shomare_dor];
    if (!filme_jari) {
      // برای جملهٔ بی‌نتیجه، متن دیگری را جایگزین نکن. در حالت خودکار کمی مکث کن.
      namayeshe_payam('در این صفحه دیالوگی با همین ترتیب کلمات پیدا نشد.');
      if (maghsade_badi(1)) zaman_parash = setTimeout(raftan_bad_az_payan, 2200);
      return;
    }

    // نام اثر و پیوند اصلی حتی در صورت بسته بودن پخش مستقیم نمایش داده می‌شوند.
    const peyvande_asli = gereftan_ozv('peyvande_film');
    peyvande_asli.textContent = filme_jari.name_film;
    peyvande_asli.title = filme_jari.name_film;
    peyvande_asli.href = filme_jari.neshani_film;
    gereftan_ozv('modate_film').textContent = filme_jari.modate_film;
    rang_kardane_goftogu(filme_jari);
    namayeshe_payam('در حال دریافت کلیپ…', true);
    const masire_film = await neshast_asli.motore_jari.gereftan_film(filme_jari.neshani_film);
    if (shenase_jari !== shenase_namayesh) return;

    // در خطای منبع، دکمهٔ تلاش دوباره و راه انتخاب کلیپ بعدی را فعال نگه دار.
    function khataye_videyo() {
      if (shenase_jari !== shenase_namayesh) return;
      pak_kardane_film();
      namayeshe_payam('پخش مستقیم ممکن نشد. روی نام فیلم بزنید یا نمونهٔ بعدی را انتخاب کنید.', false, true);
      nosazie_fehrest();
    }
    pakhsh_konande.onerror = khataye_videyo;
    zaman_entezar = setTimeout(khataye_videyo, 20000);
    pakhsh_konande.onloadedmetadata = () => clearTimeout(zaman_entezar);
    pakhsh_konande.onended = raftan_bad_az_payan;
    pakhsh_konande.onplaying = () => {
      if (shenase_jari !== shenase_namayesh) return;
      pakhsh_mojaz = true;
      gereftan_ozv('payame_kootah').textContent = '';
      // فقط جملهٔ بعدی را برای کاهش مکث آماده کن؛ فیلم‌ها یکجا دانلود نمی‌شوند.
      const radife_badi = neshast_asli.radif_ha[shomare_jomle + 1];
      if (radife_badi && gereftan_ozv('pakhsh_peyvaste').checked && radife_badi.vaziate_radif === 'montazer_ast') {
        por_kardane_radif(neshast_asli, radife_badi).catch(() => {});
      }
    };
    gereftan_ozv('payame_film').hidden = true;
    pakhsh_konande.hidden = false;
    pakhsh_konande.src = masire_film;
    nosazie_fehrest();
    shorue_pakhsh(shenase_jari);
  } catch (khataye_jostoju) {
    if (shenase_jari !== shenase_namayesh) return;
    namayeshe_payam(khataye_jostoju.message, false, true);
    nosazie_fehrest();
  }
}

// دکمهٔ هر جمله کاربر را مستقیم به اولین نمونهٔ همان جمله می‌برد.
function namayeshe_fehrest(baz_bashad) {
  gereftan_ozv('fehreste_jomle').hidden = !baz_bashad;
  gereftan_ozv('baz_fehrest').setAttribute('aria-expanded', String(baz_bashad));
}
function shorue_neshast(jomle_ha) {
  bastane_neshast();
  const kontrole_laghv = new AbortController();
  const radif_ha = jomle_ha.map(matne_jomle => ({
    matne_jomle, film_ha: [], shomare_safhe: 0, safhe_badi: '', darkhaste_jari: null, vaziate_radif: 'montazer_ast'
  }));
  neshaste_jari = {kontrole_laghv, motore_jari: sakht_khazande(kontrole_laghv.signal), radif_ha,
    shomare_jomle: 0, shomare_dor: 0};
  const fehreste_jomle = gereftan_ozv('fehreste_jomle');
  fehreste_jomle.replaceChildren();
  namayeshe_fehrest(false);
  jomle_ha.forEach((matne_jomle, shomare_jomle) => {
    const dokme_jomle = document.createElement('button');
    dokme_jomle.className = 'radife_jomle';
    const jaye_adad = document.createElement('b');
    jaye_adad.textContent = adade_farsi(shomare_jomle + 1);
    const jaye_matn = document.createElement('span');
    jaye_matn.textContent = matne_jomle;
    dokme_jomle.append(jaye_adad, jaye_matn, document.createElement('small'));
    dokme_jomle.onclick = () => { namayeshe_fehrest(false); namayeshe_film(shomare_jomle); };
    fehreste_jomle.append(dokme_jomle);
  });
  namayeshe_film(0);
}

// کنترل‌های جابه‌جایی بدون اجرای دوبارهٔ جست‌وجو کار می‌کنند.
gereftan_ozv('baz_fehrest').onclick = () => namayeshe_fehrest(gereftan_ozv('fehreste_jomle').hidden);
for (const [name_dokme, jahate_harekat] of [['filme_badi', 1], ['filme_ghabli', -1]]) {
  gereftan_ozv(name_dokme).onclick = () => {
    const maghsade_jari = maghsade_badi(jahate_harekat);
    if (maghsade_jari) namayeshe_film(...maghsade_jari);
  };
}
gereftan_ozv('haman_jomle').onclick = () => {
  const {radif_ha, shomare_jomle, shomare_dor} = neshaste_jari;
  namayeshe_film(shomare_jomle, (shomare_dor + 1) % radif_ha[shomare_jomle].film_ha.length);
};
gereftan_ozv('tekrare_film').onclick = () => {
  pakhsh_konande.currentTime = 0;
  pakhsh_mojaz = true;
  shorue_pakhsh(shenase_namayesh);
};
gereftan_ozv('talashe_dobare').onclick = () => namayeshe_film(neshaste_jari.shomare_jomle, neshaste_jari.shomare_dor);

// درخواست صریح کاربر برای خواندن صفحهٔ بعد، بدون پرش از فیلم در حال پخش.
gereftan_ozv('natije_bishtar').onclick = async () => {
  clearTimeout(zaman_parash);
  const shenase_jari = shenase_namayesh;
  const {radif_ha, shomare_jomle} = neshaste_jari;
  const radife_jari = radif_ha[shomare_jomle];
  const tedade_ghabli = radife_jari.film_ha.length;
  const payame_kootah = gereftan_ozv('payame_kootah');
  payame_kootah.textContent = 'در حال بررسی صفحهٔ بعد…';
  try {
    await por_kardane_radif(neshaste_jari, radife_jari, true);
    if (shenase_jari !== shenase_namayesh) return;
    const tedade_taze = radife_jari.film_ha.length - tedade_ghabli;
    if (!tedade_ghabli && tedade_taze) namayeshe_film(shomare_jomle);
    else payame_kootah.textContent = tedade_taze ? adade_farsi(tedade_taze) + ' کلیپ دیگر پیدا شد.' : 'در این صفحه مورد تازه‌ای نبود.';
  } catch (khataye_bishtar) {
    if (shenase_jari === shenase_namayesh) payame_kootah.textContent = khataye_bishtar.message;
  }
};
