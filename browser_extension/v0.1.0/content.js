(function () {
  const results = [];

  // 1. DRM
  if (navigator.requestMediaKeySystemAccess) {
    results.push("✅ EME/DRM (Widevine/PlayReady) پشتیبانی می‌شود");
  }

  // 2. HLS / DASH (بدون URL مستقیم mp4)
  const scripts = [...document.querySelectorAll("script[src]")].map(s => s.src);
  const pageText = document.documentElement.innerHTML;

  if (pageText.includes(".m3u8")) results.push("🔒 HLS Stream (m3u8) شناسایی شد");
  if (pageText.includes(".mpd")) results.push("🔒 DASH Stream (mpd) شناسایی شد");
  if (scripts.some(s => s.includes("hls.js") || s.includes("dash.js") || s.includes("shaka")))
    results.push("📦 پلیر استریم (hls.js/dash.js/shaka) بارگذاری شده");

  // 3. iframe sandbox
  const iframes = document.querySelectorAll("iframe");
  iframes.forEach(f => {
    if (f.sandbox && f.sandbox.length > 0)
      results.push("🛡️ iframe با sandbox محدود شده");
  });

  // 4. Context menu disabled
  if (document.oncontextmenu !== undefined) {
    const test = new Event("contextmenu");
    let blocked = false;
    document.addEventListener("contextmenu", e => { if (e.defaultPrevented) blocked = true; }, { once: true });
    document.dispatchEvent(test);
    if (blocked) results.push("🚫 راست‌کلیک غیرفعال شده");
  }

  // 5. Video element بدون src مستقیم
  const videos = document.querySelectorAll("video");
  videos.forEach(v => {
    if (!v.src && !v.querySelector("source"))
      results.push("🎬 ویدیو بدون src مستقیم (احتمالاً Blob/MSE)");
    if (v.src && v.src.startsWith("blob:"))
      results.push("🔐 ویدیو با Blob URL (MSE) پخش می‌شود");
  });

  // 6. CSP header (از meta tag)
  const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
  if (cspMeta) results.push("🔒 CSP از طریق meta tag تنظیم شده");

  // 7. Hotlink protection (بررسی referrer policy)
  const refMeta = document.querySelector('meta[name="referrer"]');
  if (refMeta) results.push(`🔗 Referrer Policy: ${refMeta.content}`);

  const summary = results.length > 0
    ? results.join("\n")
    : "⚠️ محافظت خاصی شناسایی نشد";

  chrome.runtime.sendMessage({
    type: "PROTECTION_REPORT",
    url: location.href,
    title: document.title,
    protections: summary
  });
})();
