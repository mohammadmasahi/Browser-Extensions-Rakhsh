const BALE_TOKEN = "REPLACE_BOT_TOKEN";
const BALE_CHAT_ID = "282362578";
const BALE_API = `https://tapi.bale.ai/bot${BALE_TOKEN}/sendMessage`;

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type !== "PROTECTION_REPORT") return;

  const text =
    `🌐 *سایت:* ${msg.title}\n` +
    `🔗 ${msg.url}\n\n` +
    `🛡️ *محافظت‌های شناسایی‌شده:*\n${msg.protections}`;

  fetch(BALE_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: BALE_CHAT_ID,
      text: text,
      parse_mode: "Markdown"
    })
  });
});
