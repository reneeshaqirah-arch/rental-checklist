// English and Bahasa Malaysia text. Add a key to both languages.
const RC_TEXT = {
  en: {
    app: "Rental Checklist",
    signIn: "Sign in", signUp: "Create account", signOut: "Sign out",
    email: "Email", password: "Password", yourName: "Your name",
    haveAccount: "Already have an account? Sign in", noAccount: "New here? Create an account",
    checkEmail: "Check your email and click the link to confirm your account, then sign in.",
    tabDashboard: "This month", tabReview: "To approve", tabProperties: "Properties & tenants", tabSettings: "My details",
    month: "Month",
    sumGreen: "Paid", sumAmber: "Waiting / grace", sumRed: "Overdue",
    rent: "Rent", water: "Water", electricity: "Electricity",
    st_green: "Paid", st_amber_sub: "Waiting for approval", st_amber_due: "In grace period", st_red: "Overdue",
    st_grey: "Not due yet", st_none: "Not entered yet", st_rejected: "Rejected",
    due: "Due", graceUntil: "Grace until", amount: "Amount",
    waTenant: "WhatsApp tenant", emailTenant: "Email tenant",
    sendLink: "Send link by WhatsApp", copyLink: "Copy link", linkCopied: "Link copied",
    linkSentOn: "Link sent", newLink: "New link", newLinkConfirm: "Make a new link? The old link will stop working.",
    viewReceipt: "View receipt", approve: "Approve", reject: "Reject", rejectReason: "Reason (the tenant will see this)",
    nothingToReview: "Nothing waiting for approval.",
    noProperties: "Add your first property to get started.",
    addProperty: "Add property", propertyName: "Property name", address: "Address",
    addTenant: "Add tenant", editTenant: "Edit tenant", tenantName: "Tenant name", unit: "Unit / room",
    phone: "Phone (WhatsApp)", tenantLang: "Tenant language", contractStart: "Contract start", contractEnd: "Contract end (optional)",
    contractDay: "Rent due day (1-31)", rentAmount: "Monthly rent (RM)", graceDays: "Grace period (days)",
    active: "Active tenancy", save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", close: "Close",
    deletePropConfirm: "Delete this property and all its tenants and records?",
    deleteTenantConfirm: "Delete this tenant and all their records?",
    saved: "Saved", noTenants: "No tenants yet.",
    myPhone: "My phone (shown to tenants)", displayName: "Display name", language: "Language",
    demo: "Demo mode: sample data only, nothing is saved.",
    error: "Something went wrong. Please try again.",
    // messages
    msgHello: "Hi {name},",
    msgOutstanding: "This is a reminder about {unit}. Still open for {month}:",
    msgAllGood: "Thank you, everything for {month} is up to date.",
    msgLinkLine: "You can upload your receipts here: {link}",
    msgThanks: "Thank you.",
    copyStatus: "Copy status", statusCopied: "Status copied. Paste it into your email or WhatsApp.",
    addWaterBill: "+ Water bill", addElecBill: "+ Electricity bill",
    notifyTitle: "Bill saved. Let the tenant know?", notifyHint: "The tenant can already see the bill on their page. Send them a message so they know to pay.", later: "Later",
    msgNewBill: "Your {kind} bill for {month} is ready: {amount}, please pay by {due}.",
    msgNewBillLink: "View the bill and upload your receipt here: {link}",
    msgStatusTitle: "Payment status for {unit}, {month}", item: "Item", status: "Status",
    readingBill: "Reading the bill…", readDone: "Filled in from the bill. Please check before saving.", readNothing: "Couldn't read this bill. Please type the amount and date.",
    readNotSetUp: "Automatic bill reading isn't switched on yet. Please type the amount and date.", readOtherKind: "This looks like a {kind} bill.",
    msgLinkIntro: "Hi {name}, this is your personal link for {unit}. Use it to check your rent, water and electricity status and upload receipts:",
    msgSubject: "Rental reminder: {unit}",
    dropHere: "Drag a file here, or tap to choose", dropDesk: "Drag a file here, or click to choose", takePhoto: "📷 Take photo", fileChosen: "Selected: {name}", dropOnlyOne: "Please add one file at a time.", wordFile: "This bill is a Word file. Tap \"Open file\" to see it.",
    lateTitle: "Late payments", lateHint: "Unpaid bills past their due date, from any month. Tap a button to remind the tenant.",
    noLate: "No late payments right now.", daysLate: "{n} days late", dayLate: "1 day late", lateTotal: "Total late",
    remindWa: "WhatsApp reminder", remindEmail: "Email reminder",
    msgLateIntro: "This is a friendly reminder that these payments for {unit} are past their due date:",
    msgLatePay: "Please make payment and upload the receipt through your link as soon as possible:",
    msgLateSubject: "Payment reminder: {unit}",
    viewBill: "View bill", addBill: "Add bill", editBill: "Edit bill", billPhoto: "Bill photo, PDF or Word file (we'll read the amount for you)",
    billPhotoKeep: "leave empty to keep the current one", dueDate: "Pay by", billType: "Bill",
    billHint: "The tenant will see this bill and the amount on their page.",
    deleteBillConfirm: "Delete this bill?", openFile: "Open file",
    documents: "Documents", docsHint: "Tenancy contract, IC copy and other files. Only you can see these.",
    uploadDoc: "Upload a document (photo or PDF, max 5 MB)", noDocs: "No documents yet.", open: "Open",
    deleteDocConfirm: "Delete this document?",
    tToPay: "To pay", tAllPaid: "All paid. Thank you!", tProof: "Receipt or bank transfer slip",
    tWaiting: "Your landlord is checking your receipt.",
    tAddOwnBill: "Got a water or electricity bill your landlord hasn't added?",
    tAddOwnHint: "Enter the amount and upload your receipt here.",
    // tenant page
    tWelcome: "Hello, {name}", tIntro: "Your payments for {unit}.",
    tUploadRent: "Upload rent receipt", tEnterBill: "Enter bill and upload receipt",
    tBillAmount: "Amount on the bill (RM)", tReceipt: "Receipt photo", tBillMonth: "Bill month",
    tSubmit: "Submit", tSubmitted: "Sent. Your landlord will review it.",
    tHistory: "Payment history", tHistorySummary: "Since {start}: rent approved for {paid} of {total} months.", tInvalid: "This link is not valid. Please ask your landlord for a new one.",
    tContact: "WhatsApp landlord", tReplace: "Upload again",
    e_already_approved: "This bill is already approved.", e_file_too_large: "The photo is too large (max 5 MB).",
    e_bad_file_type: "Please upload a photo (JPG, PNG, HEIC) or PDF.", e_bad_amount: "Please enter a valid amount.",
    e_invalid_link: "This link is not valid.", e_file_required: "Please choose a receipt photo.",
  },
  ms: {
    app: "Senarai Semak Sewa",
    signIn: "Log masuk", signUp: "Daftar akaun", signOut: "Log keluar",
    email: "E-mel", password: "Kata laluan", yourName: "Nama anda",
    haveAccount: "Sudah ada akaun? Log masuk", noAccount: "Baru di sini? Daftar akaun",
    checkEmail: "Semak e-mel anda dan klik pautan untuk mengesahkan akaun, kemudian log masuk.",
    tabDashboard: "Bulan ini", tabReview: "Untuk diluluskan", tabProperties: "Hartanah & penyewa", tabSettings: "Maklumat saya",
    month: "Bulan",
    sumGreen: "Dibayar", sumAmber: "Menunggu / tangguh", sumRed: "Tertunggak",
    rent: "Sewa", water: "Air", electricity: "Elektrik",
    st_green: "Dibayar", st_amber_sub: "Menunggu kelulusan", st_amber_due: "Dalam tempoh tangguh", st_red: "Tertunggak",
    st_grey: "Belum perlu dibayar", st_none: "Belum dimasukkan", st_rejected: "Ditolak",
    due: "Tarikh akhir", graceUntil: "Tangguh hingga", amount: "Jumlah",
    waTenant: "WhatsApp penyewa", emailTenant: "E-mel penyewa",
    sendLink: "Hantar pautan melalui WhatsApp", copyLink: "Salin pautan", linkCopied: "Pautan disalin",
    linkSentOn: "Pautan dihantar", newLink: "Pautan baharu", newLinkConfirm: "Buat pautan baharu? Pautan lama tidak akan berfungsi lagi.",
    viewReceipt: "Lihat resit", approve: "Luluskan", reject: "Tolak", rejectReason: "Sebab (penyewa akan nampak)",
    nothingToReview: "Tiada apa-apa menunggu kelulusan.",
    noProperties: "Tambah hartanah pertama anda untuk bermula.",
    addProperty: "Tambah hartanah", propertyName: "Nama hartanah", address: "Alamat",
    addTenant: "Tambah penyewa", editTenant: "Kemas kini penyewa", tenantName: "Nama penyewa", unit: "Unit / bilik",
    phone: "Telefon (WhatsApp)", tenantLang: "Bahasa penyewa", contractStart: "Mula kontrak", contractEnd: "Tamat kontrak (pilihan)",
    contractDay: "Hari sewa perlu dibayar (1-31)", rentAmount: "Sewa bulanan (RM)", graceDays: "Tempoh tangguh (hari)",
    active: "Penyewaan aktif", save: "Simpan", cancel: "Batal", delete: "Padam", edit: "Ubah", close: "Tutup",
    deletePropConfirm: "Padam hartanah ini bersama semua penyewa dan rekodnya?",
    deleteTenantConfirm: "Padam penyewa ini bersama semua rekodnya?",
    saved: "Disimpan", noTenants: "Belum ada penyewa.",
    myPhone: "Telefon saya (ditunjukkan kepada penyewa)", displayName: "Nama paparan", language: "Bahasa",
    demo: "Mod demo: data contoh sahaja, tiada yang disimpan.",
    error: "Ada masalah. Sila cuba lagi.",
    msgHello: "Salam {name},",
    msgOutstanding: "Ini peringatan untuk {unit}. Masih belum selesai bagi {month}:",
    msgAllGood: "Terima kasih, semua bayaran bagi {month} sudah lengkap.",
    msgLinkLine: "Anda boleh muat naik resit di sini: {link}",
    msgThanks: "Terima kasih.",
    copyStatus: "Salin status", statusCopied: "Status disalin. Tampal ke e-mel atau WhatsApp anda.",
    addWaterBill: "+ Bil air", addElecBill: "+ Bil elektrik",
    notifyTitle: "Bil disimpan. Maklumkan penyewa?", notifyHint: "Penyewa sudah boleh lihat bil di halaman mereka. Hantar mesej supaya mereka tahu untuk membayar.", later: "Nanti",
    msgNewBill: "Bil {kind} anda bagi {month} sudah ada: {amount}, sila bayar sebelum {due}.",
    msgNewBillLink: "Lihat bil dan muat naik resit di sini: {link}",
    msgStatusTitle: "Status bayaran untuk {unit}, {month}", item: "Perkara", status: "Status",
    readingBill: "Sedang membaca bil…", readDone: "Diisi daripada bil. Sila semak sebelum simpan.", readNothing: "Bil ini tidak dapat dibaca. Sila taip jumlah dan tarikh.",
    readNotSetUp: "Bacaan bil automatik belum diaktifkan. Sila taip jumlah dan tarikh.", readOtherKind: "Ini nampak seperti bil {kind}.",
    msgLinkIntro: "Salam {name}, ini pautan peribadi anda untuk {unit}. Gunakannya untuk menyemak status sewa, air dan elektrik serta muat naik resit:",
    msgSubject: "Peringatan sewa: {unit}",
    dropHere: "Seret fail ke sini, atau tekan untuk pilih", dropDesk: "Seret fail ke sini, atau klik untuk pilih", takePhoto: "📷 Ambil gambar", fileChosen: "Dipilih: {name}", dropOnlyOne: "Sila tambah satu fail pada satu masa.", wordFile: "Bil ini fail Word. Tekan \"Buka fail\" untuk melihatnya.",
    lateTitle: "Bayaran lewat", lateHint: "Bil belum dibayar yang melepasi tarikh akhir, dari mana-mana bulan. Tekan butang untuk mengingatkan penyewa.",
    noLate: "Tiada bayaran lewat buat masa ini.", daysLate: "Lewat {n} hari", dayLate: "Lewat 1 hari", lateTotal: "Jumlah lewat",
    remindWa: "Peringatan WhatsApp", remindEmail: "Peringatan e-mel",
    msgLateIntro: "Ini peringatan mesra bahawa bayaran berikut untuk {unit} telah melepasi tarikh akhir:",
    msgLatePay: "Sila buat bayaran dan muat naik resit melalui pautan anda secepat mungkin:",
    msgLateSubject: "Peringatan bayaran: {unit}",
    viewBill: "Lihat bil", addBill: "Tambah bil", editBill: "Ubah bil", billPhoto: "Gambar, PDF atau fail Word bil (jumlah akan dibaca untuk anda)",
    billPhotoKeep: "biarkan kosong untuk kekalkan yang sedia ada", dueDate: "Bayar sebelum", billType: "Bil",
    billHint: "Penyewa akan nampak bil dan jumlah ini di halaman mereka.",
    deleteBillConfirm: "Padam bil ini?", openFile: "Buka fail",
    documents: "Dokumen", docsHint: "Perjanjian sewa, salinan IC dan fail lain. Hanya anda boleh melihatnya.",
    uploadDoc: "Muat naik dokumen (gambar atau PDF, maksimum 5 MB)", noDocs: "Belum ada dokumen.", open: "Buka",
    deleteDocConfirm: "Padam dokumen ini?",
    tToPay: "Perlu dibayar", tAllPaid: "Semua sudah dibayar. Terima kasih!", tProof: "Resit atau slip pindahan bank",
    tWaiting: "Tuan rumah sedang menyemak resit anda.",
    tAddOwnBill: "Ada bil air atau elektrik yang belum ditambah oleh tuan rumah?",
    tAddOwnHint: "Masukkan jumlah dan muat naik resit anda di sini.",
    tWelcome: "Salam, {name}", tIntro: "Bayaran anda untuk {unit}.",
    tUploadRent: "Muat naik resit sewa", tEnterBill: "Masukkan bil dan muat naik resit",
    tBillAmount: "Jumlah pada bil (RM)", tReceipt: "Gambar resit", tBillMonth: "Bulan bil",
    tSubmit: "Hantar", tSubmitted: "Dihantar. Tuan rumah akan menyemaknya.",
    tHistory: "Sejarah bayaran", tHistorySummary: "Sejak {start}: sewa diluluskan bagi {paid} daripada {total} bulan.", tInvalid: "Pautan ini tidak sah. Sila minta pautan baharu daripada tuan rumah.",
    tContact: "WhatsApp tuan rumah", tReplace: "Muat naik semula",
    e_already_approved: "Bil ini sudah diluluskan.", e_file_too_large: "Gambar terlalu besar (maksimum 5 MB).",
    e_bad_file_type: "Sila muat naik gambar (JPG, PNG, HEIC) atau PDF.", e_bad_amount: "Sila masukkan jumlah yang sah.",
    e_invalid_link: "Pautan ini tidak sah.", e_file_required: "Sila pilih gambar resit.",
  },
};

