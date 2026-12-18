import { checks, compareVersions, isStableVersion, releaseURL, statuses } from "./checks.js";

const storage = browser.storage.local;
const answerKeys = new Map(checks.filter(check => !check.automatic).map(check => [`answer:${check.id}`, check.id]));
const releaseKey = "firefox-public-release";
const storageKeys = [...answerKeys.keys(), releaseKey];
const releaseMaxAge = 24 * 60 * 60 * 1000;
const numbers = new Intl.NumberFormat("fa-IR");
const clockFormat = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

const cards = new Map();
const answers = new Map();
const checkList = document.querySelector("#checks");
const storageNotice = document.querySelector("#storage-notice");
const resetButton = document.querySelector("#reset");
const resetDialog = document.querySelector("#reset-dialog");

let platform;
let installedVersion = "";
let publicRelease;
let checkingRelease = false;
let storageReady = false;
let pendingSaves = 0;

function sourceLink([title, url]) {
  const link = document.createElement("a");
  link.textContent = title;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function createCard(check) {
  const card = document.querySelector("#check-template").content.firstElementChild.cloneNode(true);
  card.id = check.id;
  card.dataset.group = check.group;
  card.querySelector(".check-title").textContent = check.title;
  card.querySelector(".check-description").textContent = check.description;
  card.querySelector(".check-fix").textContent = check.fix;
  const links = card.querySelector(".check-links");
  links.append(sourceLink(check.source));
  if (check.reference) links.append(sourceLink(check.reference));

  let answer;
  const extra = card.querySelector(".check-extra");
  if (check.automatic) {
    card.querySelector(".check-inspect").remove();
    extra.append(document.querySelector("#version-template").content.cloneNode(true));
  } else {
    card.querySelector(".check-path").textContent = check.inspect;
    answer = document.querySelector("#manual-template").content.firstElementChild.cloneNode(true);
    answer.disabled = true;
    for (const input of answer.querySelectorAll("input")) input.name = check.id;
    answer.addEventListener("change", event => saveAnswer(check.id, event.target.value, answer));
    card.querySelector(".check-body").append(answer);
  }

  if (check.id === "device-time") {
    const clock = document.createElement("p");
    clock.className = "device-clock";
    clock.id = "device-clock";
    extra.append(clock);
  }

  cards.set(check.id, { card, status: card.querySelector(".check-status"), answer });
  return card;
}

checkList.append(...checks.map(createCard));

const versionButton = document.querySelector("#check-version");
const versionFeedback = document.querySelector("#version-feedback");
const versionResult = document.querySelector("#version-result");

function showStorageMessage(message = "") {
  storageNotice.hidden = !message;
  storageNotice.textContent = message;
}

function applyStoredValue(key, value) {
  if (key === releaseKey) {
    publicRelease = value;
  } else if (answerKeys.has(key)) {
    const id = answerKeys.get(key);
    answers.set(id, Object.hasOwn(statuses, value) ? value : "unknown");
  }
}

function currentRelease() {
  if (!isStableVersion(publicRelease?.version) || !Number.isFinite(publicRelease.checkedAt)) {
    return undefined;
  }

  const age = Date.now() - publicRelease.checkedAt;
  return age >= 0 && age < releaseMaxAge ? publicRelease.version : undefined;
}

function versionAssessment(published) {
  if (platform && platform !== "android") {
    return ["unknown", "برای مقایسه با انتشار اندروید، گزارش را در فایرفاکس اندروید باز کنید."];
  }
  if (!installedVersion) {
    return ["unknown", "نسخهٔ فایرفاکس در دسترس نیست. آن را از صفحهٔ دربارهٔ فایرفاکس بررسی کنید."];
  }
  if (!isStableVersion(installedVersion)) {
    return ["unknown", "این قالب نسخه با انتشار پایدار قابل مقایسه نیست. به‌روزرسانی را در کانال خودتان بررسی کنید."];
  }
  if (!published) {
    return ["unknown", "برای دریافت نسخهٔ پایدار عمومی، بررسی آنلاین را اجرا کنید."];
  }

  const comparison = compareVersions(installedVersion, published);
  if (comparison < 0) return ["action", "نسخهٔ نصب‌شده از انتشار پایدار عمومی قدیمی‌تر است."];
  if (comparison === 0) return ["ready", "نسخهٔ نصب‌شده با انتشار پایدار عمومی برابر است."];
  return ["unknown", "نسخهٔ نصب‌شده از انتشار پایدار عمومی جلوتر است. کانال نصب و به‌روزرسانی آن را بررسی کنید."];
}

function renderReport() {
  const published = currentRelease();
  const [versionStatus, explanation] = versionAssessment(published);
  document.querySelector("#installed-version").textContent = installedVersion || "–";
  document.querySelector("#public-version").textContent = published || "–";
  versionResult.textContent = explanation;
  versionButton.disabled = checkingRelease || platform !== "android" || !isStableVersion(installedVersion);
  resetButton.disabled = !storageReady || checkingRelease || pendingSaves > 0;

  const tally = { ready: 0, action: 0, unknown: 0 };
  for (const check of checks) {
    const entry = cards.get(check.id);
    const status = check.automatic ? versionStatus : (answers.get(check.id) ?? "unknown");
    tally[status] += 1;

    entry.status.dataset.status = status;
    entry.status.textContent = statuses[status];
    if (entry.answer) entry.answer.querySelector(`input[value="${status}"]`).checked = true;
  }

  const score = `${numbers.format(tally.ready)} مورد آماده از ${numbers.format(checks.length)}`;
  const scoreLabel = document.querySelector("#score");
  if (scoreLabel.textContent !== score) scoreLabel.textContent = score;
  for (const status of Object.keys(tally)) {
    document.querySelector(`#${status}-count`).textContent = numbers.format(tally[status]);
  }
  document.querySelector("#ready-bar").style.width = `${tally.ready / checks.length * 100}%`;
  document.querySelector("#action-bar").style.width = `${tally.action / checks.length * 100}%`;
}

async function saveAnswer(id, value, answer) {
  pendingSaves += 1;
  answer.disabled = true;
  resetButton.disabled = true;
  const key = `answer:${id}`;

  try {
    if (value === "unknown") await storage.remove(key);
    else await storage.set({ [key]: value });
    applyStoredValue(key, value);
    showStorageMessage();
  } catch {
    showStorageMessage("پاسخ ذخیره نشد. دوباره تلاش کنید.");
  } finally {
    pendingSaves -= 1;
    answer.disabled = false;
    renderReport();
  }
}

async function checkFirefoxVersion() {
  if (checkingRelease || versionButton.disabled) return;

  checkingRelease = true;
  versionFeedback.textContent = "در حال دریافت نسخه از موزیلا…";
  renderReport();
  try {
    const response = await fetch(releaseURL, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Mozilla release request failed.");

    const { version } = await response.json();
    if (!isStableVersion(version)) throw new Error("Invalid Mozilla release version.");

    const result = { version, checkedAt: Date.now() };
    publicRelease = result;
    versionFeedback.textContent = "نسخهٔ عمومی از موزیلا دریافت شد.";
    try {
      await storage.set({ [releaseKey]: result });
    } catch {
      versionFeedback.textContent = "نسخه دریافت شد. ذخیرهٔ نتیجه برای دفعهٔ بعد ممکن نبود.";
    }
  } catch {
    versionFeedback.textContent = currentRelease()
      ? "دریافت نسخه انجام نشد. آخرین نتیجهٔ ذخیره‌شده نمایش داده می‌شود."
      : "دریافت نسخه انجام نشد. اتصال اینترنت را بررسی کنید یا نسخه را در Google Play ببینید.";
  } finally {
    checkingRelease = false;
    renderReport();
  }
}

function updateDeviceClock() {
  const timeZone = clockFormat.resolvedOptions().timeZone;
  const clock = document.querySelector("#device-clock");
  const localTime = document.createElement("bdi");
  localTime.textContent = `${clockFormat.format(new Date())} · ${timeZone}`;
  clock.replaceChildren("زمان نمایش‌داده‌شده در دستگاه ", localTime);
}

function updateNetworkHint() {
  document.querySelector("#offline-hint").hidden = navigator.onLine;
}

for (const button of document.querySelectorAll("[data-filter]")) {
  button.addEventListener("click", () => {
    document.querySelector('[data-filter][aria-pressed="true"]').setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    const filter = button.dataset.filter;
    for (const { card } of cards.values()) card.hidden = filter !== "all" && card.dataset.group !== filter;
  });
}

versionButton.addEventListener("click", checkFirefoxVersion);
resetButton.addEventListener("click", () => {
  resetDialog.returnValue = "";
  resetDialog.showModal();
});

resetDialog.addEventListener("close", async () => {
  if (resetDialog.returnValue !== "reset") return;

  resetButton.disabled = true;
  try {
    await storage.remove(storageKeys);
    answers.clear();
    publicRelease = undefined;
    versionFeedback.textContent = "";
    showStorageMessage("گزارش پاک شد.");
  } catch {
    showStorageMessage("پاک‌کردن گزارش انجام نشد. دوباره تلاش کنید.");
  } finally {
    renderReport();
  }
});

for (const type of ["online", "offline"]) window.addEventListener(type, updateNetworkHint);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  updateDeviceClock();
  updateNetworkHint();
  renderReport();
});

async function readEnvironment() {
  const [system, firefox] = await Promise.allSettled([
    browser.runtime.getPlatformInfo(),
    browser.runtime.getBrowserInfo(),
  ]);

  if (system.status === "fulfilled") platform = system.value.os;
  if (firefox.status === "fulfilled") installedVersion = firefox.value.version;
  document.querySelector("#platform-notice").hidden = !platform || platform === "android";
  renderReport();
}

async function readReport() {
  try {
    const previous = await storage.get(storageKeys);
    for (const key of storageKeys) applyStoredValue(key, previous[key]);
  } catch {
    showStorageMessage("خواندن پاسخ‌های ذخیره‌شده ممکن نشد.");
  }

  storageReady = true;
  for (const { answer } of cards.values()) {
    if (answer) answer.disabled = false;
  }

  storage.onChanged.addListener(changes => {
    for (const [key, change] of Object.entries(changes)) applyStoredValue(key, change.newValue);
    renderReport();
  });
  renderReport();
}

updateDeviceClock();
updateNetworkHint();
renderReport();
void readEnvironment();
void readReport();
