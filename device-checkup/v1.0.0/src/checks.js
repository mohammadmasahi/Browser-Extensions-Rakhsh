export const groups = {
  android: "اندروید",
  firefox: "فایرفاکس",
  accounts: "حساب‌ها",
};

export const checks = [
  {
    id: "certification",
    group: "android",
    title: "گواهی Play Protect دستگاه",
    description: "گواهی سازگاری اندروید را در فروشگاه گوگل بررسی کنید.",
    inspect: "در Google Play، روی تصویر حساب بزنید و به Settings → About → Play Protect certification بروید. اگر «Device is certified» نمایش داده می‌شود، «آماده» را انتخاب کنید.",
    fix: "اگر دستگاه گواهی ندارد، Google Play services و اندروید را به‌روز کنید و راهنمای خطای گواهی را دنبال کنید. اگر مشکل باقی ماند، وضعیت مدل و نرم‌افزار دستگاه را از سازنده بپرسید.",
    source: ["راهنمای گواهی گوگل", "https://support.google.com/android/answer/7165974"],
  },
  {
    id: "play-integrity",
    group: "android",
    title: "آزمایش Play Integrity گوگل",
    description: "آزمایش رسمی دستگاه را در خود Google Play اجرا کنید.",
    inspect: "در Google Play از منوی تصویر حساب به Settings → About بروید و روی «Play Store version» هفت بار بزنید. سپس Settings → General → Developer options → Play Integrity settings → Check integrity را باز کنید. اگر نتیجه شامل MEETS_DEVICE_INTEGRITY است، «آماده» را بزنید. اگر گزینه را پیدا نکردید، «بررسی‌نشده» را انتخاب کنید.",
    fix: "اگر آزمایش اجرا شد و برچسب MEETS_DEVICE_INTEGRITY در نتیجه نبود، گوشی و Google Play services را به‌روز کنید. سپس در Settings → About → Play Protect certification، اگر گزینهٔ «Fix device issue» هست، آن را دنبال کنید. این نتیجه به آزمایش Google Play مربوط است و هر برنامه ممکن است سیاست خودش را اعمال کند.",
    source: ["راهنمای اجرای آزمایش رسمی گوگل", "https://developer.android.com/google/play/integrity/additional-tools"],
    reference: ["معنی برچسب‌های نتیجه در مستندات گوگل", "https://developer.android.com/google/play/integrity/verdicts"],
  },
  {
    id: "play-protect",
    group: "android",
    title: "اسکن برنامه‌ها با Play Protect",
    description: "فعال بودن اسکن و نتیجهٔ آخرین بررسی برنامه‌ها را ببینید.",
    inspect: "در Google Play، از منوی تصویر حساب «Play Protect» را باز کنید. در تنظیمات همان صفحه گزینهٔ «Scan apps with Play Protect» را بررسی کنید. اگر فعال است، یک اسکن اجرا کنید و نتیجه را ببینید.",
    fix: "اسکن را روشن کنید. اگر Play Protect برنامهٔ مضری پیدا کرد، هشدار همان برنامه و دستور گوگل برای حذف یا غیرفعال کردن آن را دنبال کنید و دوباره اسکن بگیرید.",
    source: ["راهنمای Play Protect", "https://support.google.com/googleplay/answer/2812853"],
  },
  {
    id: "android-updates",
    group: "android",
    title: "وصله‌های امنیتی اندروید",
    description: "به‌روزرسانی اندروید و به‌روزرسانی سیستم Google Play را بررسی کنید.",
    inspect: "در تنظیمات دستگاه، بخش «Security & privacy» و «System & updates» را پیدا کنید. تاریخ «Android security update» و «Google Play system update» را ببینید و هر دو را برای به‌روزرسانی بررسی کنید. مسیر در بعضی گوشی‌ها زیر «System» یا «About phone» است.",
    fix: "به‌روزرسانی‌های موجود را نصب کنید و در صورت درخواست، گوشی را راه‌اندازی مجدد کنید. اگر وصله‌ها قدیمی‌اند و به‌روزرسانی نمی‌رسد، دورهٔ پشتیبانی امنیتی مدل گوشی را از سازنده بررسی کنید.",
    source: ["راهنمای به‌روزرسانی اندروید", "https://support.google.com/android/answer/7680439"],
  },
  {
    id: "system-integrity",
    group: "android",
    title: "بوت‌لودر و تغییرات سیستمی",
    description: "وضعیت قفل بوت‌لودر، روت و نرم‌افزار رسمی سازنده را بررسی کنید.",
    inspect: "راهنمای سازندهٔ مدل گوشی را برای بررسی وضعیت قفل بوت‌لودر و نرم‌افزار رسمی دنبال کنید. اگر از روت بودن دستگاه یا وضعیت بوت‌لودر مطمئن نیستید، «بررسی‌نشده» را بگذارید.",
    fix: "اگر گوشی روت شده، رام سفارشی دارد یا بوت‌لودر باز است، از پشتیبانی سازنده مسیر بازگشت به نرم‌افزار رسمی را بخواهید. پیش از اقدام نسخهٔ پشتیبان بگیرید و برای قفل‌کردن بوت‌لودر فقط از دستور سازنده برای همان مدل و نرم‌افزار استفاده کنید.",
    source: ["راه‌حل‌های گوگل برای خطاهای بوت‌لودر و سیستم", "https://support.google.com/android/answer/7165974"],
  },
  {
    id: "screen-lock",
    group: "android",
    title: "قفل صفحه",
    description: "برای باز کردن دستگاه، پین یا گذرواژه تنظیم کنید.",
    inspect: "در تنظیمات گوشی، «Screen lock» یا «قفل صفحه» را پیدا کنید. بررسی کنید روش قفل روی پین یا گذرواژهٔ امن تنظیم شده باشد.",
    fix: "یک پین دست‌کم شش‌رقمی که به‌سادگی حدس‌زدنی نباشد یا گذرواژهٔ قوی تنظیم کنید. اگر از اثر انگشت استفاده می‌کنید، پین یا گذرواژهٔ پشتیبان را هم بررسی کنید.",
    source: ["راهنمای قفل صفحه در اندروید", "https://support.google.com/android/answer/9079129"],
  },
  {
    id: "device-time",
    group: "android",
    title: "تاریخ، ساعت و منطقهٔ زمانی",
    description: "ساعت درست می‌تواند به رفع خطای بررسی دستگاه در اپ ChatGPT کمک کند.",
    inspect: "در تنظیمات اندروید به «System → Date & time» بروید و تاریخ، ساعت و منطقهٔ زمانی را بررسی کنید. زمانی که افزونه نشان می‌دهد از خود دستگاه خوانده شده است.",
    fix: "تنظیم خودکار تاریخ و ساعت و در صورت دسترس‌بودن، تنظیم خودکار منطقهٔ زمانی را روشن کنید. اگر منطقهٔ زمانی اشتباه است، آن را اصلاح کنید و ChatGPT را دوباره باز کنید.",
    source: ["راهنمای خطای بررسی دستگاه در ChatGPT", "https://help.openai.com/en/articles/7910461-troubleshooting-the-chatgpt-mobile-app"],
  },
  {
    id: "firefox-version",
    group: "firefox",
    title: "نسخهٔ فایرفاکس اندروید",
    description: "نسخهٔ نصب‌شده را با انتشار پایدار عمومی موزیلا مقایسه کنید.",
    automatic: true,
    fix: "در Google Play صفحهٔ Firefox را باز کنید و اگر «Update» در دسترس است، آن را نصب کنید. اگر گزینه ظاهر نمی‌شود، انتشار به‌روزرسانی برای دستگاه شما ممکن است هنوز شروع نشده باشد. در نسخه‌های Beta و Nightly، به‌روزرسانی را در همان کانال بررسی کنید.",
    source: ["راهنمای به‌روزرسانی فایرفاکس", "https://support.mozilla.org/en-US/kb/update-latest-version-firefox-android"],
  },
  {
    id: "https-only",
    group: "firefox",
    title: "حالت فقط HTTPS",
    description: "فایرفاکس می‌تواند هنگام باز کردن سایت‌ها اتصال رمزگذاری‌شده را ترجیح دهد.",
    inspect: "در فایرفاکس به Settings → Privacy and security → HTTPS-Only Mode بروید و وضعیت را ببینید. اگر حالت برای همهٔ زبانه‌ها روشن است، «آماده» را انتخاب کنید.",
    fix: "HTTPS-Only Mode را برای همهٔ زبانه‌ها روشن کنید. اگر سایت ورود هشدار اتصال ناامن داد، نشانی رسمی سرویس را بررسی کنید و اطلاعات ورود را فقط روی اتصال HTTPS وارد کنید.",
    source: ["راهنمای HTTPS-Only موزیلا", "https://support.mozilla.org/en-US/kb/https-only-mode-firefox-android"],
  },
  {
    id: "google-mfa",
    group: "accounts",
    title: "ورود دومرحله‌ای گوگل",
    description: "وضعیت تأیید دومرحله‌ای را در حساب گوگل بررسی کنید.",
    inspect: "در Google Account به «Security & sign-in» و سپس «2-Step Verification» بروید و وضعیت را بررسی کنید.",
    fix: "تأیید دومرحله‌ای را فعال کنید و روش بازیابی را به‌روز نگه دارید. برای دیدن توصیه‌های امنیتی و مرور دستگاه‌های متصل، Google Security Checkup را اجرا کنید.",
    source: ["بررسی امنیت حساب گوگل", "https://myaccount.google.com/security-checkup"],
    reference: ["راهنمای امنیت حساب گوگل", "https://support.google.com/accounts/answer/46526"],
  },
  {
    id: "chatgpt-mfa",
    group: "accounts",
    title: "تأیید چندمرحله‌ای ChatGPT",
    description: "روش‌های محافظت از ورود را در تنظیمات حساب OpenAI بررسی کنید.",
    inspect: "در ChatGPT به Settings → Security بروید و وضعیت «Multi-factor authentication» را بررسی کنید. برای حساب سازمانی، تنظیمات ورود می‌تواند در اختیار مدیر سازمان باشد.",
    fix: "از روش‌های موجود در تنظیمات حساب، یک روش تأیید چندمرحله‌ای انتخاب کنید و راه بازیابی را طبق راهنما تنظیم کنید. اگر ورود سازمانی دارید، وضعیت محافظت را با مدیر حساب بررسی کنید.",
    source: ["راهنمای تأیید چندمرحله‌ای OpenAI", "https://help.openai.com/en/articles/7967234-managing-multi-factor-authentication-mfa"],
  },
  {
    id: "chatgpt-sessions",
    group: "accounts",
    title: "نشست‌های فعال ChatGPT",
    description: "مرورگرها و دستگاه‌های واردشده به حساب را مرور کنید.",
    inspect: "در ChatGPT به Settings → Security → Active sessions بروید. زمان، نوع دستگاه و مرورگر را برای نشست‌های فعال بررسی کنید. گزینه می‌تواند بسته به نوع حساب در دسترس باشد.",
    fix: "اگر نشستی را نمی‌شناسید، از همان نشست خارج شوید. اگر احتمال دسترسی غیرمجاز می‌دهید، از همهٔ نشست‌ها خارج شوید، گذرواژه یا حساب ارائه‌دهندهٔ ورود را ایمن کنید و ورود چندمرحله‌ای را بررسی کنید.",
    source: ["راهنمای نشست‌های فعال OpenAI", "https://help.openai.com/en/articles/20001257-managing-active-sessions-in-chatgpt"],
  },
];

export const statuses = {
  ready: "آماده",
  action: "نیاز به اقدام",
  unknown: "بررسی‌نشده",
};

export const releaseURL = "https://product-details.mozilla.org/1.0/mobile_versions.json";

export function isStableVersion(version) {
  return typeof version === "string" && /^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(version);
}

export function compareVersions(installed, published) {
  const current = installed.split(".").map(Number);
  const latest = published.split(".").map(Number);
  for (let index = 0; index < Math.max(current.length, latest.length); index += 1) {
    const difference = (current[index] ?? 0) - (latest[index] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}
