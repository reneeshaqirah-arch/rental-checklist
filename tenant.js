// Tenant page: opened from the personal link tenant.html#t=<token>
(function () {
  const api = window.RC_API;
  const t = (k, v) => RC.t(k, v);
  const esc = RC.esc;
  const $ = s => document.querySelector(s);
  const main = $("#main");
  const dlg = $("#dlg");
  const token = (new URLSearchParams(location.hash.slice(1)).get("t") || (api.demo ? "demo" : "")).trim();
  let data = null;
  let langChosen = false; try { langChosen = !!localStorage.getItem("rc_lang"); } catch {}

  const thisMonth = RC.today().slice(0, 7);
  const lastMonth = (() => { const [y, m] = thisMonth.split("-").map(Number); return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7); })();

  function header() {
    $("#appTitle").textContent = t("app"); document.title = t("app");
    document.querySelectorAll("#langSwitch button").forEach(b => b.classList.toggle("on", b.dataset.lang === RC.lang));
  }
  $("#langSwitch").addEventListener("click", e => { if (e.target.dataset.lang) { RC.setLang(e.target.dataset.lang); render(); } });

  // Upload form for one bill that is waiting for payment
  function payForm(b) {
    const fixed = b.kind === "rent" || b.amount_set_by_landlord;
    return `<form class="stack upForm" data-kind="${b.kind}" style="margin-top:10px">
      <input type="hidden" name="month" value="${b.period_month.slice(0, 7)}">
      ${fixed ? "" : `<div><label>${t("tBillAmount")}</label><input name="amount" type="number" inputmode="decimal" min="0" step="0.01" required value="${esc(b.amount ?? "")}"></div>`}
      <div><label>${t("tProof")}</label><input name="file" type="file" accept="image/*,application/pdf" required></div>
      <button class="primary" type="submit">${b.state === "submitted" ? t("tReplace") : t("tSubmit")}</button>
      <div class="error small"></div>
    </form>`;
  }

  function billCard(b) {
    const c = b.colour || "grey";
    return `<div class="card chip ${c}" style="border-left-width:6px">
      <div class="row spread"><h3 style="margin:0">${t(b.kind)} · ${esc(RC.monthName(b.period_month))}</h3><span class="badge ${c}">${esc(RC.statusLabel(b))}</span></div>
      <div style="font-size:20px;font-weight:600">${RC.rm(b.amount)}</div>
      <div class="small muted">${t("due")} ${RC.date(b.due_date)}</div>
      ${b.landlord_note ? `<div class="notice small" style="margin:8px 0 0">${esc(b.landlord_note)}</div>` : ""}
      ${b.has_bill ? `<button class="small" style="margin-top:8px" data-bill="${b.id}">${t("viewBill")}</button>` : ""}
      ${b.state === "submitted" ? `<p class="small muted" style="margin:8px 0 0">${t("tWaiting")}</p>` : ""}
      ${payForm(b)}
    </div>`;
  }

  function ownBillForm() {
    return `<details class="card"><summary style="cursor:pointer;font-weight:600">${t("tAddOwnBill")}</summary>
      <p class="small muted">${t("tAddOwnHint")}</p>
      <form class="stack upForm" data-own="1">
        <div class="grid">
          <div><label>${t("billType")}</label><select name="kind"><option value="water">${t("water")}</option><option value="electricity">${t("electricity")}</option></select></div>
          <div><label>${t("tBillMonth")}</label><select name="month">
            <option value="${thisMonth}">${esc(RC.monthName(thisMonth))}</option><option value="${lastMonth}">${esc(RC.monthName(lastMonth))}</option></select></div>
          <div><label>${t("tBillAmount")}</label><input name="amount" type="number" inputmode="decimal" min="0" step="0.01" required></div>
        </div>
        <div><label>${t("tProof")}</label><input name="file" type="file" accept="image/*,application/pdf" required></div>
        <button class="primary" type="submit">${t("tSubmit")}</button>
        <div class="error small"></div>
      </form></details>`;
  }

  // Month-by-month history for the whole tenancy, newest month first
  function history() {
    const tn = data.tenant;
    const byMonth = {};
    for (const b of data.bills) (byMonth[b.period_month.slice(0, 7)] ||= {})[b.kind] = b;
    const billMonths = Object.keys(byMonth).sort();
    let first = (tn.contract_start || billMonths[0] || thisMonth).slice(0, 7);
    if (billMonths[0] && billMonths[0] < first) first = billMonths[0];
    let last = thisMonth;
    if (tn.contract_end && tn.contract_end.slice(0, 7) < last) last = tn.contract_end.slice(0, 7);
    if (billMonths.length && billMonths[billMonths.length - 1] > last) last = billMonths[billMonths.length - 1];
    const months = [];
    let [y, m] = first.split("-").map(Number);
    while (months.length < 240) {
      const ym = `${y}-${String(m).padStart(2, "0")}`; if (ym > last) break;
      months.push(ym); if (++m > 12) { m = 1; y++; }
    }
    months.reverse();
    const cell = b => b
      ? `<span class="badge ${b.colour}">${esc(RC.statusLabel(b))}</span><div class="small muted">${RC.rm(b.amount)}</div>`
      : `<span class="muted">–</span>`;
    const paid = months.filter(ym => byMonth[ym] && byMonth[ym].rent && byMonth[ym].rent.state === "approved").length;
    return `<div class="card"><h2>${t("tHistory")}</h2>
      <p class="small muted" style="margin:0 0 8px">${esc(t("tHistorySummary", { start: RC.date(tn.contract_start), paid, total: months.length }))}</p>
      <div style="overflow-x:auto"><table class="small">
      <tr><th>${t("month")}</th><th>${t("rent")}</th><th>${t("water")}</th><th>${t("electricity")}</th></tr>
      ${months.map(ym => { const r = byMonth[ym] || {}; return `<tr><td><b>${esc(RC.monthName(ym))}</b></td><td>${cell(r.rent)}</td><td>${cell(r.water)}</td><td>${cell(r.electricity)}</td></tr>`; }).join("")}
      </table></div></div>`;
  }

  function render() {
    header();
    if (!data) return;
    const tn = data.tenant;
    const unit = [tn.unit, data.property && data.property.name].filter(Boolean).join(", ");
    const ll = data.landlord || {};
    const open = data.bills.filter(b => b.state !== "approved").sort((a, b) => a.period_month.localeCompare(b.period_month) || a.kind.localeCompare(b.kind));
    main.innerHTML = `
      ${api.demo ? `<div class="notice" style="margin-top:16px">${t("demo")}</div>` : ""}
      <div style="margin:16px 0">
        <h2 style="margin:0 0 4px;font-size:20px">${esc(t("tWelcome", { name: tn.name }))}</h2>
        <div class="muted">${esc(t("tIntro", { unit }))}</div>
        ${ll.phone ? `<a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="https://wa.me/${RC.waPhone(ll.phone)}">${t("tContact")}${ll.name ? " (" + esc(ll.name) + ")" : ""}</a>` : ""}
      </div>
      <h2>${t("tToPay")}</h2>
      ${open.length ? open.map(billCard).join("") : `<div class="card chip green">${t("tAllPaid")}</div>`}
      ${ownBillForm()}
      ${history()}`;
  }

  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.dataset.close !== undefined) dlg.close(); });
  main.addEventListener("click", async e => {
    const el = e.target.closest("[data-bill]"); if (!el) return;
    el.disabled = true;
    try {
      const url = await api.tenantBillUrl(token, el.dataset.bill);
      $("#dlgBody").innerHTML = `<h3>${t("viewBill")}</h3>
        ${/\.docx(\?|$)/i.test(url.split("?")[0]) ? `<p class="muted">${t("wordFile")}</p>` : /\.pdf$/i.test(url.split("?")[0]) ? `<iframe src="${esc(url)}" style="height:60vh"></iframe>` : `<img src="${esc(url)}" alt="">`}
        <div class="row" style="margin-top:12px"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${t("openFile")}</a><button data-close>${t("close")}</button></div>`;
      dlg.showModal();
    } catch (ex) { RC.toast(t("error")); }
    el.disabled = false;
  });

  main.addEventListener("submit", async e => {
    const f = e.target.closest(".upForm"); if (!f) return;
    e.preventDefault();
    const err = f.querySelector(".error"); const btn = f.querySelector("button[type=submit]"); err.textContent = "";
    const fd = new FormData(f);
    const file = fd.get("file");
    if (file && file.size > 5 * 1024 * 1024) { err.textContent = t("e_file_too_large"); return; }
    fd.append("token", token);
    if (!f.dataset.own) fd.append("kind", f.dataset.kind);
    btn.disabled = true;
    try {
      await api.submit(fd);
      RC.toast(t("tSubmitted"));
      data = await api.portal(token);
      render();
    } catch (ex) {
      const k = "e_" + (ex.message || "");
      err.textContent = RC_TEXT.en[k] ? t(k) : t("error");
      btn.disabled = false;
    }
  });

  async function start() {
    header();
    if (!token) { main.innerHTML = `<div class="card center">${t("tInvalid")}</div>`; return; }
    try {
      data = await api.portal(token);
      if (!langChosen && data.tenant.language) RC.setLang(data.tenant.language);
      render();
    } catch (e) {
      console.error(e);
      main.innerHTML = `<div class="card center">${t("tInvalid")}</div>`;
    }
  }
  window.addEventListener("hashchange", () => location.reload());
  start();
})();
