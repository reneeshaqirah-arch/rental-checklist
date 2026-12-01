// Tenant page: opened from the personal link tenant.html#t=<token>
(function () {
  const api = window.RC_API;
  const t = (k, v) => RC.t(k, v);
  const esc = RC.esc;
  const $ = s => document.querySelector(s);
  const main = $("#main");
  const KINDS = ["rent", "water", "electricity"];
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

  function billOf(kind, ym) { return data.bills.find(b => b.kind === kind && b.period_month.slice(0, 7) === ym); }

  function form(kind, b) {
    if (b && b.state === "approved") return "";
    const util = kind !== "rent";
    return `<form class="stack upForm" data-kind="${kind}" style="margin-top:10px">
      ${util ? `<div class="grid">
        <div><label>${t("tBillMonth")}</label><select name="month">
          <option value="${thisMonth}">${esc(RC.monthName(thisMonth))}</option><option value="${lastMonth}">${esc(RC.monthName(lastMonth))}</option></select></div>
        <div><label>${t("tBillAmount")}</label><input name="amount" type="number" inputmode="decimal" min="0" step="0.01" required></div></div>`
        : `<input type="hidden" name="month" value="${thisMonth}">`}
      <div><label>${t("tReceipt")}</label><input name="file" type="file" accept="image/*,application/pdf" required></div>
      <button class="primary" type="submit">${b && b.state === "submitted" ? t("tReplace") : t("tSubmit")}</button>
      <div class="error small"></div>
    </form>`;
  }

  function card(kind) {
    const b = billOf(kind, thisMonth);
    const c = b ? b.colour : "grey";
    return `<div class="card chip ${c}" style="border-left-width:6px">
      <div class="row spread"><h3 style="margin:0">${t(kind)}</h3><span class="badge ${c}">${esc(RC.statusLabel(b))}</span></div>
      ${b ? `<div style="font-size:20px;font-weight:600">${RC.rm(b.amount)}</div>
        <div class="small muted">${t("due")} ${RC.date(b.due_date)}</div>` : `<div class="small muted">${esc(RC.monthName(thisMonth))}</div>`}
      ${b && b.landlord_note ? `<div class="notice small" style="margin:8px 0 0">${esc(b.landlord_note)}</div>` : ""}
      ${form(kind, b)}
    </div>`;
  }

  function history() {
    const old = data.bills.filter(b => b.period_month.slice(0, 7) !== thisMonth);
    if (!old.length) return "";
    return `<div class="card"><h2>${t("tHistory")}</h2><table>
      ${old.map(b => `<tr><td>${esc(RC.monthName(b.period_month))}</td><td>${t(b.kind)}</td><td>${RC.rm(b.amount)}</td>
        <td><span class="badge ${b.colour}">${esc(RC.statusLabel(b))}</span></td></tr>`).join("")}</table></div>`;
  }

  function render() {
    header();
    if (!data) return;
    const tn = data.tenant;
    const unit = [tn.unit, data.property && data.property.name].filter(Boolean).join(", ");
    const ll = data.landlord || {};
    main.innerHTML = `
      ${api.demo ? `<div class="notice" style="margin-top:16px">${t("demo")}</div>` : ""}
      <div style="margin:16px 0">
        <h2 style="margin:0 0 4px;font-size:20px">${esc(t("tWelcome", { name: tn.name }))}</h2>
        <div class="muted">${esc(t("tIntro", { unit }))}</div>
        ${ll.phone ? `<a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="https://wa.me/${RC.waPhone(ll.phone)}">${t("tContact")}${ll.name ? " (" + esc(ll.name) + ")" : ""}</a>` : ""}
      </div>
      <h2>${esc(RC.monthName(thisMonth))}</h2>
      ${KINDS.map(card).join("")}
      ${history()}`;
  }

  main.addEventListener("submit", async e => {
    const f = e.target.closest(".upForm"); if (!f) return;
    e.preventDefault();
    const err = f.querySelector(".error"); const btn = f.querySelector("button"); err.textContent = "";
    const fd = new FormData(f);
    const file = fd.get("file");
    if (file && file.size > 5 * 1024 * 1024) { err.textContent = t("e_file_too_large"); return; }
    fd.append("token", token); fd.append("kind", f.dataset.kind);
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
