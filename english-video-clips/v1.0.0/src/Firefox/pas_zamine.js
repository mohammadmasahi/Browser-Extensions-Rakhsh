'use strict';

// یک رابط مشترک برای سرویس‌ورکر کروم و صفحهٔ پس‌زمینهٔ فایرفاکس.
const mororgar_jari = globalThis.browser ?? globalThis.chrome;

// این تابع فقط هنگام فرمان کاربر و در محیط جداگانهٔ برگه اجرا می‌شود.
// هیچ متغیر بیرونی نباید اینجا استفاده شود، چون مرورگر فقط خود تابع را کپی می‌کند.
function khandan_entekhab() {
  let ozv_faal = document.activeElement;
  while (ozv_faal?.shadowRoot?.activeElement) {
    ozv_faal = ozv_faal.shadowRoot.activeElement;
  }

  // متن رمز یا کد یک‌بارمصرف و حتی کلیپ‌بورد را در این وضعیت نخوان.
  if (ozv_faal?.matches('input[type="password"],input[autocomplete*="password"],input[autocomplete="one-time-code"]')) {
    return {vorudi_hassas: true, matn_gozide: '', dar_tamarkoz: document.hasFocus()};
  }

  // متن انتخابی داخل کادرها با انتخاب عادی صفحه تفاوت دارد.
  let matn_gozide = '';
  if (ozv_faal?.matches('textarea,input') && ozv_faal.selectionStart != null) {
    matn_gozide = ozv_faal.value.slice(ozv_faal.selectionStart, ozv_faal.selectionEnd);
  } else {
    matn_gozide = window.getSelection()?.toString() ?? '';
  }
  return {matn_gozide: matn_gozide.trim().slice(0, 8001), dar_tamarkoz: document.hasFocus()};
}

// ابتدا همهٔ قاب‌های مجاز را می‌آزماییم. اگر یکی ممنوع بود، سراغ قاب اصلی می‌رویم.
async function gereftan_matn(shenase_barge) {
  if (shenase_barge == null) return {};
  for (const hame_ghabha of [true, false]) {
    try {
      const pasokh_ha = await mororgar_jari.scripting.executeScript({
        target: {tabId: shenase_barge, allFrames: hame_ghabha},
        func: khandan_entekhab
      });
      const gozide_ha = pasokh_ha.map(radif_ghab => radif_ghab.result).filter(Boolean);
      return gozide_ha.find(gozide_matn => gozide_matn.dar_tamarkoz && gozide_matn.vorudi_hassas)
        ?? gozide_ha.find(gozide_matn => gozide_matn.dar_tamarkoz && gozide_matn.matn_gozide)
        ?? gozide_ha.find(gozide_matn => gozide_matn.matn_gozide)
        ?? gozide_ha[0] ?? {};
    } catch {
      // برگه‌های داخلی مرورگر اجازهٔ اجرای کد نمی‌دهند. پنجره همچنان باز می‌شود.
    }
  }
  return {};
}

// یک شناسهٔ یک‌بارمصرف به پنجره می‌فرستیم تا متن در نشانی یا تاریخچه ثبت نشود.
async function baz_kardan(barge_faal, az_mianbor) {
  const gozide_jari = await gereftan_matn(barge_faal?.id);
  const darkhast_jari = {
    matn_gozide: gozide_jari.matn_gozide || '',
    az_hafeze: Boolean(az_mianbor && !gozide_jari.matn_gozide && !gozide_jari.vorudi_hassas),
    vorudi_hassas: Boolean(gozide_jari.vorudi_hassas),
    zaman_sakht: Date.now()
  };

  // تنظیمات ماندگار فقط ابعاد و شیوهٔ پخش را نگه می‌دارند.
  const {tanzim_ha = {}} = await mororgar_jari.storage.local.get('tanzim_ha');
  const kelid_rah = 'rah_' + crypto.randomUUID();
  const anbar_movaghat = mororgar_jari.storage.session;

  // اگر پنجره قبل از خواندن داده بسته شده، پیام منقضی را در اجرای بعدی پاک کن.
  const anbar_jari = await anbar_movaghat.get(null);
  const kelid_kohne = Object.keys(anbar_jari).filter(nam_kelid =>
    nam_kelid.startsWith('rah_') && Date.now() - anbar_jari[nam_kelid].zaman_sakht > 60000);
  if (kelid_kohne.length) await anbar_movaghat.remove(kelid_kohne);
  await anbar_movaghat.set({[kelid_rah]: darkhast_jari});

  // پخش قبلی را متوقف کن تا هم‌زمان صدای دو فیلم شنیده نشود.
  try { await mororgar_jari.runtime.sendMessage({kar_payam: 'tavaghof_pakhsh'}); } catch {}
  try {
    await mororgar_jari.windows.create({
      type: 'popup',
      url: mororgar_jari.runtime.getURL('namayesh_film.html#' + kelid_rah),
      width: Math.min(1100, Math.max(360, Number(tanzim_ha.arz_panjere) || 520)),
      height: Math.min(1000, Math.max(420, Number(tanzim_ha.ertefa_panjere) || 690))
    });
  } catch (khataye_panjere) {
    await anbar_movaghat.remove(kelid_rah);
    throw khataye_panjere;
  }
}

// خواندن از کلیپ‌بورد فقط با میان‌بر و نبودن انتخاب انجام می‌شود.
// کلیک معمولی روی نماد، بدون انتخاب، فرم خالی را باز می‌کند.
mororgar_jari.action.onClicked.addListener(barge_faal => baz_kardan(barge_faal, false));
mororgar_jari.commands.onCommand.addListener(async (nam_farman, barge_faal) => {
  if (nam_farman !== 'peyda_kardan') return;
  const [barge_jari] = barge_faal?.id != null ? [barge_faal]
    : await mororgar_jari.tabs.query({active: true, lastFocusedWindow: true});
  await baz_kardan(barge_jari, true);
});
