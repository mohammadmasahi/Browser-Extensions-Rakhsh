'use strict';

// راه‌اندازی سه نما با یک رابط مشترک در مرورگرهای مبتنی بر کروم و فایرفاکس.
const mororgar_jari = globalThis.browser ?? globalThis.chrome;
const matne_asli = gereftan_ozv('matne_asli');
const tanzime_pishfarz = {arz_panjere: 520, ertefa_panjere: 690, pakhsh_peyvaste: true, yek_ebarat: false};
let tanzim_ha = {...tanzime_pishfarz};
let namaye_ghabli = 'namaye_vorud';
let yek_ebarat = false;

// از مقادیر قدیمی یا نامعتبر تنظیمات فقط بخش‌های مجاز را بردار.
function tanzime_motabar(dade_khande) {
  function adade_motabar(meghdare_jari, hade_paeen, hade_bala, meghdare_aval) {
    return Number.isInteger(meghdare_jari) ? Math.min(hade_bala, Math.max(hade_paeen, meghdare_jari)) : meghdare_aval;
  }
  return {
    arz_panjere: adade_motabar(dade_khande?.arz_panjere, 360, 1100, 520),
    ertefa_panjere: adade_motabar(dade_khande?.ertefa_panjere, 420, 1000, 690),
    pakhsh_peyvaste: dade_khande?.pakhsh_peyvaste !== false,
    yek_ebarat: dade_khande?.yek_ebarat === true
  };
}

// فقط یکی از نماها فعال است. تنظیمات، پخش فیلم پشت صفحه را متوقف می‌کند.
function taghire_nama(name_nama) {
  for (const shenase_nama of ['namaye_vorud', 'namaye_pakhsh', 'namaye_tanzim']) {
    gereftan_ozv(shenase_nama).hidden = shenase_nama !== name_nama;
  }
  gereftan_ozv('virayesh_matn').hidden = name_nama !== 'namaye_pakhsh';
  gereftan_ozv('baz_tanzim').setAttribute('aria-expanded', String(name_nama === 'namaye_tanzim'));
  if (name_nama !== 'namaye_pakhsh') tavaghof_pakhsh();
  else pakhsh_mojaz = true;
  window.scrollTo(0, 0);
}

// خطاهای ورودی را کنار همان متن توضیح بده تا کاربر بتواند آن را اصلاح کند.
function payame_vorud(matne_payam = '') {
  gereftan_ozv('khataye_vorud').textContent = matne_payam;
  gereftan_ozv('khataye_vorud').hidden = !matne_payam;
}
function shomareshe_jomle() {
  payame_vorud();
  const barchasbe_shomaresh = gereftan_ozv('tedade_jomle');
  try {
    const tedade_jari = matne_asli.value.trim() ? joda_kardan(matne_asli.value, yek_ebarat).length : 0;
    barchasbe_shomaresh.textContent = adade_farsi(tedade_jari) + (yek_ebarat ? ' عبارت' : ' جمله');
  } catch (khataye_matn) {
    barchasbe_shomaresh.textContent = adade_farsi(matne_asli.value.length) + ' نویسه';
    payame_vorud(khataye_matn.message);
  }
}

// شیوهٔ انتخاب‌شده برای دفعهٔ بعد نیز به یاد می‌ماند. خود پاراگراف ذخیره نمی‌شود.
function tanzime_ravesh(halate_yekja) {
  yek_ebarat = halate_yekja;
  gereftan_ozv('jomle_jomle').setAttribute('aria-pressed', String(!yek_ebarat));
  gereftan_ozv('tamame_matn').setAttribute('aria-pressed', String(yek_ebarat));
  shomareshe_jomle();
}
function ejraye_jostoju() {
  try {
    const jomle_ha = joda_kardan(matne_asli.value, yek_ebarat);
    tanzim_ha.yek_ebarat = yek_ebarat;
    mororgar_jari.storage.local.set({tanzim_ha}).catch(() => {});
    taghire_nama('namaye_pakhsh');
    shorue_neshast(jomle_ha);
  } catch (khataye_matn) {
    taghire_nama('namaye_vorud');
    payame_vorud(khataye_matn.message);
    matne_asli.focus();
  }
}

