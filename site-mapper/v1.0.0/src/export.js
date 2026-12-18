"use strict";

function exportFiles(snapshots) {
  const categories = new Map();
  const pages = snapshots.map(({ id, label, category, route, options, documents, uninspectedFrames }) => {
    if (category) {
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category).push(id);
    }
    return {
      pageId: id, label, category, route, options, uninspectedFrames,
      documents: documents.map(({ framePath, title, navigation, collections, forms }) => ({
        framePath, title, links: navigation.links.length, tables: collections.tables.length,
        lists: collections.lists.length, forms: forms.forms.length,
      })),
    };
  });

  function section(name) {
    return snapshots.map(({ id, documents }) => ({
      pageId: id,
      documents: documents.map((doc) => ({ framePath: doc.framePath, ...doc[name] })),
    }));
  }

  const json = (data) => JSON.stringify({ schemaVersion: 1, ...data }, null, 2) + "\n";
  return [
    ["overview.json", json({
      pageCount: pages.length,
      categories: Array.from(categories, ([name, pageIds]) => ({ name, pageIds })),
      pages,
    })],
    ["navigation.json", json({ pages: section("navigation") })],
    ["collections.json", json({ pages: section("collections") })],
    ["forms.json", json({ pages: section("forms") })],
    ["README-fa.md", [
      "# نقشهٔ ساختار سایت",
      "",
      "هر ثبت، ساختار صفحه را در لحظهٔ کلیک توصیف می‌کند. شناسهٔ pageId بین فایل‌ها مشترک است.",
      "فایل overview.json نام‌ها و دسته‌ها را دارد. navigation.json مسیرها و نشانه‌های صفحه‌بندی را دارد. collections.json جدول‌ها، ستون‌ها و فهرست‌ها را دارد. forms.json ساختار فرم‌ها و فیلدهای قابل مشاهده را دارد.",
      "",
      "انتخابگر selector در سند همان صفحه آزمایش شود. اگر framePath خالی نیست، انتخابگرهای آن را به ترتیب برای ورود به قاب‌های تودرتو استفاده کنید. rowSelector و itemSelector نسبی به جدول یا فهرست‌اند. انتخابگر سلول‌ها و اجزای هر آیتم نسبی به سطر یا آیتم‌اند. مقدار :scope به خود عنصر اشاره می‌کند.",
      "",
      "در pathTemplate بخش‌های ناشناخته به :segment و بخش‌های عددی به :number تبدیل شده‌اند. queryKeys فقط نام پارامترهای رایج را دارد. دامنه و مقدار پارامترها در بسته وجود ندارند. برای مسیرهای مشابه از نام ثبت و دسته استفاده کنید.",
      "",
      "جدول‌های مجازی فقط سطرهایی را نشان می‌دهند که هنگام کلیک در DOM ساخته شده‌اند. قاب‌های غیرقابل دسترس و Shadow DOM در خروجی پوشش داده نمی‌شوند. انتخابگرهای وابسته به ترتیب عناصر پس از تغییر صفحه یا مرتب‌سازی باید بررسی شوند.",
      "",
      "نام و دسته را کاربر وارد کرده است. برچسب‌ها و نام‌های فنی فقط در ثبت‌هایی نوشته می‌شوند که گزینهٔ مربوط فعال بوده است. فایل‌ها را قبل از اشتراک‌گذاری مرور کنید.",
      "",
    ].join("\n")],
  ];
}

// Store the small UTF-8 text files in a standard, uncompressed ZIP.
function zipFiles(files) {
  const encoder = new TextEncoder();
  const crcTable = Array.from({ length: 256 }, (_, index) => {
    let crc = index;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return crc;
  });
  const contents = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;

  for (const [filename, content] of files) {
    const name = encoder.encode(filename);
    const data = encoder.encode(content);
    let checksum = 0xffffffff;
    for (const byte of data) checksum = (checksum >>> 8) ^ crcTable[(checksum ^ byte) & 0xff];
    checksum = (checksum ^ 0xffffffff) >>> 0;

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(12, 33, true);
    local.setUint32(14, checksum, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    contents.push(local.buffer, name, data);

    const index = new DataView(new ArrayBuffer(46));
    index.setUint32(0, 0x02014b50, true);
    index.setUint16(4, 20, true);
    index.setUint16(6, 20, true);
    index.setUint16(8, 0x0800, true);
    index.setUint16(14, 33, true);
    index.setUint32(16, checksum, true);
    index.setUint32(20, data.length, true);
    index.setUint32(24, data.length, true);
    index.setUint16(28, name.length, true);
    index.setUint32(42, offset, true);
    directory.push(index.buffer, name);
    directorySize += index.byteLength + name.length;
    offset += local.byteLength + name.length + data.length;
  }

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...contents, ...directory, end.buffer], { type: "application/zip" });
}
