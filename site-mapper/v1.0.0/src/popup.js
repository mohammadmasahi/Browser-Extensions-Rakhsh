"use strict";

const byId = (id) => document.getElementById(id);
const elements = {
  site: byId("site-name"),
  form: byId("capture-form"),
  fields: byId("capture-fields"),
  label: byId("page-label"),
  category: byId("category"),
  includeLabels: byId("include-labels"),
  includeNames: byId("include-names"),
  status: byId("status"),
  count: byId("page-count"),
  empty: byId("empty"),
  snapshots: byId("snapshots"),
  previewButton: byId("show-preview"),
  download: byId("download"),
  preview: byId("preview"),
  fileName: byId("file-name"),
  filePreview: byId("file-preview"),
};
let tabId;
let siteOrigin;
let snapshots = [];
let previewFiles = [];
let busy = false;

function status(message, error = false) {
  elements.status.textContent = message;
  elements.status.dataset.error = String(error);
}

function closePreview() {
  elements.preview.hidden = true;
  elements.previewButton.setAttribute("aria-expanded", "false");
  elements.previewButton.textContent = "مرور فایل‌ها";
  elements.filePreview.value = "";
  previewFiles = [];
}

function routeName(route) {
  return route.pathTemplate + (route.hashRoute ? "#" + route.hashRoute.pathTemplate : "");
}

function updateButtons() {
  elements.fields.disabled = busy || !siteOrigin;
  elements.previewButton.disabled = busy || snapshots.length === 0;
  elements.download.disabled = busy || snapshots.length === 0;
  for (const button of elements.snapshots.querySelectorAll("button")) button.disabled = busy;
}

function render() {
  elements.count.textContent = snapshots.length.toLocaleString("fa-IR");
  elements.empty.hidden = snapshots.length > 0;
  closePreview();
  elements.snapshots.replaceChildren();
  for (const page of [...snapshots].reverse()) {
    const row = document.createElement("li");
    const details = document.createElement("div");
    details.className = "snapshot-details";
    const name = document.createElement("p");
    name.className = "snapshot-name";
    name.dir = "auto";
    const fallback = "صفحهٔ " + (snapshots.indexOf(page) + 1).toLocaleString("fa-IR");
    name.textContent = [page.label || fallback, page.category].filter(Boolean).join(" · ");
    const path = document.createElement("p");
    path.className = "snapshot-path";
    path.dir = "ltr";
    path.textContent = routeName(page.route);
    details.append(name, path);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete";
    remove.textContent = "حذف";
    remove.setAttribute("aria-label", "حذف " + name.textContent);
    remove.addEventListener("click", () => deleteSnapshot(page.id));
    row.append(details, remove);
    elements.snapshots.append(row);
  }
  updateButtons();
}

const sitePrefix = () => "snapshot:" + siteOrigin + "/";
const entryKey = (id) => sitePrefix() + id;

async function loadSnapshots() {
  const entries = await chrome.storage.local.get(null);
  snapshots = Object.entries(entries)
    .filter(([key]) => key.startsWith(sitePrefix()))
    .map(([, page]) => page)
    .sort((a, b) => a.savedAt - b.savedAt || a.id.localeCompare(b.id));
  render();
}

async function deleteSnapshot(id) {
  busy = true;
  updateButtons();
  try {
    await chrome.storage.local.remove(entryKey(id));
    await loadSnapshots();
    status("ثبت صفحه حذف شد.");
  } catch {
    status("حذف صفحه انجام نشد.", true);
  } finally {
    busy = false;
    updateButtons();
  }
}

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy || !siteOrigin) return;
  const label = elements.label.value.trim();
  const category = elements.category.value.trim();
  const options = { includeLabels: elements.includeLabels.checked, includeNames: elements.includeNames.checked };
  busy = true;
  updateButtons();
  status("در حال ثبت ساختار…");

  try {
    let result;
    try {
      [{ result }] = await chrome.scripting.executeScript({ target: { tabId }, func: collectPage, args: [options] });
    } catch {
      status("این صفحه برای ثبت در دسترس نیست. صفحهٔ سایت را باز کنید و دوباره تلاش کنید.", true);
      return;
    }
    if (result?.origin !== siteOrigin || !result.documents.length) {
      status("صفحه تغییر کرد. افزونه را از روی همان صفحه دوباره باز کنید.", true);
      return;
    }
    const { route, documents, uninspectedFrames } = result;
    const id = crypto.randomUUID();
    const snapshot = { id, savedAt: Date.now(), label, category, options, route, documents, uninspectedFrames };
    try {
      await chrome.storage.local.set({ [entryKey(id)]: snapshot });
    } catch (error) {
      status(/quota/i.test(error.message)
        ? "حافظهٔ افزونه پر است. خروجی بگیرید و چند ثبت قدیمی را حذف کنید."
        : "ذخیرهٔ صفحه انجام نشد.", true);
      return;
    }
    await loadSnapshots();
    elements.label.value = "";
    status("ساختار صفحه ثبت شد.");
  } catch {
    status("فهرست ثبت‌ها بارگذاری نشد. افزونه را دوباره باز کنید.", true);
  } finally {
    busy = false;
    updateButtons();
  }
});

function showFile() {
  const file = previewFiles.find(([name]) => name === elements.fileName.value);
  elements.filePreview.value = file ? file[1] : "";
  elements.filePreview.dir = file?.[0].endsWith(".json") ? "ltr" : "rtl";
  elements.filePreview.scrollTop = 0;
}

elements.previewButton.addEventListener("click", () => {
  if (!elements.preview.hidden) {
    closePreview();
    return;
  }
  previewFiles = exportFiles(snapshots);
  elements.fileName.replaceChildren(...previewFiles.map(([name]) => new Option(name, name)));
  elements.preview.hidden = false;
  elements.previewButton.textContent = "بستن پیش‌نمایش";
  elements.previewButton.setAttribute("aria-expanded", "true");
  showFile();
  elements.fileName.focus();
});
elements.fileName.addEventListener("change", showFile);

elements.download.addEventListener("click", () => {
  const url = URL.createObjectURL(zipFiles(exportFiles(snapshots)));
  const link = document.createElement("a");
  link.href = url;
  link.download = "site-map.zip";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  status("بستهٔ خروجی برای دانلود آماده شد.");
});

async function initialize() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tab?.url ? new URL(tab.url) : null;
    if (!url || !["http:", "https:"].includes(url.protocol) || !Number.isInteger(tab.id)) {
      elements.site.textContent = "یک صفحهٔ وب باز کنید";
      elements.empty.textContent = "ثبت‌ها پس از باز کردن صفحه‌ای از همان سایت نمایش داده می‌شوند.";
      return;
    }

    tabId = tab.id;
    siteOrigin = url.origin;
    elements.site.textContent = url.host;
    await loadSnapshots();
  } catch {
    elements.site.textContent = "صفحه در دسترس نیست";
    status("افزونه را دوباره از روی صفحهٔ سایت باز کنید.", true);
  }
}

initialize();