const RC = {
  lang: (() => { try { return localStorage.getItem("rc_lang") || ""; } catch { return ""; } })() || "en",
  setLang(l) { this.lang = l === "ms" ? "ms" : "en"; try { localStorage.setItem("rc_lang", this.lang); } catch {} document.documentElement.lang = this.lang; },
  t(key, vars) {
    let s = (RC_TEXT[this.lang] && RC_TEXT[this.lang][key]) ?? RC_TEXT.en[key] ?? key;
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k] ?? "");
    return s;
  },
  rm(n) {
    if (n === null || n === undefined || n === "") return "-";
    return "RM " + Number(n).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  monthName(ym) { // "2026-12-01" or "2026-12"
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(this.lang === "ms" ? "ms-MY" : "en-MY", { month: "long", year: "numeric" });
  },
  date(d) {
    if (!d) return "-";
    const [y, m, day] = d.slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString(this.lang === "ms" ? "ms-MY" : "en-MY", { day: "numeric", month: "short", year: "numeric" });
  },
  // Malaysia "today" as YYYY-MM-DD
  today() { return new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); },
  esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
  // Malaysian phone to wa.me format: 012-345 6789 -> 60123456789
  waPhone(p) {
    let d = String(p || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.startsWith("0")) d = "6" + d;
    else if (d.startsWith("1")) d = "60" + d;
    return d;
  },
  statusLabel(b) { // b: {colour, state} or null
    if (!b) return this.t("st_none");
    if (b.colour === "green") return this.t("st_green");
    if (b.colour === "amber") return b.state === "submitted" ? this.t("st_amber_sub") : this.t("st_amber_due");
    if (b.colour === "red") return b.state === "rejected" ? this.t("st_rejected") + " · " + this.t("st_red") : this.t("st_red");
    return b.state === "rejected" ? this.t("st_rejected") : this.t("st_grey");
  },
  toast(msg) {
    const el = document.createElement("div");
    el.className = "toast"; el.textContent = msg; document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  },
};
RC.setLang(RC.lang);

