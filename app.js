// Landlord dashboard
(function () {
  const api = window.RC_API;
  const t = (k, v) => RC.t(k, v);
  const esc = RC.esc;
  const $ = s => document.querySelector(s);
  const main = $("#main");
  const dlg = $("#dlg");
  const KINDS = ["rent", "water", "electricity"];

  const state = {
    session: null, profile: null, tab: "dashboard",
    month: RC.today().slice(0, 7) + "-01",
    properties: [], tenants: [], bills: [], pending: [],
    authMode: "signin", authMsg: "",
  };

  // ---------- helpers ----------
  function withLang(lang, fn) { const old = RC.lang; RC.lang = lang; try { return fn(); } finally { RC.lang = old; } }
  function tenantLink(tn) { return new URL("tenant.html", location.href).href.split("?")[0] + "#t=" + tn.access_token; }
  function billsFor(tn) { const m = {}; for (const b of state.bills) if (b.tenant_id === tn.id) m[b.kind] = b; return m; }
  function propName(id) { return (state.properties.find(p => p.id === id) || {}).name || ""; }
  function unitText(tn) { return [tn.unit_label, propName(tn.property_id)].filter(Boolean).join(", "); }

  function reminderText(tn) {
    return withLang(tn.language, () => {
      const bs = billsFor(tn);
      const open = KINDS.map(k => bs[k]).filter(b => b && b.colour !== "green");
      const lines = [t("msgHello", { name: tn.full_name })];
      if (open.length) {
        lines.push(t("msgOutstanding", { unit: unitText(tn), month: RC.monthName(state.month) }));
        for (const b of open) lines.push(`- ${t(b.kind)}: ${RC.rm(b.amount)} (${t("due")} ${RC.date(b.due_date)}) - ${RC.statusLabel(b)}${b.landlord_note ? " - " + b.landlord_note : ""}`);
      } else {
        lines.push(t("msgAllGood", { month: RC.monthName(state.month) }));
      }
      lines.push("", t("msgLinkLine", { link: tenantLink(tn) }), t("msgThanks"));
      return lines.join("\n");
    });
  }
  // ---------- late payments (all months) ----------
  function daysLate(b) { return Math.round((Date.parse(RC.today()) - Date.parse(b.due_date)) / 86400000); }
  function lateText(tn, items) {
    return withLang(tn.language, () => {
      const lines = [t("msgHello", { name: tn.full_name }), "", t("msgLateIntro", { unit: unitText(tn) })];
      for (const b of items) {
        const d = daysLate(b);
        lines.push(`- ${t(b.kind)} (${RC.monthName(b.period_month)}): ${b.amount == null ? "-" : RC.rm(b.amount)}, ${t("due")} ${RC.date(b.due_date)} (${d === 1 ? t("dayLate") : t("daysLate", { n: d })})${b.landlord_note ? " - " + b.landlord_note : ""}`);
      }
      lines.push("", t("msgLatePay"), tenantLink(tn), "", t("msgThanks"));
      return lines.join("\n");
    });
  }
  function renderLate() {
    const groups = [];
    for (const b of state.late || []) {
      const tn = state.tenants.find(x => x.id === b.tenant_id && x.active); if (!tn) continue;
      let g = groups.find(x => x.tn === tn); if (!g) groups.push(g = { tn, items: [] });
      g.items.push(b);
    }
    if (!groups.length) return `<div class="card late-card ok"><b>${t("lateTitle")}</b> <span class="muted">${t("noLate")}</span></div>`;
    const n = groups.reduce((s, g) => s + g.items.length, 0);
    let html = `<div class="card late-card"><div class="row spread"><h2 style="margin:0">⚠ ${t("lateTitle")} (${n})</h2></div>
      <p class="small muted" style="margin:4px 0 10px">${t("lateHint")}</p>`;
    for (const { tn, items } of groups) {
      const total = items.reduce((s, b) => s + (Number(b.amount) || 0), 0);
      const subject = withLang(tn.language, () => t("msgLateSubject", { unit: unitText(tn) }));
      const text = lateText(tn, items);
      html += `<div class="late-tenant">
        <div class="row spread"><div><b>${esc(tn.full_name)}</b> <span class="muted">${esc(unitText(tn))}</span></div>
          <span class="small"><b>${t("lateTotal")}: ${RC.rm(total)}</b></span></div>
        <ul class="late-list">${items.map(b => { const d = daysLate(b); return `<li>
          <span class="badge ${b.colour === "red" ? "red" : "amber"}">${esc(RC.statusLabel(b))}</span>
          <span><b>${t(b.kind)}</b> · ${esc(RC.monthName(b.period_month))} · ${b.amount == null ? "-" : RC.rm(b.amount)}</span>
          <span class="small muted">${t("due")} ${RC.date(b.due_date)} · ${d === 1 ? t("dayLate") : t("daysLate", { n: d })}</span></li>`; }).join("")}</ul>
        <div class="row">
          ${tn.phone ? `<a class="btn wa" target="_blank" rel="noopener" href="${esc(waUrl(tn.phone, text))}">${t("remindWa")}</a>` : ""}
          ${tn.email ? `<a class="btn" target="_blank" rel="noopener" href="${esc(gmailUrl(tn.email, subject, text))}">${t("remindEmail")}</a>` : ""}
        </div></div>`;
    }
    return html + `</div>`;
  }
  function linkText(tn) { return withLang(tn.language, () => t("msgLinkIntro", { name: tn.full_name, unit: unitText(tn) }) + "\n" + tenantLink(tn)); }
  function waUrl(phone, text) { return "https://wa.me/" + RC.waPhone(phone) + "?text=" + encodeURIComponent(text); }
  function gmailUrl(to, subject, body) {
    return "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(to || "") + "&su=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }
  function mailUrl(tn, body) {
    const subject = withLang(tn.language, () => t("msgSubject", { unit: unitText(tn) }));
    return gmailUrl(tn.email, subject, body || reminderText(tn));
  }
  // Full status of one tenant for the selected month, as plain text and as an HTML table (for Gmail paste)
  function statusCopy(tn) {
    return withLang(tn.language, () => {
      const bs = billsFor(tn);
      const title = t("msgStatusTitle", { unit: unitText(tn), month: RC.monthName(state.month) });
      const rows = KINDS.map(k => { const b = bs[k]; return [t(k), RC.statusLabel(b), b ? RC.rm(b.amount) : "-", b ? RC.date(b.due_date) : "-", b ? b.colour : "grey"]; });
      const text = [t("msgHello", { name: tn.full_name }), "", title, ...rows.map(r => r[2] === "-" ? `- ${r[0]}: ${r[1]}` : `- ${r[0]}: ${r[1]}, ${r[2]} (${t("due")} ${r[3]})`), "", t("msgLinkLine", { link: tenantLink(tn) }), t("msgThanks")].join("\n");
      const col = { green: "#1e7d45", amber: "#a86400", red: "#b3261e", grey: "#666" };
      const td = 'style="border:1px solid #ddd;padding:6px 10px;text-align:left"';
      const html = `<p>${esc(t("msgHello", { name: tn.full_name }))}</p><p><b>${esc(title)}</b></p>
        <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">
        <tr>${[t("item"), t("status"), t("amount"), t("due")].map(h => `<th ${td}>${esc(h)}</th>`).join("")}</tr>
        ${rows.map(r => `<tr><td ${td}>${esc(r[0])}</td><td ${td}><b style="color:${col[r[4]] || "#666"}">${esc(r[1])}</b></td><td ${td}>${esc(r[2])}</td><td ${td}>${esc(r[3])}</td></tr>`).join("")}
        </table><p>${esc(t("msgLinkLine", { link: "" }))}<a href="${esc(tenantLink(tn))}">${esc(tenantLink(tn))}</a></p><p>${esc(t("msgThanks"))}</p>`;
      return { text, html };
    });
  }
  async function copyStatus(tn) {
    const { text, html } = statusCopy(tn);
    try {
      if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
      else await navigator.clipboard.writeText(text);
      RC.toast(t("statusCopied"));
    } catch { window.prompt(t("copyStatus"), text); }
  }
  function newBillText(tn, b) {
    return withLang(tn.language, () => [t("msgHello", { name: tn.full_name }), "",
      t("msgNewBill", { kind: t(b.kind).toLowerCase(), month: RC.monthName(b.period_month), amount: RC.rm(b.amount), due: RC.date(b.due_date) }),
      t("msgNewBillLink", { link: tenantLink(tn) }), "", t("msgThanks")].join("\n"));
  }
  function notifyDialog(tn, b) {
    const text = newBillText(tn, b);
    const subject = withLang(tn.language, () => t("msgSubject", { unit: unitText(tn) }));
    openDialog(`<h3>${t("notifyTitle")}</h3><p class="small muted">${t("notifyHint")}</p>
      <pre class="small" style="white-space:pre-wrap;background:var(--bg);padding:10px;border-radius:8px">${esc(text)}</pre>
      <div class="row">
        ${tn.phone ? `<a class="btn wa" target="_blank" rel="noopener" data-close href="${esc(waUrl(tn.phone, text))}">${t("waTenant")}</a>` : ""}
        ${tn.email ? `<a class="btn" target="_blank" rel="noopener" data-close href="${esc(gmailUrl(tn.email, subject, text))}">${t("emailTenant")}</a>` : ""}
        <button type="button" data-close>${t("later")}</button>
      </div>`);
  }

  async function run(fn) {
    try { return await fn(); }
    catch (e) { console.error(e); RC.toast((e && e.message) ? t("error") + " (" + e.message + ")" : t("error")); }
  }

  async function load() {
    const [props, tens, bills, pending, late] = await Promise.all([api.properties(), api.tenants(), api.bills(state.month), api.pending(), api.late()]);
    Object.assign(state, { properties: props, tenants: tens, bills, pending, late });
  }

  // ---------- header ----------
  function renderHeader() {
    $("#appTitle").textContent = t("app");
    document.title = t("app");
    document.querySelectorAll("#langSwitch button").forEach(b => b.classList.toggle("on", b.dataset.lang === RC.lang));
    const so = $("#signOutBtn"); so.hidden = !state.session; so.textContent = t("signOut");
  }
  $("#langSwitch").addEventListener("click", async e => {
    const l = e.target.dataset.lang; if (!l) return;
    RC.setLang(l); render();
    if (state.session && state.profile && state.profile.language !== l) {
      run(async () => { state.profile = await api.saveProfile(state.profile.id, { language: l }); });
    }
  });
  $("#signOutBtn").addEventListener("click", () => api.signOut());

  // ---------- auth ----------
  function renderAuth() {
    const up = state.authMode === "signup";
    main.innerHTML = `
      <div class="center card stack">
        <h2>${t(up ? "signUp" : "signIn")}</h2>
        ${api.demo ? `<div class="notice">${t("demo")}</div>` : ""}
        ${state.authMsg ? `<div class="notice">${esc(state.authMsg)}</div>` : ""}
        <form id="authForm" class="stack">
          ${up ? `<div><label>${t("yourName")}</label><input name="name" required autocomplete="name"></div>` : ""}
          <div><label>${t("email")}</label><input name="email" type="email" required autocomplete="email"></div>
          <div><label>${t("password")}</label><input name="password" type="password" required minlength="6" autocomplete="${up ? "new-password" : "current-password"}"></div>
          <button class="primary" type="submit">${t(up ? "signUp" : "signIn")}</button>
          <div class="error" id="authErr"></div>
        </form>
        <a href="#" id="authToggle">${t(up ? "haveAccount" : "noAccount")}</a>
      </div>`;
    $("#authToggle").onclick = e => { e.preventDefault(); state.authMode = up ? "signin" : "signup"; state.authMsg = ""; renderAuth(); };
    $("#authForm").onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target); const btn = e.target.querySelector("button"); btn.disabled = true;
      try {
        if (up) {
          const r = await api.signUp(f.get("email"), f.get("password"), f.get("name"));
          if (!r.session) { state.authMode = "signin"; state.authMsg = t("checkEmail"); renderAuth(); }
        } else {
          await api.signIn(f.get("email"), f.get("password"));
        }
      } catch (err) { $("#authErr").textContent = err.message || t("error"); btn.disabled = false; }
    };
  }

  // ---------- tabs ----------
  function renderTabs() {
    const n = state.pending.length;
    const tabs = [["dashboard", t("tabDashboard")], ["review", t("tabReview") + (n ? ` (${n})` : "")], ["properties", t("tabProperties")], ["settings", t("tabSettings")]];
    return `<nav class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${state.tab === k ? "on" : ""}">${esc(l)}</button>`).join("")}</nav>`;
  }

  function chip(kind, b, tn) {
    const c = b ? b.colour : "grey";
    const util = kind !== "rent" && tn;
    const canEdit = util && (!b || b.state !== "approved");
    return `<div class="chip ${c}">
      <div class="row spread"><span class="k">${t(kind)}</span><span class="badge ${c}">${esc(RC.statusLabel(b))}</span></div>
      <div>${b ? RC.rm(b.amount) : "&nbsp;"}</div>
      ${b ? `<div class="small muted">${t("due")} ${RC.date(b.due_date)} · ${t("graceUntil")} ${RC.date(b.grace_ends)}</div>` : ""}
      ${b && b.landlord_note ? `<div class="small">${esc(b.landlord_note)}</div>` : ""}
      <div class="row" style="margin-top:6px">
        ${b && b.bill_path ? `<button class="small" data-billphoto="${b.id}">${t("viewBill")}</button>` : ""}
        ${b && b.receipt_path ? `<button class="small" data-receipt="${b.id}">${t("viewReceipt")}</button>` : ""}
        ${canEdit ? `<button class="small" data-addbill="${tn.id}|${kind}">${t(b ? "editBill" : "addBill")}</button>` : ""}
      </div>
    </div>`;
  }

  function renderDashboard() {
    let g = 0, a = 0, r = 0;
    for (const b of state.bills) { if (b.colour === "green") g++; else if (b.colour === "amber") a++; else if (b.colour === "red") r++; }
    const months = [];
    const [y, m] = RC.today().split("-").map(Number);
    for (let i = -1; i < 12; i++) { const d = new Date(Date.UTC(y, m - 1 - i, 1)); months.push(d.toISOString().slice(0, 10)); }
    let html = (state.properties.length ? renderLate() : "") + `
      <div class="row spread" style="margin-bottom:12px">
        <div class="row"><label for="monthSel" style="margin:0">${t("month")}</label>
          <select id="monthSel" style="width:auto">${months.map(x => `<option value="${x}" ${x === state.month ? "selected" : ""}>${esc(RC.monthName(x))}</option>`).join("")}</select>
        </div>
      </div>
      <div class="summary">
        <div class="tile green"><b>${g}</b>${t("sumGreen")}</div>
        <div class="tile amber"><b>${a}</b>${t("sumAmber")}</div>
        <div class="tile red"><b>${r}</b>${t("sumRed")}</div>
      </div>`;
    if (!state.properties.length) return html + `<div class="card">${t("noProperties")} <button class="primary" data-tab="properties">${t("addProperty")}</button></div>`;
    for (const p of state.properties) {
      const tens = state.tenants.filter(x => x.property_id === p.id && x.active);
      html += `<h2 class="prop-title">${esc(p.name)}</h2>`;
      if (!tens.length) { html += `<div class="card muted">${t("noTenants")}</div>`; continue; }
      for (const tn of tens) {
        const bs = billsFor(tn);
        html += `<div class="card">
          <div class="row spread"><div><b>${esc(tn.full_name)}</b> <span class="muted">${esc(tn.unit_label || "")}</span></div>
            <span class="small muted">${t("rent")}: ${RC.rm(tn.rent_amount)}</span></div>
          <div class="chips">${KINDS.map(k => chip(k, bs[k], tn)).join("")}</div>
          <div class="row" style="margin-bottom:8px">
            <button class="primary" data-addbill="${tn.id}|water">${t("addWaterBill")}</button>
            <button class="primary" data-addbill="${tn.id}|electricity">${t("addElecBill")}</button>
          </div>
          <div class="row">
            ${tn.phone ? `<a class="btn wa" target="_blank" rel="noopener" href="${esc(waUrl(tn.phone, reminderText(tn)))}">${t("waTenant")}</a>` : ""}
            ${tn.email ? `<a class="btn" target="_blank" rel="noopener" href="${esc(mailUrl(tn))}">${t("emailTenant")}</a>` : ""}
            <button data-copystatus="${tn.id}">${t("copyStatus")}</button>
            ${tn.link_sent_at
              ? `<span class="small muted">${t("linkSentOn")} ${RC.date(tn.link_sent_at)}</span>`
              : (tn.phone ? `<a class="btn primary" target="_blank" rel="noopener" data-sendlink="${tn.id}" href="${esc(waUrl(tn.phone, linkText(tn)))}">${t("sendLink")}</a>` : "")}
            <button data-copylink="${tn.id}">${t("copyLink")}</button>
          </div>
        </div>`;
      }
    }
    return html;
  }

  function renderReview() {
    if (!state.pending.length) return `<div class="card muted">${t("nothingToReview")}</div>`;
    return state.pending.map(b => `<div class="card">
      <div class="row spread"><div><b>${t(b.kind)}</b> · ${esc(RC.monthName(b.period_month))}</div><b>${RC.rm(b.amount)}</b></div>
      <div class="muted">${esc(b.tenant_name)} · ${esc(b.unit_label || "")} · ${esc(b.property_name)}</div>
      <div class="row" style="margin-top:10px">
        ${b.bill_path ? `<button data-billphoto="${b.id}">${t("viewBill")}</button>` : ""}
        ${b.receipt_path ? `<button data-receipt="${b.id}">${t("viewReceipt")}</button>` : ""}
        <button class="ok" data-approve="${b.id}">${t("approve")}</button>
        <button class="danger" data-reject="${b.id}">${t("reject")}</button>
      </div></div>`).join("");
  }

  function renderProperties() {
    let html = `<div class="card"><h2>${t("addProperty")}</h2>
      <form id="propForm" class="grid">
        <div><label>${t("propertyName")}</label><input name="name" required></div>
        <div><label>${t("address")}</label><input name="address"></div>
        <div style="align-self:end"><button class="primary" type="submit">${t("addProperty")}</button></div>
      </form></div>`;
    for (const p of state.properties) {
      const tens = state.tenants.filter(x => x.property_id === p.id);
      html += `<div class="card">
        <div class="row spread"><div><h2 style="margin:0">${esc(p.name)}</h2><div class="small muted">${esc(p.address || "")}</div></div>
          <div class="row"><button data-editprop="${p.id}">${t("edit")}</button><button class="danger" data-delprop="${p.id}">${t("delete")}</button></div></div>
        ${tens.length ? `<table style="margin-top:10px"><tr><th>${t("tenantName")}</th><th>${t("unit")}</th><th>${t("rentAmount")}</th><th>${t("contractDay")}</th><th></th></tr>
          ${tens.map(tn => `<tr${tn.active ? "" : ' class="muted"'}><td>${esc(tn.full_name)}</td><td>${esc(tn.unit_label || "")}</td><td>${RC.rm(tn.rent_amount)}</td><td>${tn.contract_day}</td>
            <td><button data-edittenant="${tn.id}">${t("edit")}</button></td></tr>`).join("")}</table>`
          : `<p class="muted">${t("noTenants")}</p>`}
        <button class="primary" data-addtenant="${p.id}" style="margin-top:10px">${t("addTenant")}</button>
      </div>`;
    }
    return html;
  }

  function renderSettings() {
    const p = state.profile || {};
    return `<div class="card"><form id="profForm" class="stack" style="max-width:420px">
      <div><label>${t("displayName")}</label><input name="display_name" value="${esc(p.display_name || "")}"></div>
      <div><label>${t("myPhone")}</label><input name="phone" type="tel" value="${esc(p.phone || "")}" placeholder="012-345 6789"></div>
      <div><label>${t("email")}</label><input value="${esc(state.session.user.email || "")}" disabled></div>
      <button class="primary" type="submit">${t("save")}</button></form></div>`;
  }

  function render() {
    renderHeader();
    if (!state.session) return renderAuth();
    const body = { dashboard: renderDashboard, review: renderReview, properties: renderProperties, settings: renderSettings }[state.tab]();
    main.innerHTML = (api.demo ? `<div class="notice" style="margin-top:16px">${t("demo")}</div>` : "") + renderTabs() + body;
  }

  async function refresh() { await run(load); render(); }

  // ---------- dialogs ----------
  function openDialog(html, onReady) { $("#dlgBody").innerHTML = html; dlg.showModal(); if (onReady) onReady($("#dlgBody")); }
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.dataset.close !== undefined) dlg.close(); });

  async function showReceipt(id) {
    const b = state.bills.concat(state.pending).find(x => x.id === id); if (!b) return;
    const url = await run(() => api.receiptUrl(b.receipt_path)); if (!url) return;
    const isPdf = /\.pdf$/i.test(b.receipt_path);
    openDialog(`<h3>${t(b.kind)} · ${esc(RC.monthName(b.period_month))} · ${RC.rm(b.amount)}</h3>
      <p class="muted small">${esc(b.tenant_name)} · ${esc(b.unit_label || "")}</p>
      ${isPdf ? `<iframe src="${esc(url)}" style="height:60vh"></iframe>` : `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${t("viewReceipt")}"></a>`}
      <div class="row" style="margin-top:12px">
        ${b.state === "submitted" ? `<button class="ok" data-approve="${b.id}">${t("approve")}</button><button class="danger" data-reject="${b.id}">${t("reject")}</button>` : ""}
        <button data-close>${t("close")}</button></div>`);
  }

  function rejectDialog(id) {
    openDialog(`<form id="rejForm" class="stack"><h3>${t("reject")}</h3>
      <div><label>${t("rejectReason")}</label><textarea name="note" rows="3" required></textarea></div>
      <div class="row"><button class="danger" type="submit">${t("reject")}</button><button type="button" data-close>${t("cancel")}</button></div></form>`,
      el => el.querySelector("#rejForm").onsubmit = async e => {
        e.preventDefault();
        await run(() => api.reviewBill(id, false, new FormData(e.target).get("note")));
        dlg.close(); refresh();
      });
  }

  function propertyDialog(p) {
    openDialog(`<form id="epForm" class="stack"><h3>${t("edit")}</h3>
      <div><label>${t("propertyName")}</label><input name="name" required value="${esc(p.name)}"></div>
      <div><label>${t("address")}</label><input name="address" value="${esc(p.address || "")}"></div>
      <div class="row"><button class="primary" type="submit">${t("save")}</button><button type="button" data-close>${t("cancel")}</button></div></form>`,
      el => el.querySelector("#epForm").onsubmit = async e => {
        e.preventDefault(); const f = new FormData(e.target);
        await run(() => api.saveProperty({ id: p.id, name: f.get("name"), address: f.get("address") }));
        dlg.close(); RC.toast(t("saved")); refresh();
      });
  }

  function dueFor(month, day) {
    const [y, m] = month.split("-").map(Number); const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return `${month.slice(0, 7)}-${String(Math.min(day, last)).padStart(2, "0")}`;
  }

  function billDialog(tn, kind) {
    const months = [];
    const [y, m] = RC.today().split("-").map(Number);
    for (let i = -1; i < 4; i++) months.push(new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 10));
    if (!months.includes(state.month)) months.push(state.month);
    const cur = state.bills.find(b => b.tenant_id === tn.id && b.kind === kind && b.period_month === state.month);
    const month = state.month;
    openDialog(`<form id="billForm" class="stack"><h3>${t(cur ? "editBill" : "addBill")}: ${t(kind)}</h3>
      <p class="muted small" style="margin:0">${esc(tn.full_name)} · ${esc(unitText(tn))}</p>
      <div><label>${t("billPhoto")}${cur && cur.bill_path ? " (" + t("billPhotoKeep") + ")" : ""}</label><input name="file" type="file" accept="image/*,application/pdf,.docx"></div>
      <div class="grid">
        <div><label>${t("tBillMonth")}</label><select name="period_month">${months.map(x => `<option value="${x}" ${x === month ? "selected" : ""}>${esc(RC.monthName(x))}</option>`).join("")}</select></div>
        <div><label>${t("tBillAmount")}</label><input name="amount" type="number" inputmode="decimal" min="0" step="0.01" required value="${esc(cur ? cur.amount ?? "" : "")}"></div>
        <div><label>${t("dueDate")}</label><input name="due_date" type="date" required value="${esc(cur ? cur.due_date : dueFor(month, tn.contract_day))}"></div>
      </div>
      <p class="small" id="readNote" style="margin:0;color:var(--brand)"></p>
      <p class="small muted" style="margin:0">${t("billHint")}</p>
      <div class="error small"></div>
      <div class="row spread"><div class="row"><button class="primary" type="submit">${t("save")}</button><button type="button" data-close>${t("cancel")}</button></div>
        ${cur && cur.state !== "approved" ? `<button type="button" class="danger" data-delbill="${cur.id}">${t("delete")}</button>` : ""}</div></form>`,
      el => {
        const f = el.querySelector("#billForm");
        f.period_month.onchange = () => { f.due_date.value = dueFor(f.period_month.value, tn.contract_day); };
        // Read the bill automatically once a photo or PDF is attached
        f.file.onchange = async () => {
          const file = f.file.files[0]; const note = el.querySelector("#readNote"); const btn = f.querySelector("button[type=submit]");
          if (!file || !api.readBill) return;
          if (!/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(file.type) && !window.RC_isDocx(file)) { note.textContent = t("e_bad_file_type"); return; }
          note.textContent = t("readingBill"); btn.disabled = true;
          try {
            const r = await api.readBill(file, kind);
            if (r.period_month) {
              if (![...f.period_month.options].some(o => o.value === r.period_month)) f.period_month.add(new Option(RC.monthName(r.period_month), r.period_month));
              f.period_month.value = r.period_month;
            }
            if (r.amount != null) f.amount.value = r.amount;
            if (r.due_date) f.due_date.value = r.due_date;
            else if (r.period_month) f.due_date.value = dueFor(r.period_month, tn.contract_day);
            const wrongKind = r.kind && r.kind !== kind ? " " + t("readOtherKind", { kind: t(r.kind) }) : "";
            note.textContent = (r.amount != null || r.due_date ? t("readDone") : t("readNothing")) + wrongKind;
          } catch (err) {
            note.textContent = err && err.message === "reader_not_set_up" ? t("readNotSetUp") : t("readNothing");
          } finally { btn.disabled = false; }
        };
        f.onsubmit = async e => {
          e.preventDefault(); const fd = new FormData(f); const btn = f.querySelector("button[type=submit]");
          const file = fd.get("file");
          if (file && file.size > 5 * 1024 * 1024) { f.querySelector(".error").textContent = t("e_file_too_large"); return; }
          btn.disabled = true;
          const ok = await run(() => api.saveBill({ tenant_id: tn.id, kind, period_month: fd.get("period_month"),
            amount: Number(fd.get("amount")), due_date: fd.get("due_date") }, file));
          btn.disabled = false;
          if (ok) {
            dlg.close(); RC.toast(t("saved")); state.month = fd.get("period_month"); await refresh();
            const saved = state.bills.find(b => b.tenant_id === tn.id && b.kind === kind && b.period_month === state.month)
              || { kind, period_month: fd.get("period_month"), amount: Number(fd.get("amount")), due_date: fd.get("due_date") };
            if (tn.phone || tn.email) notifyDialog(tn, saved);
          }
        };
      });
  }

  async function showBillPhoto(id) {
    const b = state.bills.concat(state.pending).find(x => x.id === id); if (!b || !b.bill_path) return;
    const url = await run(() => api.receiptUrl(b.bill_path)); if (!url) return;
    const isPdf = /\.pdf$/i.test(b.bill_path);
    openDialog(`<h3>${t(b.kind)} · ${esc(RC.monthName(b.period_month))} · ${RC.rm(b.amount)}</h3>
      ${/\.docx$/i.test(b.bill_path) ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${t("openFile")}</a>` : isPdf ? `<iframe src="${esc(url)}" style="height:60vh"></iframe>` : `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${t("viewBill")}"></a>`}
      <div class="row" style="margin-top:12px"><button data-close>${t("close")}</button></div>`);
  }

  let docCache = [];
  async function loadDocs(tn) {
    const box = $("#docList"); if (!box) return;
    const docs = await run(() => api.docs(tn.id)); if (!docs) { box.textContent = ""; return; }
    docCache = docs;
    box.innerHTML = docs.length ? docs.map(d => `<div class="row spread"><span>${esc(d.name)} <span class="muted">· ${RC.date(d.created_at)}</span></span>
      <span class="row"><button type="button" class="small" data-opendoc="${d.id}">${t("open")}</button><button type="button" class="small danger" data-deldoc="${d.id}">${t("delete")}</button></span></div>`).join("")
      : t("noDocs");
    const inp = $("#docFile");
    inp.onchange = async () => {
      const file = inp.files[0]; if (!file) return;
      if (file.size > 5 * 1024 * 1024) { RC.toast(t("e_file_too_large")); inp.value = ""; return; }
      inp.disabled = true;
      const ok = await run(() => api.uploadDoc(tn.id, file));
      inp.disabled = false; inp.value = "";
      if (ok) { RC.toast(t("saved")); loadDocs(tn); }
    };
  }

  function tenantDialog(tn, propertyId) {
    const x = tn || { property_id: propertyId, language: "ms", contract_day: 1, grace_days: 7, active: true, contract_start: RC.today() };
    const opt = (v, l, cur) => `<option value="${v}" ${v === cur ? "selected" : ""}>${l}</option>`;
    openDialog(`<form id="tnForm" class="stack"><h3>${t(tn ? "editTenant" : "addTenant")}</h3>
      <div class="grid">
        <div><label>${t("tenantName")}</label><input name="full_name" required value="${esc(x.full_name || "")}"></div>
        <div><label>${t("unit")}</label><input name="unit_label" value="${esc(x.unit_label || "")}"></div>
        <div><label>${t("phone")}</label><input name="phone" type="tel" placeholder="012-345 6789" value="${esc(x.phone || "")}"></div>
        <div><label>${t("email")}</label><input name="email" type="email" value="${esc(x.email || "")}"></div>
        <div><label>${t("rentAmount")}</label><input name="rent_amount" type="number" min="0" step="0.01" required value="${esc(x.rent_amount ?? "")}"></div>
        <div><label>${t("contractDay")}</label><input name="contract_day" type="number" min="1" max="31" required value="${esc(x.contract_day)}"></div>
        <div><label>${t("graceDays")}</label><input name="grace_days" type="number" min="0" max="60" required value="${esc(x.grace_days)}"></div>
        <div><label>${t("tenantLang")}</label><select name="language">${opt("ms", "Bahasa Malaysia", x.language)}${opt("en", "English", x.language)}</select></div>
        <div><label>${t("contractStart")}</label><input name="contract_start" type="date" required value="${esc(x.contract_start || "")}"></div>
        <div><label>${t("contractEnd")}</label><input name="contract_end" type="date" value="${esc(x.contract_end || "")}"></div>
        <div><label>${t("tabProperties")}</label><select name="property_id">${state.properties.map(p => opt(p.id, esc(p.name), x.property_id)).join("")}</select></div>
        <div style="align-self:end"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="active" style="width:auto" ${x.active ? "checked" : ""}> ${t("active")}</label></div>
      </div>
      ${tn ? `<div class="row"><button type="button" data-copylink="${tn.id}">${t("copyLink")}</button><button type="button" data-newlink="${tn.id}">${t("newLink")}</button></div>
      <div class="card" style="background:var(--bg);margin:0"><h3>${t("documents")}</h3><p class="small muted" style="margin:0 0 8px">${t("docsHint")}</p>
        <div id="docList" class="stack small muted">…</div>
        <label style="margin-top:10px">${t("uploadDoc")}</label><input type="file" id="docFile" accept="image/*,application/pdf"></div>` : ""}
      <div class="row spread"><div class="row"><button class="primary" type="submit">${t("save")}</button><button type="button" data-close>${t("cancel")}</button></div>
        ${tn ? `<button type="button" class="danger" data-deltenant="${tn.id}">${t("delete")}</button>` : ""}</div></form>`,
      el => { if (tn) loadDocs(tn); el.querySelector("#tnForm").onsubmit = async e => {
        e.preventDefault(); const f = new FormData(e.target);
        const row = {
          id: tn && tn.id, property_id: f.get("property_id"), full_name: f.get("full_name").trim(), unit_label: f.get("unit_label").trim() || null,
          phone: f.get("phone").trim() || null, email: f.get("email").trim() || null, language: f.get("language"),
          rent_amount: Number(f.get("rent_amount")), contract_day: Number(f.get("contract_day")), grace_days: Number(f.get("grace_days")),
          contract_start: f.get("contract_start"), contract_end: f.get("contract_end") || null, active: f.get("active") === "on",
        };
        if (!row.id) delete row.id;
        const ok = await run(() => api.saveTenant(row));
        if (ok) { dlg.close(); RC.toast(t("saved")); refresh(); }
      }; });
  }

  // ---------- events ----------
  document.addEventListener("click", async e => {
    const el = e.target.closest("[data-tab],[data-receipt],[data-approve],[data-reject],[data-copylink],[data-sendlink],[data-newlink],[data-editprop],[data-delprop],[data-addtenant],[data-edittenant],[data-deltenant],[data-addbill],[data-billphoto],[data-delbill],[data-opendoc],[data-deldoc],[data-copystatus]");
    if (!el) return;
    const d = el.dataset;
    if (d.tab) { state.tab = d.tab; render(); window.scrollTo(0, 0); }
    else if (d.receipt) showReceipt(d.receipt);
    else if (d.billphoto) showBillPhoto(d.billphoto);
    else if (d.copystatus) { const tn = state.tenants.find(x => x.id === d.copystatus); if (tn) copyStatus(tn); }
    else if (d.opendoc) {
      const doc = docCache.find(x => x.id === d.opendoc); if (!doc) return;
      const w = window.open("", "_blank");
      const url = await run(() => api.receiptUrl(doc.path));
      if (url && w) w.location = url; else if (w) w.close();
    }
    else if (d.deldoc) {
      const doc = docCache.find(x => x.id === d.deldoc); if (!doc || !confirm(t("deleteDocConfirm"))) return;
      await run(() => api.deleteDoc(doc));
      const tn = state.tenants.find(x => x.id === doc.tenant_id); if (tn) loadDocs(tn);
    }
    else if (d.addbill) { const [tid, kind] = d.addbill.split("|"); const tn = state.tenants.find(x => x.id === tid); if (tn) billDialog(tn, kind); }
    else if (d.delbill) { if (confirm(t("deleteBillConfirm"))) { await run(() => api.deleteBill(d.delbill)); dlg.close(); refresh(); } }
    else if (d.approve) { el.disabled = true; await run(() => api.reviewBill(d.approve, true)); if (dlg.open) dlg.close(); refresh(); }
    else if (d.reject) rejectDialog(d.reject);
    else if (d.copylink) {
      const tn = state.tenants.find(x => x.id === d.copylink);
      try { await navigator.clipboard.writeText(tenantLink(tn)); RC.toast(t("linkCopied")); } catch { window.prompt(t("copyLink"), tenantLink(tn)); }
    }
    else if (d.sendlink) { run(async () => { await api.markLinkSent(d.sendlink); refresh(); }); } // link opens WhatsApp normally
    else if (d.newlink) {
      if (!confirm(t("newLinkConfirm"))) return;
      const tok = await run(() => api.resetLink(d.newlink));
      if (tok) { dlg.close(); await refresh(); const tn = state.tenants.find(x => x.id === d.newlink); if (tn) tenantDialog(tn); RC.toast(t("saved")); }
    }
    else if (d.editprop) propertyDialog(state.properties.find(p => p.id === d.editprop));
    else if (d.delprop) { if (confirm(t("deletePropConfirm"))) { await run(() => api.deleteProperty(d.delprop)); refresh(); } }
    else if (d.addtenant) tenantDialog(null, d.addtenant);
    else if (d.edittenant) tenantDialog(state.tenants.find(x => x.id === d.edittenant));
    else if (d.deltenant) { if (confirm(t("deleteTenantConfirm"))) { await run(() => api.deleteTenant(d.deltenant)); dlg.close(); refresh(); } }
  });

  document.addEventListener("change", e => {
    if (e.target.id === "monthSel") { state.month = e.target.value; refresh(); }
  });

  document.addEventListener("submit", async e => {
    if (e.target.id === "propForm") {
      e.preventDefault(); const f = new FormData(e.target); const btn = e.target.querySelector("button[type=submit]");
      btn.disabled = true;
      const ok = await run(() => api.saveProperty({ name: f.get("name").trim(), address: f.get("address").trim() }));
      btn.disabled = false;
      if (ok) { RC.toast(t("saved")); refresh(); }
    } else if (e.target.id === "profForm") {
      e.preventDefault(); const f = new FormData(e.target);
      const p = await run(() => api.saveProfile(state.profile.id, { display_name: f.get("display_name").trim(), phone: f.get("phone").trim() || null }));
      if (p) { state.profile = p; RC.toast(t("saved")); }
    }
  });

  // ---------- start ----------
  async function onSession(s) {
    const was = state.session && state.session.user.id;
    state.session = s;
    if (!s) { state.profile = null; render(); return; }
    if (was === s.user.id && state.profile) return;
    if (state.loading) return;
    state.loading = true;
    try { state.profile = await run(() => api.profile()); } finally { state.loading = false; }
    let chosen = ""; try { chosen = localStorage.getItem("rc_lang") || ""; } catch {}
    if (state.profile && state.profile.language && !chosen) RC.setLang(state.profile.language);
    await refresh();
  }
  api.onAuth(s => onSession(s));
  run(async () => onSession(await api.session())).then(() => { if (!state.session) render(); });
})();
