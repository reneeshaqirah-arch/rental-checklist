// Data layer. One set of functions, two back ends: Supabase (live) or demo (sample data in memory).
(function () {
  const cfg = window.RC_CONFIG || {};
  const live = !!cfg.SUPABASE_URL;

  function check({ data, error }) { if (error) throw error; return data; }

  // ---------- Live: Supabase ----------
  function liveApi() {
    // Simple in-page lock instead of the browser-wide one: a stuck tab could otherwise
    // hold the shared lock and make every other tab of the app hang on "loading".
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY, {
      auth: { lock: (_name, _timeout, fn) => fn() },
    });
    return {
      demo: false,
      async session() { return check(await sb.auth.getSession()).session; },
      // Never call Supabase inside this callback directly: supabase-js holds its auth lock
      // while the callback runs, so awaiting another query there hangs every later request.
      onAuth(cb) { sb.auth.onAuthStateChange((_e, s) => { setTimeout(() => cb(s), 0); }); },
      async signIn(email, password) { return check(await sb.auth.signInWithPassword({ email, password })); },
      async signUp(email, password, name) {
        return check(await sb.auth.signUp({
          email, password,
          options: { data: { display_name: name }, emailRedirectTo: location.origin + location.pathname },
        }));
      },
      async signOut() { await sb.auth.signOut(); },
      async profile() { return check(await sb.from("landlords").select("*").maybeSingle()); },
      async saveProfile(id, patch) { return check(await sb.from("landlords").update(patch).eq("id", id).select().single()); },
      async properties() { return check(await sb.from("properties").select("*").order("name")); },
      async saveProperty(p) {
        const row = { name: p.name, address: p.address || null };
        return p.id ? check(await sb.from("properties").update(row).eq("id", p.id).select().single())
                    : check(await sb.from("properties").insert(row).select().single());
      },
      async deleteProperty(id) { check(await sb.from("properties").delete().eq("id", id)); },
      async tenants() { return check(await sb.from("tenants").select("*").order("unit_label")); },
      async saveTenant(t) {
        const row = { ...t }; delete row.id; delete row.access_token; delete row.link_sent_at; delete row.created_at; delete row.landlord_id;
        return t.id ? check(await sb.from("tenants").update(row).eq("id", t.id).select().single())
                    : check(await sb.from("tenants").insert(row).select().single());
      },
      async deleteTenant(id) { check(await sb.from("tenants").delete().eq("id", id)); },
      async bills(month) { return check(await sb.from("bill_status").select("*").eq("period_month", month)); },
      async pending() { return check(await sb.from("bill_status").select("*").eq("state", "submitted").order("submitted_at")); },
      async reviewBill(id, approve, note) { check(await sb.rpc("review_bill", { p_bill_id: id, p_approve: approve, p_note: note || null })); },
      async receiptUrl(path) { return check(await sb.storage.from("receipts").createSignedUrl(path, 600)).signedUrl; },
      async resetLink(id) { return check(await sb.rpc("reset_tenant_link", { p_tenant_id: id })); },
      async markLinkSent(id) { check(await sb.from("tenants").update({ link_sent_at: new Date().toISOString() }).eq("id", id)); },
      async portal(token) { return check(await sb.rpc("tenant_portal", { p_token: token })); },
      async submit(form) {
        const res = await fetch(cfg.SUPABASE_URL + "/functions/v1/tenant-upload", {
          method: "POST", body: form, headers: { apikey: cfg.SUPABASE_KEY },
        });
        let body = {}; try { body = await res.json(); } catch {}
        if (!res.ok || !body.ok) throw new Error(body.error || "submit_failed");
        return body;
      },
    };
  }

  // ---------- Demo: sample data ----------
  function demoApi() {
    const today = RC.today();
    const ym = today.slice(0, 7);
    const month = ym + "-01";
    const prevMonth = (() => { const [y, m] = ym.split("-").map(Number); const d = new Date(Date.UTC(y, m - 2, 1)); return d.toISOString().slice(0, 10); })();
    const uid = () => Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
    const addDays = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
    const dueFor = (m, day) => { const [y, mo] = m.split("-").map(Number); const last = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return `${m.slice(0, 7)}-${String(Math.min(day, last)).padStart(2, "0")}`; };
    const colour = (b, grace) => b.state === "approved" ? "green" : b.state === "submitted" ? "amber"
      : today > addDays(b.due_date, grace) ? "red" : today >= b.due_date ? "amber" : "grey";
    const sample = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="100%" height="100%" fill="#fff"/><text x="40" y="80" font-size="28" font-family="sans-serif">Sample receipt</text><text x="40" y="140" font-size="20" font-family="sans-serif">Demo only</text></svg>');

    const db = {
      profile: { id: "me", display_name: "Ren", phone: "0123456789", language: RC.lang },
      properties: [
        { id: "p1", name: "Taman Melati Apartment", address: "Jalan Melati 3, Kuala Lumpur" },
        { id: "p2", name: "Rumah Teres Seksyen 7", address: "Shah Alam, Selangor" },
      ],
      tenants: [
        { id: "t1", property_id: "p1", unit_label: "A-3-2", full_name: "Aisyah Rahman", phone: "0129876543", email: "aisyah@example.com", language: "ms", contract_start: "2026-01-01", contract_end: null, contract_day: 1, rent_amount: 1200, grace_days: 7, access_token: "a".repeat(36), link_sent_at: "2026-01-02T03:00:00Z", active: true },
        { id: "t2", property_id: "p1", unit_label: "B-5-1", full_name: "Daniel Tan", phone: "0161112233", email: "daniel@example.com", language: "en", contract_start: "2026-03-01", contract_end: null, contract_day: 25, rent_amount: 950, grace_days: 5, access_token: "b".repeat(36), link_sent_at: null, active: true },
        { id: "t3", property_id: "p2", unit_label: "No. 12", full_name: "Kumar Selvam", phone: "0175554444", email: "", language: "en", contract_start: "2025-06-01", contract_end: null, contract_day: 1, rent_amount: 1800, grace_days: 3, access_token: "c".repeat(36), link_sent_at: "2025-06-01T03:00:00Z", active: true },
      ],
      bills: [],
    };
    const bill = (tid, kind, m, amount, state, extra) => {
      const t = db.tenants.find(x => x.id === tid);
      db.bills.push({ id: uid(), tenant_id: tid, kind, period_month: m, amount, due_date: dueFor(m, t.contract_day), state, receipt_path: state === "due" ? null : "demo", submitted_at: state === "due" ? null : new Date().toISOString(), landlord_note: null, ...extra });
    };
    for (const t of db.tenants) for (const m of [prevMonth, month]) {
      if (m === prevMonth) { bill(t.id, "rent", m, t.rent_amount, "approved"); bill(t.id, "water", m, 28.4, "approved"); bill(t.id, "electricity", m, 142.1, "approved"); }
    }
    bill("t1", "rent", month, 1200, "submitted"); bill("t1", "water", month, 31.2, "submitted"); bill("t1", "electricity", month, 156.8, "approved");
    bill("t2", "rent", month, 950, "due");
    bill("t3", "rent", month, 1800, "due"); bill("t3", "electricity", month, 210, "rejected", { landlord_note: "Receipt is blurry, please upload again" });

    const view = b => {
      const t = db.tenants.find(x => x.id === b.tenant_id); const p = db.properties.find(x => x.id === t.property_id);
      return { ...b, tenant_name: t.full_name, unit_label: t.unit_label, property_id: p.id, property_name: p.name, grace_days: t.grace_days, grace_ends: addDays(b.due_date, t.grace_days), colour: colour(b, t.grace_days) };
    };
    const clone = x => JSON.parse(JSON.stringify(x));
    let authCb = () => {};
    let signedIn = false;
    return {
      demo: true,
      async session() { return signedIn ? { user: { id: "me", email: "demo@example.com" } } : null; },
      onAuth(cb) { authCb = cb; },
      async signIn() { signedIn = true; authCb(await this.session()); },
      async signUp() { signedIn = true; authCb(await this.session()); return { session: await this.session() }; },
      async signOut() { signedIn = false; authCb(null); },
      async profile() { return clone(db.profile); },
      async saveProfile(_id, patch) { Object.assign(db.profile, patch); return clone(db.profile); },
      async properties() { return clone(db.properties).sort((a, b) => a.name.localeCompare(b.name)); },
      async saveProperty(p) {
        if (p.id) { Object.assign(db.properties.find(x => x.id === p.id), p); return p; }
        const n = { ...p, id: uid() }; db.properties.push(n); return n;
      },
      async deleteProperty(id) { db.properties = db.properties.filter(p => p.id !== id); const gone = db.tenants.filter(t => t.property_id === id).map(t => t.id); db.tenants = db.tenants.filter(t => t.property_id !== id); db.bills = db.bills.filter(b => !gone.includes(b.tenant_id)); },
      async tenants() { return clone(db.tenants); },
      async saveTenant(t) {
        if (t.id) { Object.assign(db.tenants.find(x => x.id === t.id), t); return t; }
        const n = { ...t, id: uid(), access_token: uid().padEnd(36, "0").slice(0, 36), link_sent_at: null }; db.tenants.push(n);
        if (n.active) bill(n.id, "rent", month, n.rent_amount, "due");
        return n;
      },
      async deleteTenant(id) { db.tenants = db.tenants.filter(t => t.id !== id); db.bills = db.bills.filter(b => b.tenant_id !== id); },
      async bills(m) { return db.bills.filter(b => b.period_month === m).map(view); },
      async pending() { return db.bills.filter(b => b.state === "submitted").map(view); },
      async reviewBill(id, approve, note) { const b = db.bills.find(x => x.id === id); b.state = approve ? "approved" : "rejected"; b.landlord_note = note || null; },
      async receiptUrl() { return sample; },
      async resetLink(id) { const t = db.tenants.find(x => x.id === id); t.access_token = uid().padEnd(36, "0").slice(0, 36); t.link_sent_at = null; return t.access_token; },
      async markLinkSent(id) { db.tenants.find(x => x.id === id).link_sent_at = new Date().toISOString(); },
      async portal(token) {
        const t = db.tenants.find(x => x.access_token === token && x.active) || (token === "demo" ? db.tenants[0] : null);
        if (!t) throw new Error("invalid link");
        const p = db.properties.find(x => x.id === t.property_id);
        return {
          tenant: { name: t.full_name, unit: t.unit_label, language: t.language, rent_amount: t.rent_amount, contract_day: t.contract_day, grace_days: t.grace_days },
          property: { name: p.name, address: p.address }, landlord: { name: db.profile.display_name, phone: db.profile.phone },
          bills: db.bills.filter(b => b.tenant_id === t.id).sort((a, b) => b.period_month.localeCompare(a.period_month))
            .map(b => ({ id: b.id, kind: b.kind, period_month: b.period_month, amount: b.amount, due_date: b.due_date, state: b.state, has_receipt: !!b.receipt_path, landlord_note: b.landlord_note, colour: colour(b, t.grace_days) })),
        };
      },
      async submit(form) {
        const token = form.get("token"); const t = db.tenants.find(x => x.access_token === token) || (token === "demo" ? db.tenants[0] : null);
        if (!t) throw new Error("invalid_link");
        if (!(form.get("file") instanceof File) || !form.get("file").size) throw new Error("file_required");
        const kind = form.get("kind"); const m = form.get("month") + "-01";
        let b = db.bills.find(x => x.tenant_id === t.id && x.kind === kind && x.period_month === m);
        if (b && b.state === "approved") throw new Error("already_approved");
        const amount = kind === "rent" ? t.rent_amount : Number(form.get("amount"));
        if (!b) { bill(t.id, kind, m, amount, "submitted"); } else Object.assign(b, { amount, state: "submitted", receipt_path: "demo", landlord_note: null });
        return { ok: true };
      },
    };
  }

  window.RC_API = live ? liveApi() : demoApi();
})();