// اجازهٔ کلیپ‌بورد فقط در پاسخ به Alt+Q یا کلیک «چسباندن» استفاده می‌شود.
// مرورگر برای خواندن متن لازم دارد پنجرهٔ تازه واقعاً در پیش‌زمینه باشد.
async function khandane_hafeze(jostoju_ham_beshavad) {
  try {
    for (let shomare_talash = 0; shomare_talash < 20 && !document.hasFocus(); shomare_talash++) {
      await new Promise(edame_kar => setTimeout(edame_kar, 60));
    }
    const matne_kopi = (await navigator.clipboard.readText()).trim();
    if (!matne_kopi) throw Error('hafeze_khali');
    if (matne_kopi.length > hadde_harf) {
      payame_vorud('متن کپی‌شده بیش از ۸۰۰۰ نویسه است. بخش کوتاه‌تری را بچسبانید.');
      return;
    }
    matne_asli.value = matne_kopi;
    shomareshe_jomle();
    if (jostoju_ham_beshavad) ejraye_jostoju();
    else matne_asli.focus();
  } catch (khataye_hafeze) {
    payame_vorud(khataye_hafeze.message === 'hafeze_khali'
      ? 'کلیپ‌بورد متن ندارد. یک پاراگراف انگلیسی وارد کنید.'
      : 'مرورگر اجازهٔ خواندن کلیپ‌بورد را نداد. متن را با Ctrl+V در کادر بچسبانید.');
    matne_asli.focus();
  }
}

// دکمه‌های فرم، متن نمونه و میان‌بر ارسال دستی.
matne_asli.oninput = shomareshe_jomle;
gereftan_ozv('form_jostoju').onsubmit = roydade_sabt => {
  roydade_sabt.preventDefault();
  ejraye_jostoju();
};
gereftan_ozv('gozashtan_matn').onclick = () => khandane_hafeze(false);
gereftan_ozv('jomle_jomle').onclick = () => tanzime_ravesh(false);
gereftan_ozv('tamame_matn').onclick = () => tanzime_ravesh(true);
gereftan_ozv('nemune_matn').onclick = () => {
  matne_asli.value = 'How are you? Thank you so much.';
  tanzime_ravesh(false);
  matne_asli.focus();
};
gereftan_ozv('virayesh_matn').onclick = () => {
  bastane_neshast();
  taghire_nama('namaye_vorud');
  matne_asli.focus();
};

// دو کنترل پخش پیوسته در نماهای مختلف از یک مقدار استفاده می‌کنند.
gereftan_ozv('pakhsh_peyvaste').onchange = async () => {
  tanzim_ha.pakhsh_peyvaste = gereftan_ozv('pakhsh_peyvaste').checked;
  if (!tanzim_ha.pakhsh_peyvaste) clearTimeout(zaman_parash);
  await mororgar_jari.storage.local.set({tanzim_ha});
};

// بازخوانی و به‌روزکردن عدد کنار لغزنده‌ها هنگام تغییر اندازه.
function namayeshe_andaze() {
  gereftan_ozv('namaye_arz').textContent = gereftan_ozv('arz_panjere').value + ' px';
  gereftan_ozv('namaye_ertefa').textContent = gereftan_ozv('ertefa_panjere').value + ' px';
}
function por_kardane_tanzim(gozine_ha) {
  gereftan_ozv('arz_panjere').value = gozine_ha.arz_panjere;
  gereftan_ozv('ertefa_panjere').value = gozine_ha.ertefa_panjere;
  gereftan_ozv('tanzime_pakhsh').checked = gozine_ha.pakhsh_peyvaste;
  gereftan_ozv('khataye_tanzim').textContent = '';
  namayeshe_andaze();
}
function baz_kardane_tanzim() {
  namaye_ghabli = gereftan_ozv('namaye_pakhsh').hidden ? 'namaye_vorud' : 'namaye_pakhsh';
  por_kardane_tanzim(tanzim_ha);
  taghire_nama('namaye_tanzim');
}
gereftan_ozv('arz_panjere').oninput = namayeshe_andaze;
gereftan_ozv('ertefa_panjere').oninput = namayeshe_andaze;
gereftan_ozv('bazneshani_tanzim').onclick = () => por_kardane_tanzim(tanzime_pishfarz);
gereftan_ozv('bastane_tanzim').onclick = () => taghire_nama(namaye_ghabli);
gereftan_ozv('baz_tanzim').onclick = () => {
  if (gereftan_ozv('namaye_tanzim').hidden) baz_kardane_tanzim();
  else taghire_nama(namaye_ghabli);
};