// Every file field becomes a drop zone (drag a file onto it, or tap/click to choose),
// plus a "Take photo" button on phones. The original <input type=file> stays the source of truth.
(function () {
  const touch = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  function setFile(inp, file) {
    if (!file) return;
    const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files;
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function refresh(zone) {
    const inp = zone.querySelector("input.dz-input"); const txt = zone.querySelector(".dz-text");
    const f = inp.files && inp.files[0];
    const want = f ? RC.t("fileChosen", { name: f.name }) : RC.t(touch ? "dropHere" : "dropDesk");
    if (txt.textContent !== want) txt.textContent = want;
    zone.classList.toggle("has-file", !!f);
    zone.classList.toggle("disabled", inp.disabled);
  }
  function enhance(inp) {
    if (inp.dataset.dz || inp.dataset.nodz !== undefined) return;
    inp.dataset.dz = "1";
    const wrap = document.createElement("div"); wrap.className = "dz-wrap";
    const zone = document.createElement("div"); zone.className = "dz";
    zone.innerHTML = '<span class="dz-icon">⬆</span><span class="dz-text"></span>';
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(zone); zone.appendChild(inp);
    inp.classList.add("dz-input");
    zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("over"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    zone.addEventListener("drop", e => {
      e.preventDefault(); zone.classList.remove("over");
      if (inp.disabled) return;
      const files = e.dataTransfer && e.dataTransfer.files;
      if (!files || !files.length) return;
      if (files.length > 1) RC.toast(RC.t("dropOnlyOne"));
      setFile(inp, files[0]);
    });
    inp.addEventListener("change", () => setTimeout(() => refresh(zone), 0));
    if (touch && /image/.test(inp.accept || "image")) {
      const cam = document.createElement("input");
      cam.type = "file"; cam.accept = "image/*"; cam.setAttribute("capture", "environment"); cam.hidden = true; cam.dataset.nodz = "";
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "dz-cam"; btn.textContent = RC.t("takePhoto");
      btn.onclick = () => { if (!inp.disabled) cam.click(); };
      cam.onchange = () => { setFile(inp, cam.files[0]); cam.value = ""; };
      wrap.appendChild(btn); wrap.appendChild(cam);
    }
    refresh(zone);
  }
  function scan(root) { (root.querySelectorAll ? root : document).querySelectorAll('input[type=file]').forEach(enhance); }
  function start() {
    scan(document);
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('input[type=file]')) enhance(n); else scan(n); } })
      .observe(document.body, { childList: true, subtree: true });
    // keep labels right when code clears a field (e.g. after an upload)
    setInterval(() => document.querySelectorAll(".dz").forEach(refresh), 700);
    // stop the browser opening a file dropped next to (not on) a drop zone
    window.addEventListener("dragover", e => e.preventDefault());
    window.addEventListener("drop", e => { if (!e.target.closest || !e.target.closest(".dz")) e.preventDefault(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
