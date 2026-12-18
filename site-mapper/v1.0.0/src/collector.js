"use strict";

// Chrome serializes this function for one execution in the active tab.
function collectPage({ includeLabels, includeNames }) {
  const pageUrl = new URL(location.href);
  const limits = {
    headings: 18, landmarks: 12, links: 48, actions: 30,
    tables: 12, columns: 20, lists: 14, forms: 14, fields: 30, frames: 5,
  };
  const staticSegments = new Set((
    "account accounts admin app archive billing catalog categories category client clients " +
    "dashboard data detail details document documents edit events export filter history home index " +
    "inventory list login main members menu messages notifications orders overview page pages " +
    "panel people products profile projects records report reports results sales search settings " +
    "shop stats summary support tasks users view work workspace workspaces " +
    "داشبورد خانه حساب گزارش گزارش‌ها سفارش سفارش‌ها محصولات کاربران فهرست جستجو تنظیمات"
  ).split(" "));
  const knownParameters = new Set((
    "category direction filter lang limit locale offset order page page-size page_size pagesize " +
    "per-page per_page q query s search size sort sort_by status tab view"
  ).split(" "));
  const landmarkQuery = 'main, nav, aside, [role="main"], [role="navigation"], [role="complementary"], [role="search"], [role="region"]';
  const headingQuery = 'h1, h2, h3, h4, h5, h6, [role="heading"]';
  const tableQuery = 'table, [role="table"], [role="grid"], [role="treegrid"]';
  const dataCellQuery = 'td:not(thead td), [role="cell"], [role="gridcell"], [role="rowheader"]';
  const listQuery = 'ul, ol, [role="list"]';
  const fieldQuery = 'input, select, textarea, [role="textbox"], [role="combobox"], [role="searchbox"], [role="checkbox"], [role="radio"], [role="switch"], [role="spinbutton"]';
  const actionQuery = 'button, [role="button"], input[type="submit"], input[type="button"]';
  const allowedRoles = new Set((
    "button cell checkbox columnheader combobox complementary grid gridcell heading link list listbox " +
    "listitem main navigation radio region row rowgroup rowheader search searchbox spinbutton switch " +
    "tab table textbox treegrid"
  ).split(" "));

  function safeRoute(url) {
    function pathTemplate(pathname) {
      return pathname.split("/").map((segment) => {
        if (!segment) return "";
        try {
          const decoded = decodeURIComponent(segment);
          if (staticSegments.has(decoded.toLowerCase())) return decoded;
          if (/^\d+$/.test(decoded)) return ":number";
        } catch {
          // Keep malformed path segments as placeholders too.
        }
        return ":segment";
      }).join("/");
    }

    function queryNames(params) {
      return [...new Set([...params.keys()].filter((key) => knownParameters.has(key.toLowerCase())))].sort();
    }

    const result = { pathTemplate: pathTemplate(url.pathname), queryKeys: queryNames(url.searchParams) };
    if (/^#!?\/(?!\/)/.test(url.hash)) {
      const fragment = url.hash.replace(/^#!?/, "");
      const separator = fragment.indexOf("?");
      const path = separator < 0 ? fragment : fragment.slice(0, separator);
      const query = separator < 0 ? "" : fragment.slice(separator + 1);
      result.hashRoute = {
        pathTemplate: pathTemplate(path),
        queryKeys: queryNames(new URLSearchParams(query)),
      };
    }
    return result;
  }

  function sameSiteRoute(target, base) {
    if (!target) return null;
    try {
      const url = new URL(target, base);
      return ["http:", "https:"].includes(url.protocol) && url.origin === pageUrl.origin
        ? safeRoute(url) : null;
    } catch {
      return null;
    }
  }

  function safeName(value) {
    if (!includeNames || !value || !/^[a-zA-Z_][a-zA-Z0-9_:-]{0,59}$/.test(value)) return null;
    if (/\d{3}|[a-f0-9]{12,}/i.test(value) || /password|passcode|csrf|xsrf|secret|token|sessionid/i.test(value)) return null;
    return value;
  }

  function visible(element) {
    if (!element || element.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    if (element.tagName === "INPUT" && element.type === "hidden") return false;
    if (typeof element.checkVisibility === "function") {
      return element.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    }
    const style = element.ownerDocument.defaultView.getComputedStyle(element);
    return element.getClientRects().length > 0 && style.visibility === "visible" && style.opacity !== "0";
  }

  function visibleMatches(root, query, limit) {
    const elements = [];
    for (const element of root.querySelectorAll(query)) {
      if (!visible(element)) continue;
      elements.push(element);
      if (elements.length >= limit) break;
    }
    return elements;
  }

  function roleOf(element) {
    const role = element.getAttribute("role");
    return allowedRoles.has(role) ? role : null;
  }

  function tagOf(element) {
    return CSS.escape(element.localName);
  }

  function segmentOf(element) {
    const tag = tagOf(element);
    const siblings = Array.from(element.parentElement?.children ?? []);
    const ofSameType = siblings.filter((node) => node.localName === element.localName);
    return ofSameType.length > 1 ? tag + ":nth-of-type(" + (ofSameType.indexOf(element) + 1) + ")" : tag;
  }

  const selectors = new WeakMap();
  function selectorOf(element) {
    if (selectors.has(element)) return selectors.get(element);
    const doc = element.ownerDocument;
    const segments = [];
    let result = "";
    for (let node = element; node; node = node.parentElement) {
      const stable = [];
      for (const attribute of ["data-testid", "data-test", "data-qa", "name"]) {
        const name = safeName(node.getAttribute(attribute));
        if (name) stable.push(tagOf(node) + "[" + attribute + "=" + CSS.escape(name) + "]");
      }
      const id = safeName(node.getAttribute("id"));
      if (id) stable.push("#" + CSS.escape(id));
      const role = roleOf(node);
      if (role) stable.push(tagOf(node) + '[role="' + role + '"]');
      for (const candidate of stable) {
        const matches = doc.querySelectorAll(candidate);
        if (matches.length === 1 && matches[0] === node) {
          result = [candidate, ...segments].join(" > ");
          break;
        }
      }
      if (result) break;
      segments.unshift(segmentOf(node));
      if (node === doc.body || node === doc.documentElement) break;
    }
    selectors.set(element, result || segments.join(" > "));
    return selectors.get(element);
  }

  function relativeTo(parent, element) {
    const segments = [];
    for (let node = element; node && node !== parent; node = node.parentElement) {
      segments.unshift(segmentOf(node));
    }
    return [":scope", ...segments].join(" > ");
  }

  function scrubLabel(value) {
    const text = value.replace(/\s+/g, " ").trim();
    if (!text || /[\w.+-]+@[\w.-]+|https?:\/\/|\d{5,}|\b[A-Za-z0-9_-]{24,}\b/i.test(text)) return null;
    return text.slice(0, 90);
  }

  function labelOf(element) {
    if (!includeLabels || !element || element.closest(dataCellQuery)) return null;
    const aria = element.getAttribute("aria-label");
    if (aria) return scrubLabel(aria);
    const doc = element.ownerDocument;
    const walker = doc.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const excluded = "input, select, textarea, option, script, style, [contenteditable], " + dataCellQuery;
    const parts = [];
    let length = 0;
    for (let node = walker.nextNode(); node && length < 240; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (parent.closest(excluded) || !visible(parent)) continue;
      const piece = node.nodeValue.trim().slice(0, 240 - length);
      if (!piece) continue;
      parts.push(piece);
      length += piece.length;
    }
    return scrubLabel(parts.join(" "));
  }

  function describe(element, withLabel = false) {
    return {
      selector: selectorOf(element),
      tag: element.localName,
      role: roleOf(element),
      label: withLabel ? labelOf(element) : null,
    };
  }

  function sensitiveField(field) {
    const autocomplete = field.getAttribute("autocomplete") || "";
    const names = [field.getAttribute("name"), field.getAttribute("id")].join(" ");
    return (
      field.localName === "input" && field.type === "password" ||
      /password|one-time-code|(?:^|\s)cc-/i.test(autocomplete) ||
      /password|passwd|passcode|(?:^|[^a-z])otp(?:$|[^a-z])|csrf|xsrf|secret|token/i.test(names)
    );
  }

  function describeField(field) {
    const descriptor = describe(field);
    descriptor.type = field.localName === "input" ? field.type : field.localName;
    descriptor.name = safeName(field.getAttribute("name"));
    descriptor.required = field.required === true || field.getAttribute("aria-required") === "true";
    descriptor.disabled = field.matches(":disabled, [aria-disabled=true]");
    descriptor.label = labelOf(field.labels?.[0]) || labelOf(field);
    return descriptor;
  }

  function fieldsFor(doc) {
    return visibleMatches(doc, fieldQuery, 500).filter((field) => !sensitiveField(field));
  }

  function formForField(field) {
    return field.form || field.closest("form");
  }

  function nativeTable(table) {
    const headers = visibleMatches(table, 'th[scope="col"], th[scope="colgroup"], thead th:not([scope="row"]), thead td', limits.columns * 2)
      .filter((cell) => cell.closest(tableQuery) === table);
    if (!headers.length) {
      const first = Array.from(table.rows).find((row) => visible(row) && Array.from(row.cells).some((cell) => cell.localName === "th"));
      if (first) headers.push(...Array.from(first.cells).filter((cell) => cell.localName === "th" && cell.scope !== "row"));
    }
    const rowSelector = ":scope > tbody > tr:has(> td), :scope > tr:has(> td)";
    const rows = table.querySelectorAll(rowSelector);
    const firstRow = Array.from(rows).find(visible);
    return {
      ...describe(table),
      caption: labelOf(table.caption),
      rowSelector,
      matchingRowCount: rows.length,
      headers: headers.slice(0, limits.columns).map((cell) => ({
        ...describe(cell, true), span: cell.colSpan,
      })),
      cells: firstRow ? Array.from(firstRow.cells).slice(0, limits.columns).map((cell) => ({
        selector: relativeTo(firstRow, cell), tag: cell.localName, span: cell.colSpan,
      })) : [],
    };
  }

  function ariaTable(table) {
    const cellQuery = '[role="cell"], [role="gridcell"], [role="rowheader"]';
    const rowSelector = ':scope [role="row"]:has(' + cellQuery + ')' +
      ':not(:scope :is(' + tableQuery + ') [role="row"])';
    const rows = table.querySelectorAll(rowSelector);
    const firstRow = Array.from(rows).find(visible);
    return {
      ...describe(table),
      caption: includeLabels ? scrubLabel(table.getAttribute("aria-label") || "") : null,
      rowSelector,
      matchingRowCount: rows.length,
      headers: visibleMatches(table, '[role="columnheader"]', limits.columns * 2)
        .filter((cell) => cell.closest(tableQuery) === table).slice(0, limits.columns)
        .map((cell) => describe(cell, true)),
      cells: firstRow ? visibleMatches(firstRow, cellQuery, limits.columns)
        .filter((cell) => cell.closest('[role="row"]') === firstRow)
        .map((cell) => ({ selector: relativeTo(firstRow, cell), tag: cell.localName })) : [],
    };
  }

  function listDescriptor(parent, item, itemSelector, count, kind) {
    const link = item.matches("a[href]") ? item : visibleMatches(item, "a[href]", 1)[0];
    const heading = item.matches(headingQuery) ? item : visibleMatches(item, headingQuery, 1)[0];
    return {
      ...describe(parent),
      kind,
      itemSelector,
      matchingItemCount: count,
      itemLinkSelector: link ? relativeTo(item, link) : null,
      itemHeadingSelector: heading ? relativeTo(item, heading) : null,
    };
  }

  function collections(doc) {
    const results = [];
    const excluded = 'nav, [role="navigation"], header, footer, aside, form, ' + tableQuery;
    for (const parent of visibleMatches(doc, listQuery, 100)) {
      if (parent.closest(excluded)) continue;
      const itemSelector = ':scope > li, :scope > [role="listitem"]';
      const items = parent.querySelectorAll(itemSelector);
      const item = Array.from(items).find(visible);
      if (items.length >= 2 && item) results.push(listDescriptor(parent, item, itemSelector, items.length, "list"));
      if (results.length === limits.lists) return results;
    }

    for (const parent of visibleMatches(doc, "main, section, article, div", 450)) {
      if (parent.closest(excluded + ", " + listQuery)) continue;
      if (parent.children.length < 3 || parent.children.length > 200) continue;
      const groups = new Map();
      for (const child of parent.children) {
        if (!child.matches("div, article, section, a") || !child.firstElementChild) continue;
        const shape = [child.localName, child.firstElementChild.localName, child.className].join("|");
        if (!groups.has(shape)) groups.set(shape, []);
        groups.get(shape).push(child);
      }
      const [similar = []] = Array.from(groups.values()).sort((a, b) => b.length - a.length);
      if (similar.length < 3) continue;
      const first = similar.find(visible);
      if (!first) continue;
      const tag = tagOf(first);
      const queries = Array.from(first.classList).map(safeName).filter(Boolean)
        .map((name) => ":scope > " + tag + "." + CSS.escape(name));
      queries.push(":scope > " + tag);
      queries.push(":scope > " + tag + ":has(> " + tagOf(first.firstElementChild) + ":first-child)");
      const itemSelector = queries.find((query) => {
        const matches = parent.querySelectorAll(query);
        return matches.length === similar.length && similar.every((item, index) => item === matches[index]);
      });
      if (itemSelector) results.push(listDescriptor(parent, first, itemSelector, similar.length, "repeated-siblings"));
      if (results.length === limits.lists) break;
    }
    return results;
  }

  function paginationHint(element) {
    const rel = element.getAttribute("rel") || "";
    if (rel.split(/\s+/i).includes("next")) return "next";
    if (rel.split(/\s+/i).includes("prev")) return "previous";
    const label = element.getAttribute("aria-label") || (element.localName === "input" ? "" : element.textContent.slice(0, 60));
    const words = label.trim();
    if (/^(next(?: page)?|بعدی|صفحه بعدی|صفحهٔ بعدی|[›»])$/i.test(words)) return "next";
    if (/^(prev(?:ious)?(?: page)?|قبلی|صفحه قبلی|صفحهٔ قبلی|[‹«])$/i.test(words)) return "previous";
    if (element.getAttribute("aria-current") === "page") return "current";
    return null;
  }

  function describeDocument(doc, framePath) {
    const links = [];
    const seen = new Set();
    for (const link of visibleMatches(doc, "a[href]", 300)) {
      const route = sameSiteRoute(link.getAttribute("href"), doc.baseURI);
      if (!route) continue;
      const hint = paginationHint(link);
      const landmark = link.closest(landmarkQuery);
      const area = landmark ? selectorOf(landmark) : null;
      const key = JSON.stringify([route, hint, area]);
      if (seen.has(key)) continue;
      seen.add(key);
      const inNavigation = link.closest('nav, [role="navigation"]') !== null;
      links.push({ ...describe(link, inNavigation), route, landmark: area, pagination: hint });
      if (links.length >= limits.links) break;
    }
    const fields = fieldsFor(doc);
    const forms = visibleMatches(doc, "form", limits.forms).map((form) => ({
      ...describe(form),
      method: form.method.toUpperCase(),
      actionRoute: sameSiteRoute(form.action, doc.baseURI),
      fields: fields.filter((field) => formForField(field) === form).slice(0, limits.fields).map(describeField),
    }));

    return {
      framePath,
      title: includeLabels ? scrubLabel(doc.title) : null,
      navigation: {
        landmarks: visibleMatches(doc, landmarkQuery, limits.landmarks).map((element) => ({
          ...describe(element),
          label: includeLabels ? scrubLabel(element.getAttribute("aria-label") || "") : null,
        })),
        headings: visibleMatches(doc, headingQuery, limits.headings).map((element) => ({
          ...describe(element, true),
          level: /^[1-6]$/.test(element.getAttribute("aria-level") || element.localName.slice(1))
            ? Number(element.getAttribute("aria-level") || element.localName.slice(1)) : null,
        })),
        links,
        actions: visibleMatches(doc, actionQuery, limits.actions).map((element) => ({
          ...describe(element, element.localName !== "input" && !element.closest(tableQuery + ", " + listQuery)),
          disabled: element.matches(":disabled, [aria-disabled=true]"),
          pagination: paginationHint(element),
        })),
      },
      collections: {
        tables: visibleMatches(doc, tableQuery, limits.tables).map((table) =>
          table.localName === "table" ? nativeTable(table) : ariaTable(table)),
        lists: collections(doc),
      },
      forms: {
        forms,
        standaloneFields: fields.filter((field) => !formForField(field))
          .slice(0, limits.fields).map(describeField),
      },
    };
  }

  const documents = [];
  let uninspectedFrames = 0;
  function collectDocument(doc, framePath) {
    documents.push(describeDocument(doc, framePath));
    for (const frame of visibleMatches(doc, "iframe, frame", 100)) {
      const nested = frame.contentDocument;
      if (!nested?.body || documents.length >= limits.frames + 1 || framePath.length >= 3) {
        uninspectedFrames++;
        continue;
      }
      collectDocument(nested, [...framePath, selectorOf(frame)]);
    }
  }

  collectDocument(document, []);
  return { origin: pageUrl.origin, route: safeRoute(pageUrl), documents, uninspectedFrames };
}