// اندازه‌ها در پنجرهٔ مستقل بلافاصله اعمال می‌شوند؛ برگهٔ عادی مرورگر تغییر اندازه نمی‌دهد.
gereftan_ozv('zakhire_tanzim').onclick = async () => {
  const gozine_taze = tanzime_motabar({
    arz_panjere: Number(gereftan_ozv('arz_panjere').value),
    ertefa_panjere: Number(gereftan_ozv('ertefa_panjere').value),
    pakhsh_peyvaste: gereftan_ozv('tanzime_pakhsh').checked, yek_ebarat
  });
  try {
    await mororgar_jari.storage.local.set({tanzim_ha: gozine_taze});
    tanzim_ha = gozine_taze;
    gereftan_ozv('pakhsh_peyvaste').checked = tanzim_ha.pakhsh_peyvaste;
    const panjere_jari = await mororgar_jari.windows.getCurrent();
    if (panjere_jari.type === 'popup') {
      await mororgar_jari.windows.update(panjere_jari.id, {
        width: tanzim_ha.arz_panjere, height: tanzim_ha.ertefa_panjere
      });
    }
    taghire_nama(namaye_ghabli);
  } catch {
    gereftan_ozv('khataye_tanzim').textContent = 'اعمال تنظیمات کامل نشد. اندازهٔ پنجرهٔ بعدی را بررسی کنید.';
  }
};

// در صورت فعال بودن میان‌بر دیگری، نام واقعی آن را در راهنما نشان بده.
async function shenasaie_mianbor() {
  const farman_ha = await mororgar_jari.commands.getAll();
  const kelide_faal = farman_ha.find(farman_jari => farman_jari.name === 'peyda_kardan')?.shortcut;
  gereftan_ozv('namaye_mianbor').textContent = kelide_faal || 'تنظیم نشده';
  const masire_tanzim = globalThis.browser
    ? 'در about:addons از منوی چرخ‌دنده گزینهٔ Manage Extension Shortcuts را انتخاب کنید.'
    : 'برای تغییر کلید، chrome://extensions/shortcuts را در مرورگر باز کنید.';
  gereftan_ozv('rahnamaye_mianbor').textContent = (kelide_faal ? 'کلید فعلی ' + kelide_faal + ' است. ' : 'میان‌بر تعیین نشده است. ') + masire_tanzim;
}

// با باز شدن پخش‌کنندهٔ جدید، پخش قبلی را متوقف کن. پیام ورودی اجازهٔ جست‌وجو ندارد.
mororgar_jari.runtime.onMessage.addListener((payame_daryafti, ferestande_payam) => {
  if (ferestande_payam.id === mororgar_jari.runtime.id && payame_daryafti?.kar_payam === 'tavaghof_pakhsh') tavaghof_pakhsh();
});
window.addEventListener('pagehide', bastane_neshast);
document.addEventListener('keydown', roydade_kelid => {
  if (roydade_kelid.key === 'Enter' && roydade_kelid.ctrlKey && !gereftan_ozv('namaye_vorud').hidden) {
    roydade_kelid.preventDefault();
    ejraye_jostoju();
  }
  if (roydade_kelid.key !== 'Escape' || document.fullscreenElement) return;
  if (!gereftan_ozv('namaye_tanzim').hidden) taghire_nama(namaye_ghabli);
  else if (!gereftan_ozv('fehreste_jomle').hidden) namayeshe_fehrest(false);
  else if (!gereftan_ozv('namaye_pakhsh').hidden) gereftan_ozv('virayesh_matn').click();
});

// دادهٔ موقت را فقط یک بار بردار. بازخوانی پنجره نباید مجدداً به کلیپ‌بورد دسترسی بگیرد.
async function rah_andazi() {
  tanzim_ha = tanzime_motabar((await mororgar_jari.storage.local.get('tanzim_ha')).tanzim_ha);
  gereftan_ozv('pakhsh_peyvaste').checked = tanzim_ha.pakhsh_peyvaste;
  tanzime_ravesh(tanzim_ha.yek_ebarat);
  shenasaie_mianbor().catch(() => {});
  const kelid_rah = location.hash.slice(1);
  if (kelid_rah === 'tanzim_ha') { baz_kardane_tanzim(); return; }
  if (!/^rah_[a-f0-9-]{36}$/.test(kelid_rah)) { matne_asli.focus(); return; }
  const darkhaste_aval = (await mororgar_jari.storage.session.get(kelid_rah))[kelid_rah];
  await mororgar_jari.storage.session.remove(kelid_rah);
  if (!darkhaste_aval || Date.now() - darkhaste_aval.zaman_sakht > 60000) return;
  if (darkhaste_aval.vorudi_hassas) {
    payame_vorud('کادر رمز عبور یا کد ورود خوانده نمی‌شود. متن دلخواه را اینجا وارد کنید.');
  } else if (darkhaste_aval.matn_gozide) {
    matne_asli.value = darkhaste_aval.matn_gozide;
    shomareshe_jomle();
    ejraye_jostoju();
  } else if (darkhaste_aval.az_hafeze) {
    await khandane_hafeze(true);
  } else matne_asli.focus();
}
rah_andazi().catch(() => payame_vorud('خواندن پیام مرورگر ممکن نشد. متن را در کادر وارد کنید.'));
