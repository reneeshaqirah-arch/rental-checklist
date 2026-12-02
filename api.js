// Data layer. One set of functions, two back ends: Supabase (live) or demo (sample data in memory).
(function () {
  const cfg = window.RC_CONFIG || {};
  const live = !!cfg.SUPABASE_URL;

  function check({ data, error }) { if (error) throw error; return data; }
  // Bill file -> { media_type, data } for the bill reader. Photos are shrunk to max 1600px JPEG.
  async function billPayload(file) {
    const toB64 = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = bad; r.readAsDataURL(blob); });
    if (file.type === "application/pdf") return { media_type: "application/pdf", data: await toB64(file) };
    if (isDocx(file)) {
      // Word file: send its text; if it has hardly any text (a scanned bill pasted in), send its biggest picture
      const parts = await unzip(file, n => n === "word/document.xml" || /^word\/media\/.+\.(png|jpe?g|gif|webp)$/i.test(n));
      const text = docxText(parts["word/document.xml"]);
      if (text.replace(/\s/g, "").length >= 30) return { media_type: "text/plain", data: await toB64(new Blob([text.slice(0, 60000)])) };
      const pics = Object.keys(parts).filter(n => n.startsWith("word/media/")).sort((a, b) => parts[b].byteLength - parts[a].byteLength);
      if (!pics.length) throw new Error("unsupported_type");
      const ext = pics[0].split(".").pop().toLowerCase();
      file = new Blob([parts[pics[0]]], { type: "image/" + (ext === "jpg" ? "jpeg" : ext) });
    }
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error("unsupported_type");
    const img = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.85));
    return { media_type: "image/jpeg", data: await toB64(blob) };
  }
  window.RC_isDocx = isDocx;
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  function isDocx(file) { return file.type === DOCX || /\.docx$/i.test(file.name || ""); }
  // Minimal .zip reader (a .docx is a zip): returns {name: Uint8Array} for the entries `want` accepts
  async function unzip(blob, want) {
    const buf = new Uint8Array(await blob.arrayBuffer()); const dv = new DataView(buf.buffer);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error("unsupported_type");
    const count = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const out = {};
    for (let k = 0; k < count && dv.getUint32(p, true) === 0x02014b50; k++) {
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      if (!want(name)) continue;
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      const raw = buf.subarray(start, start + csize);
      if (method === 0) out[name] = raw;
      else if (method === 8) out[name] = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    }
    return out;
  }
  function docxText(xmlBytes) {
    if (!xmlBytes) return "";
    const xml = new TextDecoder().decode(xmlBytes)
      .replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n").replace(/<\/w:p>(\s*<\/w:tc>)/g, "$1").replace(/<\/w:tc>/g, " | ").replace(/<\/w:tr>/g, "\n").replace(/<\/w:p>/g, "\n");
    const el = document.createElement("textarea"); el.innerHTML = xml.replace(/<[^>]+>/g, "");
    return el.value.replace(/ \| *\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  const FILE_EXT = { [DOCX]: "docx", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };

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
      // Unpaid bills past their due date, any month (in grace = amber, past grace = red)
      async late() { return check(await sb.from("bill_status").select("*").in("state", ["due", "rejected"]).lt("due_date", RC.today()).order("due_date")); },
      async reviewBill(id, approve, note) { check(await sb.rpc("review_bill", { p_bill_id: id, p_approve: approve, p_note: note || null })); },
      async receiptUrl(path) { return check(await sb.storage.from("receipts").createSignedUrl(path, 600)).signedUrl; },
      // Landlord adds or updates a water/electricity bill, with an optional bill photo
      async saveBill(b, file) {
        const row = { tenant_id: b.tenant_id, kind: b.kind, period_month: b.period_month, amount: b.amount,
                      due_date: b.due_date, amount_set_by_landlord: true };
        if (file && file.size) {
          const ext = (FILE_EXT[file.type] || (file.name.split(".").pop() || "jpg")).toLowerCase();
          const path = `${b.tenant_id}/bill-${b.period_month.slice(0, 7)}-${b.kind}-${crypto.randomUUID()}.${ext}`;
          check(await sb.storage.from("receipts").upload(path, file, { contentType: isDocx(file) ? DOCX : (file.type || "image/jpeg") }));
          row.bill_path = path;
        }
        return check(await sb.from("bills").upsert(row, { onConflict: "tenant_id,kind,period_month" }).select().single());
      },
      async deleteBill(id) { check(await sb.from("bills").delete().eq("id", id)); },
      // Tenant documents (contract etc.), landlord only
      async docs(tenantId) { return check(await sb.from("tenant_documents").select("*").eq("tenant_id", tenantId).order("created_at", { ascending: false })); },
      async uploadDoc(tenantId, file) {
        const ext = (file.name.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
        const path = `${tenantId}/doc-${crypto.randomUUID()}.${ext}`;
        check(await sb.storage.from("receipts").upload(path, file, { contentType: file.type || "application/octet-stream" }));
        try { return check(await sb.from("tenant_documents").insert({ tenant_id: tenantId, name: file.name, path }).select().single()); }
        catch (e) { await sb.storage.from("receipts").remove([path]); throw e; }
      },
      async deleteDoc(doc) {
        check(await sb.from("tenant_documents").delete().eq("id", doc.id));
        await sb.storage.from("receipts").remove([doc.path]);
      },
      // Read amount / due date / month from a bill photo or PDF (read-bill function, uses Claude)
      async readBill(file, kind) {
        const payload = { ...(await billPayload(file)), kind };
        const { data: { session } } = await sb.auth.getSession();
        const res = await fetch(cfg.SUPABASE_URL + "/functions/v1/read-bill", {
          method: "POST",
          headers: { apikey: cfg.SUPABASE_KEY, Authorization: "Bearer " + (session ? session.access_token : ""), "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        let body = {}; try { body = await res.json(); } catch {}
        if (!res.ok) throw new Error(body.error || "could_not_read");
        return body;
      },
      // Tenant views the landlord's bill photo (signed link from the tenant-file function)
      async tenantBillUrl(token, billId) {
        const res = await fetch(cfg.SUPABASE_URL + "/functions/v1/tenant-file", {
          method: "POST", headers: { apikey: cfg.SUPABASE_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ token, bill_id: billId }),
        });
        let body = {}; try { body = await res.json(); } catch {}
        if (!res.ok || !body.url) throw new Error(body.error || "not_found");
        return body.url;
      },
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
      if (m === prevMonth) { bill(t.id, "rent", m, t.rent_amount, "approved"); bill(t.id, "water", m, 28.4, t.id === "t3" ? "due" : "approved"); bill(t.id, "electricity", m, 142.1, "approved"); }
    }
    bill("t1", "rent", month, 1200, "submitted"); bill("t1", "water", month, 31.2, "submitted"); bill("t1", "electricity", month, 156.8, "approved");
    bill("t2", "rent", month, 950, "due");
    bill("t2", "electricity", month, 132.6, "due", { amount_set_by_landlord: true, bill_path: "demo-bill", receipt_path: null, submitted_at: null });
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
      async late() { return db.bills.filter(b => (b.state === "due" || b.state === "rejected") && b.due_date < today).sort((a, b) => a.due_date.localeCompare(b.due_date)).map(view); },
      async reviewBill(id, approve, note) { const b = db.bills.find(x => x.id === id); b.state = approve ? "approved" : "rejected"; b.landlord_note = note || null; },
      async receiptUrl() { return sample; },
      async saveBill(b, file) {
        let x = db.bills.find(y => y.tenant_id === b.tenant_id && y.kind === b.kind && y.period_month === b.period_month);
        if (!x) { x = { id: uid(), tenant_id: b.tenant_id, kind: b.kind, period_month: b.period_month, state: "due", receipt_path: null, landlord_note: null }; db.bills.push(x); }
        Object.assign(x, { amount: b.amount, due_date: b.due_date, amount_set_by_landlord: true });
        if (file && file.size) x.bill_path = "demo-bill";
        return x;
      },
      async deleteBill(id) { db.bills = db.bills.filter(b => b.id !== id); },
      async docs(tenantId) { return (db.docs || []).filter(d => d.tenant_id === tenantId); },
      async uploadDoc(tenantId, file) { db.docs = db.docs || []; const d = { id: uid(), tenant_id: tenantId, name: file.name, path: "demo-doc", created_at: new Date().toISOString() }; db.docs.unshift(d); return d; },
      async deleteDoc(doc) { db.docs = (db.docs || []).filter(d => d.id !== doc.id); },
      async tenantBillUrl() { return sample; },
      async readBill(file) {
        await billPayload(file); await new Promise(r => setTimeout(r, 600));
        return { kind: null, amount: 87.45, due_date: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), period_month: new Date().toISOString().slice(0, 7) + "-01" };
      },
      async resetLink(id) { const t = db.tenants.find(x => x.id === id); t.access_token = uid().padEnd(36, "0").slice(0, 36); t.link_sent_at = null; return t.access_token; },
      async markLinkSent(id) { db.tenants.find(x => x.id === id).link_sent_at = new Date().toISOString(); },
      async portal(token) {
        const t = db.tenants.find(x => x.access_token === token && x.active) || (token === "demo" ? db.tenants[0] : null);
        if (!t) throw new Error("invalid link");
        const p = db.properties.find(x => x.id === t.property_id);
        return {
          tenant: { name: t.full_name, unit: t.unit_label, language: t.language, rent_amount: t.rent_amount, contract_day: t.contract_day, grace_days: t.grace_days, contract_start: t.contract_start, contract_end: t.contract_end },
          property: { name: p.name, address: p.address }, landlord: { name: db.profile.display_name, phone: db.profile.phone },
          bills: db.bills.filter(b => b.tenant_id === t.id).sort((a, b) => b.period_month.localeCompare(a.period_month))
            .map(b => ({ id: b.id, kind: b.kind, period_month: b.period_month, amount: b.amount, due_date: b.due_date, state: b.state, has_receipt: !!b.receipt_path, has_bill: !!b.bill_path, amount_set_by_landlord: !!b.amount_set_by_landlord, landlord_note: b.landlord_note, colour: colour(b, t.grace_days) })),
        };
      },
      async submit(form) {
        const token = form.get("token"); const t = db.tenants.find(x => x.access_token === token) || (token === "demo" ? db.tenants[0] : null);
        if (!t) throw new Error("invalid_link");
        if (!(form.get("file") instanceof File) || !form.get("file").size) throw new Error("file_required");
        const kind = form.get("kind"); const m = form.get("month") + "-01";
        let b = db.bills.find(x => x.tenant_id === t.id && x.kind === kind && x.period_month === m);
        if (b && b.state === "approved") throw new Error("already_approved");
        const amount = kind === "rent" ? t.rent_amount : (b && b.amount_set_by_landlord ? b.amount : Number(form.get("amount")));
        if (!b) { bill(t.id, kind, m, amount, "submitted"); } else Object.assign(b, { amount, state: "submitted", receipt_path: "demo", landlord_note: null });
        return { ok: true };
      },
    };
  }

  window.RC_API = live ? liveApi() : demoApi();
})();
