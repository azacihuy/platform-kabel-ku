/* =========================================================================
   KABEL-KU — Logika SPA (Vanilla JavaScript)
   - Routing berbasis hash (#beranda, #komponen, ...)
   - Data siswa disimpan sebagai array objek di localStorage
   - Kuis mengunci seluruh menu sampai jawaban dikumpulkan
   ========================================================================= */
(() => {
  'use strict';

  const { COMPONENTS, RCOLORS, QUIZ, SCHEMATICS } = window.KABELKU_DATA;

  /* ---------- Konfigurasi ---------- */
  const KEYS = {
    students: 'kabelku.students',
    current: 'kabelku.currentStudentId',
    teacher: 'kabelku.teacherSession',
  };
  const TEACHER_ACCOUNT = { username: 'guru_mapel', password: '12345678' };
  const NAV = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'komponen', label: 'Komponen' },
    { id: 'rangkaian', label: 'Rangkaian Listrik' },
    { id: 'pengukuran', label: 'Pengukuran' },
    { id: 'k3', label: 'K3' },
    { id: 'kuis', label: 'Kuis' },
    { id: 'lkpd', label: 'LKPD' },
    { id: 'guru', label: 'Akses Guru' },
  ];
  const OPEN_PAGES = new Set(['beranda', 'guru']);
  const TYPE_IDS = COMPONENTS.flatMap((c) => c.types.map((t) => t.id));
  const RC = Object.fromEntries(RCOLORS.map((c) => [c.key, c]));
  const LETTERS = ['A', 'B', 'C', 'D'];

  const state = {
    page: null,
    quizActive: false,
    activeComp: COMPONENTS[0].key,
    calcMode: 4,
    calc: {
      4: { d1: 'coklat', d2: 'hitam', mult: 'merah', tol: 'emas' },
      5: { d1: 'coklat', d2: 'hitam', d3: 'hitam', mult: 'coklat', tol: 'coklat' },
    },
    ohmTarget: 'V',
    mmPart: null,
    ohmValues: { V: '', I: '', R: '' },
    guruQuery: '',
    guruKelas: '',
  };

  /* ---------- Utilitas ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const uid = () => `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  const cleanText = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');
  const nowISO = () => new Date().toISOString();
  const fmtNum = (n, digits = 6) => Number(Number(n).toPrecision(digits)).toLocaleString('id-ID', { maximumFractionDigits: 6 });
  const texNum = (s) => String(s).replace(/,/g, '{,}'); // koma desimal aman di mode matematika LaTeX
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-');
  const initials = (name) => cleanText(name).split(' ').slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('');

  const ic = (d, cls = 'w-4 h-4') =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    check: (c) => ic('<path d="M20 6 9 17l-5-5"/>', c),
    lock: (c) => ic('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', c),
    arrow: (c) => ic('<path d="M5 12h14M13 6l6 6-6 6"/>', c),
    arrowL: (c) => ic('<path d="M19 12H5M11 18l-6-6 6-6"/>', c),
    rotate: (c) => ic('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>', c),
    user: (c) => ic('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', c),
    logout: (c) => ic('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>', c),
    download: (c) => ic('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>', c),
    trash: (c) => ic('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/>', c),
    reset: (c) => ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', c),
    x: (c) => ic('<path d="M18 6 6 18M6 6l12 12"/>', c),
    search: (c) => ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', c),
    alert: (c) => ic('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>', c),
    cpu: (c) => ic('<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>', c),
    zap: (c) => ic('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', c),
    gauge: (c) => ic('<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>', c),
    shield: (c) => ic('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', c),
    clipboard: (c) => ic('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>', c),
    users: (c) => ic('<circle cx="9" cy="7" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 3.1a4 4 0 0 1 0 7.8M22 21a7 7 0 0 0-5-6.7"/>', c),
  };

  /* ---------- Penyimpanan (localStorage) ---------- */
  const Store = {
    list() {
      try {
        const raw = JSON.parse(localStorage.getItem(KEYS.students) || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch {
        return [];
      }
    },
    save(list) {
      try {
        localStorage.setItem(KEYS.students, JSON.stringify(list));
        return true;
      } catch {
        toast('Data tidak dapat disimpan. Pastikan browser mengizinkan penyimpanan lokal.', 'error');
        return false;
      }
    },
    current() {
      const id = localStorage.getItem(KEYS.current);
      if (!id) return null;
      const student = this.list().find((s) => s.id === id) || null;
      if (!student) localStorage.removeItem(KEYS.current);
      return student;
    },
    setCurrent(id) {
      if (id) localStorage.setItem(KEYS.current, id);
      else localStorage.removeItem(KEYS.current);
    },
    update(id, mutate) {
      const list = this.list();
      const student = list.find((s) => s.id === id);
      if (!student) return null;
      mutate(student);
      student.updatedAt = nowISO();
      this.save(list);
      return student;
    },
    remove(id) {
      this.save(this.list().filter((s) => s.id !== id));
      if (localStorage.getItem(KEYS.current) === id) this.setCurrent(null);
    },
    signIn({ nama, kelas, absen }) {
      const list = this.list();
      const key = `${norm(nama)}|${norm(kelas)}|${absen}`;
      let student = list.find((s) => `${norm(s.nama)}|${norm(s.kelas)}|${s.absen}` === key);
      const isNew = !student;
      if (isNew) {
        const ts = nowISO();
        student = { id: uid(), nama, kelas, absen, understood: [], quiz: null, quizSession: null, createdAt: ts, updatedAt: ts };
        list.push(student);
        if (!this.save(list)) return null;
      }
      this.setCurrent(student.id);
      return { student, isNew };
    },
  };

  // Kuis baru terbuka setelah seluruh kartu materi ditandai paham
  const quizUnlocked = (student) => Boolean(student && (student.quiz || student.quizSession || progressOf(student) >= 100));
  const progressOf = (student) => {
    if (!student) return 0;
    const done = (student.understood || []).filter((id) => TYPE_IDS.includes(id)).length;
    return Math.round((done / TYPE_IDS.length) * 100);
  };
  const doneCount = (student) => (student?.understood || []).filter((id) => TYPE_IDS.includes(id)).length;

  /* ---------- Toast & Modal ---------- */
  function toast(message, tone = 'info') {
    const tones = {
      info: 'bg-slate-900 text-white',
      success: 'bg-emerald-600 text-white',
      error: 'bg-rose-600 text-white',
      warn: 'bg-amber-500 text-slate-900',
    };
    const el = document.createElement('div');
    el.className = `toast rounded-xl px-4 py-3 text-sm font-medium shadow-lg max-w-sm ${tones[tone] || tones.info}`;
    el.textContent = message;
    $('#toasts').appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity .3s';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function confirmDialog({ title, message, confirmText = 'Ya, Lanjutkan', cancelText = 'Batal', danger = false }) {
    return new Promise((resolve) => {
      const modal = $('#modal');
      const btnOk = $('#modalConfirm');
      const btnCancel = $('#modalCancel');
      $('#modalTitle').textContent = title;
      $('#modalBody').innerHTML = message;
      btnOk.textContent = confirmText;
      btnCancel.textContent = cancelText;
      btnOk.className = `rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-600 hover:bg-brand-700'}`;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      btnOk.focus();

      const close = (result) => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        btnOk.removeEventListener('click', onOk);
        btnCancel.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        resolve(result);
      };
      const onOk = () => close(true);
      const onCancel = () => close(false);
      const onBackdrop = (e) => { if (e.target.hasAttribute('data-modal-dismiss')) close(false); };
      const onKey = (e) => { if (e.key === 'Escape') close(false); };
      btnOk.addEventListener('click', onOk);
      btnCancel.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);
    });
  }

  /* ---------- Navigasi & header ---------- */
  function renderNav() {
    const student = Store.current();
    const lockMark = (item) => (!student && !OPEN_PAGES.has(item.id) ? `<span class="text-slate-400">${ICON.lock('w-3.5 h-3.5')}</span>` : '');
    $('#mainNav').innerHTML = NAV.map((item) =>
      `<a href="#${item.id}" data-nav="${item.id}" class="nav-link relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-brand-700 hover:bg-brand-50 transition">${item.label}${lockMark(item)}</a>`
    ).join('');
    $('#mobileNavList').innerHTML = NAV.map((item) =>
      `<a href="#${item.id}" data-nav="${item.id}" class="mobile-link flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">${item.label}${lockMark(item)}</a>`
    ).join('');
    setActiveNav();
    renderStudentChip();
  }

  function setActiveNav() {
    $$('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === state.page));
  }

  function renderStudentChip() {
    const student = Store.current();
    const chip = $('#studentChip');
    if (!student) {
      chip.innerHTML = `<a href="#beranda" class="hidden sm:inline-flex items-center gap-2 rounded-lg bg-brand-600 text-white px-3.5 py-2 text-sm font-semibold hover:bg-brand-700">${ICON.user('w-4 h-4')} Isi Identitas</a>`;
      return;
    }
    const pct = progressOf(student);
    chip.innerHTML = `
      <a href="#beranda" class="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white pl-1.5 pr-3 py-1.5 hover:border-brand-300" title="Progres belajar ${pct}%">
        <span class="grid place-items-center w-8 h-8 rounded-lg bg-brand-50 text-brand-700 text-xs font-bold">${esc(initials(student.nama))}</span>
        <span class="hidden sm:block leading-tight">
          <span class="block text-xs font-semibold text-slate-800 max-w-[130px] truncate">${esc(student.nama)}</span>
          <span class="flex items-center gap-1.5 mt-1">
            <span class="block w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full bg-brand-600 rounded-full transition-all duration-500" data-progress-bar style="width:${pct}%"></span></span>
            <span class="text-[10px] font-bold text-brand-700" data-progress-text>${pct}%</span>
          </span>
        </span>
      </a>`;
  }

  function updateProgressUI() {
    const student = Store.current();
    const pct = progressOf(student);
    $$('[data-progress-bar]').forEach((el) => { el.style.width = `${pct}%`; });
    $$('[data-progress-text]').forEach((el) => { el.textContent = `${pct}%`; });
    $$('[data-progress-count]').forEach((el) => {
      el.textContent = `${doneCount(student)} dari ${TYPE_IDS.length} kartu jenis komponen sudah dipahami`;
    });
  }

  function toggleMobileNav(force) {
    const panel = $('#mobileNav');
    const open = force ?? panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !open);
    $('#menuBtn').setAttribute('aria-expanded', String(open));
  }

  /* ---------- Router ---------- */
  function route() {
    let page = location.hash.replace('#', '') || 'beranda';
    if (!NAV.some((n) => n.id === page)) page = 'beranda';

    if (state.quizActive && page !== 'kuis') {
      history.replaceState(null, '', '#kuis');
      page = 'kuis';
      toast('Kuis sedang berlangsung. Selesaikan dan kumpulkan jawaban terlebih dahulu.', 'warn');
    } else if (!OPEN_PAGES.has(page) && !Store.current()) {
      history.replaceState(null, '', '#beranda');
      page = 'beranda';
      toast('Isi identitas terlebih dahulu untuk membuka materi.', 'warn');
      setTimeout(() => $('#fNama')?.focus(), 50);
    }

    const changed = state.page !== page;
    state.page = page;
    $$('[data-page]').forEach((sec) => sec.classList.toggle('hidden', sec.dataset.page !== page));
    setActiveNav();
    toggleMobileNav(false);

    const renderers = { beranda: renderHome, komponen: renderKomponen, kuis: renderQuiz, guru: renderGuru };
    renderers[page]?.();
    updateProgressUI();
    if (changed) window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = `${NAV.find((n) => n.id === page).label} — KABEL-KU`;
  }

  /* =====================================================================
     BERANDA & IDENTITAS
     ===================================================================== */
  const MODULES = [
    { id: 'komponen', no: '01', title: 'Komponen Elektronika', desc: 'Resistor, kapasitor, dioda, transistor, dan induktor dengan kartu interaktif.', icon: ICON.cpu },
    { id: 'rangkaian', no: '02', title: 'Rangkaian Listrik', desc: 'Hukum Ohm, kalkulator, serta rangkaian seri, paralel, dan gabungan.', icon: ICON.zap },
    { id: 'pengukuran', no: '03', title: 'Pengukuran', desc: 'Bagian-bagian multimeter, video tutorial, dan cara membaca skala.', icon: ICON.gauge },
    { id: 'k3', no: '04', title: 'K3 Bengkel', desc: 'SOP, APD, aturan keselamatan, dan pengecekan alat bengkel.', icon: ICON.shield },
    { id: 'kuis', no: '05', title: 'Kuis Evaluasi', desc: '10 soal HOTS, terbuka setelah progres materi 100%, hanya satu kali.', icon: ICON.clipboard },
    { id: 'lkpd', no: '06', title: 'LKPD Kelompok', desc: 'Lembar kerja praktik berkelompok 4–5 orang.', icon: ICON.users },
  ];

  function renderHome() {
    const student = Store.current();
    $('#statCards').textContent = TYPE_IDS.length;
    $('#identityPanel').innerHTML = student ? welcomePanel(student) : identityForm();
    $('#moduleHint').textContent = student ? 'Pilih materi untuk mulai belajar.' : 'Materi terbuka setelah identitas diisi.';
    $('#moduleGrid').innerHTML = MODULES.map((m) => {
      const locked = !student || (m.id === 'kuis' && !quizUnlocked(student));
      return `
        <a href="#${m.id}" class="group rounded-2xl bg-white border border-slate-200 p-5 flex gap-4 transition hover:border-brand-300 hover:shadow-[0_10px_30px_-15px_rgba(26,95,245,.45)] ${locked ? 'opacity-70' : ''}">
          <span class="shrink-0 grid place-items-center w-11 h-11 rounded-xl ${locked ? 'bg-slate-100 text-slate-400' : 'bg-brand-50 text-brand-600'}">${m.icon('w-5 h-5')}</span>
          <span class="flex-1 min-w-0">
            <span class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-slate-400">${m.no}</span>
              ${locked ? `<span class="text-slate-400">${ICON.lock('w-4 h-4')}</span>` : `<span class="text-slate-300 group-hover:text-brand-600 transition">${ICON.arrow('w-4 h-4')}</span>`}
            </span>
            <span class="block mt-0.5 font-bold text-slate-900">${m.title}</span>
            <span class="block mt-1 text-sm text-slate-500">${m.desc}</span>
          </span>
        </a>`;
    }).join('');
  }

  function identityForm() {
    return `
      <form id="identityForm" class="rounded-2xl bg-white border border-slate-200 shadow-[0_20px_50px_-25px_rgba(15,23,42,.35)] p-6 sm:p-8" novalidate>
        <div class="flex items-center gap-3">
          <span class="grid place-items-center w-10 h-10 rounded-xl bg-brand-50 text-brand-600">${ICON.user('w-5 h-5')}</span>
          <div>
            <h2 class="font-bold text-slate-900 text-lg">Identitas Siswa</h2>
            <p class="text-sm text-slate-500">Wajib diisi sebelum membuka materi.</p>
          </div>
        </div>
        <div class="mt-6 space-y-4">
          <div>
            <label for="fNama" class="block text-sm font-semibold text-slate-700">Nama Lengkap</label>
            <input id="fNama" name="nama" type="text" autocomplete="name" maxlength="60" placeholder="Contoh: Andi Pratama" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 outline-none" />
            <p class="mt-1 text-xs text-rose-600 hidden" data-error="nama"></p>
          </div>
          <div class="grid grid-cols-[1fr_120px] gap-3">
            <div>
              <label for="fKelas" class="block text-sm font-semibold text-slate-700">Kelas</label>
              <input id="fKelas" name="kelas" type="text" list="kelasList" maxlength="20" placeholder="Contoh: X TE 1" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 outline-none" />
              <datalist id="kelasList"><option value="X TE 1"></option><option value="X TE 2"></option><option value="X TE 3"></option><option value="X TE 4"></option></datalist>
              <p class="mt-1 text-xs text-rose-600 hidden" data-error="kelas"></p>
            </div>
            <div>
              <label for="fAbsen" class="block text-sm font-semibold text-slate-700">No. Absen</label>
              <input id="fAbsen" name="absen" type="number" inputmode="numeric" min="1" max="60" placeholder="1–60" class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 outline-none" />
              <p class="mt-1 text-xs text-rose-600 hidden" data-error="absen"></p>
            </div>
          </div>
        </div>
        <button type="submit" class="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 text-white font-semibold px-4 py-3 hover:bg-brand-700 focus:ring-4 focus:ring-brand-200 outline-none transition">
          Mulai Belajar ${ICON.arrow('w-4 h-4')}
        </button>
        <p class="mt-3 text-xs text-slate-500">Data tersimpan di perangkat ini untuk mencatat progres belajar dan nilai kuismu. Jika sebelumnya sudah terdaftar, isi data yang sama untuk melanjutkan.</p>
      </form>`;
  }

  function welcomePanel(student) {
    const pct = progressOf(student);
    const quizStatus = student.quiz
      ? `<span class="font-bold text-slate-900">${student.quiz.score}</span><span class="text-slate-500"> / 100</span>`
      : '<span class="font-semibold text-slate-500">Belum dikerjakan</span>';
    return `
      <div class="rounded-2xl bg-white border border-slate-200 shadow-[0_20px_50px_-25px_rgba(15,23,42,.35)] p-6 sm:p-8">
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <span class="grid place-items-center w-12 h-12 rounded-xl bg-brand-600 text-white font-bold">${esc(initials(student.nama))}</span>
            <div class="min-w-0">
              <p class="text-sm text-slate-500">Selamat belajar,</p>
              <h2 class="font-bold text-slate-900 text-lg truncate">${esc(student.nama)}</h2>
            </div>
          </div>
          <button type="button" data-action="switch-student" class="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">${ICON.logout('w-3.5 h-3.5')} Ganti Siswa</button>
        </div>
        <dl class="mt-6 grid grid-cols-2 gap-3 text-sm">
          <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><dt class="text-xs text-slate-500">Kelas</dt><dd class="font-semibold text-slate-900">${esc(student.kelas)}</dd></div>
          <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><dt class="text-xs text-slate-500">No. Absen</dt><dd class="font-semibold text-slate-900">${esc(student.absen)}</dd></div>
        </dl>
        <div class="mt-5">
          <div class="flex justify-between text-sm"><span class="font-semibold text-slate-800">Progres membaca materi</span><span class="font-bold text-brand-700">${pct}%</span></div>
          <div class="mt-2 h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-brand-600 rounded-full" style="width:${pct}%"></div></div>
          <p class="mt-2 text-xs text-slate-500">${doneCount(student)} dari ${TYPE_IDS.length} kartu jenis komponen ditandai paham</p>
        </div>
        <div class="mt-5 flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm">
          <span class="text-slate-600">Nilai kuis evaluasi</span><span>${quizStatus}</span>
        </div>
        <a href="#komponen" class="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 text-white font-semibold px-4 py-3 hover:bg-brand-700 transition">${pct > 0 ? 'Lanjutkan Belajar' : 'Mulai dari Komponen'} ${ICON.arrow('w-4 h-4')}</a>
      </div>`;
  }

  function handleIdentitySubmit(form) {
    const nama = cleanText(form.nama.value);
    const kelas = cleanText(form.kelas.value).toUpperCase();
    const absenRaw = String(form.absen.value).trim();
    const absen = Number(absenRaw);
    const errors = {};
    if (nama.length < 3) errors.nama = 'Nama lengkap minimal 3 karakter.';
    else if (!/^[\p{L} .'-]+$/u.test(nama)) errors.nama = 'Nama hanya boleh berisi huruf, spasi, titik, atau tanda petik.';
    if (!kelas) errors.kelas = 'Kelas wajib diisi.';
    if (!absenRaw || !Number.isInteger(absen) || absen < 1 || absen > 60) errors.absen = 'Isi angka 1–60.';

    $$('[data-error]', form).forEach((el) => {
      const msg = errors[el.dataset.error];
      el.textContent = msg || '';
      el.classList.toggle('hidden', !msg);
      const input = form[el.dataset.error];
      input.classList.toggle('border-rose-400', Boolean(msg));
    });
    if (Object.keys(errors).length) {
      form[Object.keys(errors)[0]].focus();
      return;
    }

    const result = Store.signIn({ nama, kelas, absen });
    if (!result) return;
    toast(result.isNew ? `Selamat datang, ${nama}! Materi sudah terbuka.` : `Data ditemukan. Melanjutkan progres ${nama}.`, 'success');
    renderNav();
    renderHome();
    updateProgressUI();
  }

  async function switchStudent() {
    const ok = await confirmDialog({
      title: 'Ganti siswa?',
      message: 'Progres dan nilaimu tetap tersimpan. Kamu dapat melanjutkannya dengan mengisi identitas yang sama.',
      confirmText: 'Ganti Siswa',
    });
    if (!ok) return;
    Store.setCurrent(null);
    renderNav();
    renderHome();
    setTimeout(() => $('#fNama')?.focus(), 50);
  }

  /* =====================================================================
     KOMPONEN
     ===================================================================== */
  function renderKomponen() {
    renderKomponenTabs();
    renderKomponenPanel();
  }

  function renderKomponenTabs() {
    const student = Store.current();
    const done = new Set(student?.understood || []);
    $('#komponenTabs').innerHTML = COMPONENTS.map((c) => {
      const active = c.key === state.activeComp;
      const count = c.types.filter((t) => done.has(t.id)).length;
      const complete = count === c.types.length;
      return `
        <button type="button" role="tab" aria-selected="${active}" data-comp-tab="${c.key}"
          class="shrink-0 inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition"
          style="${active ? `background:${c.soft};border-color:${c.color};color:#0f172a` : 'background:#fff;border-color:#e2e8f0;color:#475569'}">
          <span class="w-2.5 h-2.5 rounded-full" style="background:${c.color}"></span>
          ${c.name}
          <span class="text-xs font-bold rounded-md px-1.5 py-0.5 ${complete ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}">${count}/${c.types.length}</span>
        </button>`;
    }).join('');
  }

  function renderKomponenPanel() {
    const comp = COMPONENTS.find((c) => c.key === state.activeComp);
    const idx = COMPONENTS.indexOf(comp);
    const done = new Set(Store.current()?.understood || []);
    $('#komponenPanel').innerHTML = `
      <div class="rounded-2xl bg-white border border-slate-200 overflow-hidden" style="border-top:4px solid ${comp.color}">
        <div class="p-6 sm:p-8 grid lg:grid-cols-[1fr_300px] gap-8">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider" style="color:${comp.color}">Komponen ${idx + 1} dari ${COMPONENTS.length}</p>
            <h3 class="mt-1 text-2xl font-bold text-slate-900">${comp.name}</h3>
            <div class="mt-4 space-y-3 leading-relaxed">${comp.intro.map((t) => `<p>${t}</p>`).join('')}</div>
          </div>
          <aside class="rounded-xl p-5" style="background:${comp.soft}">
            <div class="h-20 rounded-lg bg-white/70 p-2" style="color:${comp.color}">${comp.symbol}</div>
            <p class="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Satuan</p>
            <p class="font-bold text-slate-900">${comp.unit}</p>
            <p class="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Poin penting</p>
            <ul class="mt-2 space-y-1.5 text-sm text-slate-700">${comp.points.map((pt) => `<li class="flex gap-2"><span class="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style="background:${comp.color}"></span>${pt}</li>`).join('')}</ul>
          </aside>
        </div>
      </div>

      <div class="mt-10 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h3 class="text-xl font-bold text-slate-900">Jenis-jenis ${comp.name}</h3>
          <p class="mt-1 text-sm text-slate-500">Klik kartu untuk membalik dan membaca fungsi, prinsip kerja, serta spesifikasinya.</p>
        </div>
      </div>
      <div class="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 ${comp.types.length === 4 ? 'xl:grid-cols-4' : ''} gap-5">
        ${comp.types.map((t) => flipCard(comp, t, done.has(t.id))).join('')}
      </div>

      ${rumusCard(comp)}

      ${comp.key === 'resistor' ? resistorExtras() : ''}

      <div class="mt-10 flex justify-between gap-3">
        ${idx > 0 ? `<button type="button" data-comp-tab="${COMPONENTS[idx - 1].key}" data-scroll-top class="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">${ICON.arrowL('w-4 h-4')} ${COMPONENTS[idx - 1].name}</button>` : '<span></span>'}
        ${idx < COMPONENTS.length - 1
          ? `<button type="button" data-comp-tab="${COMPONENTS[idx + 1].key}" data-scroll-top class="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">${COMPONENTS[idx + 1].name} ${ICON.arrow('w-4 h-4')}</button>`
          : `<a href="#rangkaian" class="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Lanjut ke Rangkaian Listrik ${ICON.arrow('w-4 h-4')}</a>`}
      </div>`;

    if (comp.key === 'resistor') renderCalc();
  }

  function flipCard(comp, t, done) {
    return `
      <article class="flex flex-col">
        <div class="flip h-[430px]" data-flip tabindex="0" role="button" aria-pressed="false" aria-label="Kartu ${esc(t.name)}. Tekan untuk membalik kartu.">
          <div class="flip-inner">
            <div class="flip-face bg-white border border-slate-200 flex flex-col">
              <div class="h-1.5 shrink-0" style="background:${comp.color}"></div>
              <div class="p-5 flex flex-col flex-1">
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-bold uppercase tracking-wider" style="color:${comp.color}">${comp.name}</span>
                  <span class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">${ICON.rotate('w-3.5 h-3.5')} Balik kartu</span>
                </div>
                <h4 class="mt-2 text-lg font-bold text-slate-900 leading-snug">${t.name}</h4>
                <div class="mt-4 flex-1 rounded-xl circuit-grid grid place-items-center p-4" style="background:${comp.soft};color:${comp.color}">
                  <div class="w-full max-w-[210px] aspect-[3/2]">${t.symbol}</div>
                </div>
                <dl class="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div class="rounded-lg border border-slate-200 p-2.5"><dt class="text-[11px] text-slate-500">Satuan</dt><dd class="font-semibold text-slate-900 leading-snug">${t.unit}</dd></div>
                  <div class="rounded-lg border border-slate-200 p-2.5"><dt class="text-[11px] text-slate-500">Notasi</dt><dd class="font-semibold text-slate-900">${t.notation}</dd></div>
                </dl>
              </div>
            </div>
            <div class="flip-face flip-back bg-white border flex flex-col" style="border-color:${comp.color}">
              <div class="px-5 py-3 shrink-0 text-white flex items-center justify-between" style="background:${comp.color}">
                <h4 class="font-bold leading-snug">${t.name}</h4>
                ${ICON.rotate('w-4 h-4 shrink-0')}
              </div>
              <div class="p-5 overflow-y-auto scroll-thin flex-1 text-sm leading-relaxed space-y-4">
                <section><h5 class="text-[11px] font-bold uppercase tracking-wider" style="color:${comp.color}">Fungsi Spesifik</h5><p class="mt-1 text-slate-700">${t.fungsi}</p></section>
                <section><h5 class="text-[11px] font-bold uppercase tracking-wider" style="color:${comp.color}">Prinsip Kerja</h5><p class="mt-1 text-slate-700">${t.prinsip}</p></section>
                <section><h5 class="text-[11px] font-bold uppercase tracking-wider" style="color:${comp.color}">Spesifikasi</h5>
                  <ul class="mt-1.5 space-y-1.5 text-slate-700">${t.spek.map((s) => `<li class="flex gap-2"><span class="mt-2 w-1 h-1 rounded-full shrink-0" style="background:${comp.color}"></span>${s}</li>`).join('')}</ul>
                </section>
              </div>
            </div>
          </div>
        </div>
        ${understandButton(t.id, done)}
      </article>`;
  }

  function understandButton(id, done) {
    return done
      ? `<button type="button" data-understand="${id}" disabled aria-disabled="true" class="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 cursor-default">${ICON.check('w-4 h-4')} Sudah Dipahami</button>`
      : `<button type="button" data-understand="${id}" class="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand-500 hover:text-brand-700 transition">Tandai Sudah Paham</button>`;
  }

  function markUnderstood(id, btn) {
    const student = Store.current();
    if (!student) return;
    const updated = Store.update(student.id, (s) => {
      s.understood = Array.isArray(s.understood) ? s.understood : [];
      if (!s.understood.includes(id)) s.understood.push(id);
    });
    if (!updated) return;
    btn.outerHTML = understandButton(id, true);
    renderKomponenTabs();
    updateProgressUI();
    const pct = progressOf(updated);
    toast(pct === 100 ? 'Luar biasa! Progres 100%, Kuis Evaluasi sekarang terbuka.' : `Progres belajar: ${pct}%`, 'success');
  }

  /* ---------- Resistor: tabel kode warna & kalkulator ---------- */
  const multLabel = (m) => (m >= 1 ? `× ${m.toLocaleString('id-ID')}` : `× ${String(m).replace('.', ',')}`);
  const tolLabel = (t) => `± ${String(t).replace('.', ',')}%`;
  const textOn = (hex) => (['#FACC15', '#F8FAFC', '#BFC5CE', '#C9A227', '#9CA3AF', '#F97316'].includes(hex) ? '#0f172a' : '#ffffff');

  function formatOhm(v) {
    const abs = Math.abs(v);
    let val = v;
    let unit = 'Ω';
    if (abs >= 1e9) { val = v / 1e9; unit = 'GΩ'; }
    else if (abs >= 1e6) { val = v / 1e6; unit = 'MΩ'; }
    else if (abs >= 1e3) { val = v / 1e3; unit = 'kΩ'; }
    return `${Number(val.toPrecision(10)).toLocaleString('id-ID', { maximumFractionDigits: 4 })} ${unit}`;
  }

  function rumusCard(comp) {
    if (!comp.rumus?.length) return '';
    return `
      <div class="mt-10">
        <h3 class="text-xl font-bold text-slate-900">Rumus &amp; Cara Menghitung</h3>
        <p class="mt-1 text-sm text-slate-500">Rumus dasar ${comp.name} beserta contoh hitungan singkat.</p>
        <div class="mt-5 grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          ${comp.rumus.map((r) => `
            <article class="rounded-2xl bg-white border border-slate-200 p-5" style="border-top:4px solid ${comp.color}">
              <h4 class="font-bold text-slate-900">${r.judul}</h4>
              <div class="formula-box mt-3 rounded-xl bg-slate-900 text-white px-4 py-3 text-sm overflow-x-auto">$${r.tex}$</div>
              <p class="mt-3 text-sm leading-relaxed text-slate-600"><strong class="text-slate-800">Contoh:</strong> ${r.contoh}</p>
            </article>`).join('')}
        </div>
      </div>`;
  }

  function resistorExtras() {
    const rows = RCOLORS.filter((c) => c.hex).map((c) => `
      <tr class="border-t border-slate-100">
        <td class="py-2.5 pr-4"><span class="inline-flex items-center gap-2.5"><span class="swatch w-6 h-6 rounded-md" style="background:${c.hex}"></span><span class="font-semibold text-slate-800">${c.name}</span></span></td>
        <td class="py-2.5 px-3 text-center font-mono">${c.digit ?? '—'}</td>
        <td class="py-2.5 px-3 text-center font-mono">${c.digit ?? '—'}</td>
        <td class="py-2.5 px-3 text-center font-mono">${c.digit ?? '—'}</td>
        <td class="py-2.5 px-3 text-center font-mono whitespace-nowrap">${multLabel(c.mult)}</td>
        <td class="py-2.5 pl-3 text-center font-mono whitespace-nowrap">${c.tol != null ? tolLabel(c.tol) : '—'}</td>
      </tr>`).join('');

    return `
      <div class="mt-12 grid xl:grid-cols-[1fr_1.15fr] gap-6 items-start">
        <article class="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7">
          <h3 class="text-xl font-bold text-slate-900">Tabel Kode Warna Resistor</h3>
          <p class="mt-1 text-sm text-slate-500">Baca gelang dari sisi yang paling dekat dengan ujung kaki. Gelang toleransi biasanya berjarak lebih renggang.</p>
          <div class="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
            <div class="rounded-xl bg-amber-50 border border-amber-200 p-3"><p class="font-semibold text-amber-900">4 Gelang</p><p class="mt-1 text-amber-900/80">Angka 1 – Angka 2 – Pengali – Toleransi</p></div>
            <div class="rounded-xl bg-amber-50 border border-amber-200 p-3"><p class="font-semibold text-amber-900">5 Gelang</p><p class="mt-1 text-amber-900/80">Angka 1 – Angka 2 – Angka 3 – Pengali – Toleransi</p></div>
          </div>
          <div class="mt-5 overflow-x-auto scroll-thin">
            <table class="w-full text-sm min-w-[520px]">
              <thead><tr class="text-left text-xs uppercase tracking-wider text-slate-500">
                <th class="pb-2 pr-4 font-semibold">Warna</th><th class="pb-2 px-3 text-center font-semibold">Gelang 1</th><th class="pb-2 px-3 text-center font-semibold">Gelang 2</th><th class="pb-2 px-3 text-center font-semibold">Gelang 3<span class="block normal-case tracking-normal font-normal">(5 gelang)</span></th><th class="pb-2 px-3 text-center font-semibold">Pengali</th><th class="pb-2 pl-3 text-center font-semibold">Toleransi</th>
              </tr></thead>
              <tbody>${rows}
                <tr class="border-t border-slate-100"><td class="py-2.5 pr-4"><span class="inline-flex items-center gap-2.5"><span class="w-6 h-6 rounded-md border-2 border-dashed border-slate-300"></span><span class="font-semibold text-slate-800">Tanpa Warna</span></span></td><td class="text-center">—</td><td class="text-center">—</td><td class="text-center">—</td><td class="text-center">—</td><td class="py-2.5 pl-3 text-center font-mono">± 20%</td></tr>
              </tbody>
            </table>
          </div>
        </article>
        <article id="resCalc" class="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 xl:sticky xl:top-24"></article>
      </div>`;
  }

  function bandDefs(mode) {
    const digitKeys = mode === 5 ? ['d1', 'd2', 'd3'] : ['d1', 'd2'];
    const digitBands = digitKeys.map((key, i) => ({
      key,
      label: `Gelang ${i + 1} · Angka ${i + 1}`,
      options: RCOLORS.filter((c) => c.digit != null && !(i === 0 && c.digit === 0)),
    }));
    return [
      ...digitBands,
      { key: 'mult', label: `Gelang ${digitKeys.length + 1} · Pengali`, options: RCOLORS.filter((c) => c.mult != null) },
      { key: 'tol', label: `Gelang ${digitKeys.length + 2} · Toleransi`, options: RCOLORS.filter((c) => c.tol != null && (mode === 4 || c.key !== 'none')) },
    ];
  }

  function computeResistor(mode) {
    const sel = state.calc[mode];
    const digitKeys = mode === 5 ? ['d1', 'd2', 'd3'] : ['d1', 'd2'];
    const digits = digitKeys.map((k) => RC[sel[k]].digit).join('');
    const base = parseInt(digits, 10);
    const mult = RC[sel.mult].mult;
    const ohm = Number((base * mult).toPrecision(12));
    const tol = RC[sel.tol].tol;
    return { base, mult, ohm, tol, min: ohm * (1 - tol / 100), max: ohm * (1 + tol / 100) };
  }

  function resistorSvg(mode) {
    const sel = state.calc[mode];
    const order = mode === 5 ? ['d1', 'd2', 'd3', 'mult', 'tol'] : ['d1', 'd2', 'mult', 'tol'];
    const xs = mode === 5 ? [84, 110, 136, 162, 222] : [92, 122, 152, 222];
    const bodyFill = mode === 5 ? '#B9D3EE' : '#E9D3A8';
    const bands = order.map((k, i) => {
      const c = RC[sel[k]];
      if (!c.hex) return '';
      return `<rect x="${xs[i]}" y="10" width="13" height="80" fill="${c.hex}" ${c.key === 'putih' ? 'stroke="#cbd5e1" stroke-width="1"' : ''}/>`;
    }).join('');
    return `
      <svg viewBox="0 0 320 100" class="w-full" role="img" aria-label="Ilustrasi resistor ${mode} gelang">
        <path d="M0 50 H60 M260 50 H320" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
        <defs><clipPath id="resBody"><path d="M60 50 C60 22 70 18 92 20 H228 C250 18 260 22 260 50 C260 78 250 82 228 80 H92 C70 82 60 78 60 50 Z"/></clipPath></defs>
        <path d="M60 50 C60 22 70 18 92 20 H228 C250 18 260 22 260 50 C260 78 250 82 228 80 H92 C70 82 60 78 60 50 Z" fill="${bodyFill}" stroke="rgba(15,23,42,.18)" stroke-width="1.5"/>
        <g clip-path="url(#resBody)">${bands}</g>
        <path d="M80 30 H240" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>
      </svg>`;
  }

  function renderCalc() {
    const box = $('#resCalc');
    if (!box) return;
    const mode = state.calcMode;
    const sel = state.calc[mode];
    const r = computeResistor(mode);
    const digitKeys = mode === 5 ? ['d1', 'd2', 'd3'] : ['d1', 'd2'];
    const chain = [...digitKeys, 'mult', 'tol'].map((k) => {
      const c = RC[sel[k]];
      return `<span class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700">${c.hex ? `<span class="swatch w-3 h-3 rounded-sm" style="background:${c.hex}"></span>` : '<span class="w-3 h-3 rounded-sm border border-dashed border-slate-400"></span>'}${c.name}</span>`;
    }).join('');

    box.innerHTML = `
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <h3 class="text-xl font-bold text-slate-900">Kalkulator Kode Warna Resistor</h3>
        <div class="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Jumlah gelang">
          ${[4, 5].map((m) => `<button type="button" role="tab" aria-selected="${mode === m}" data-calc-mode="${m}" class="rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${mode === m ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}">${m} Gelang</button>`).join('')}
        </div>
      </div>
      <div class="mt-5 rounded-xl circuit-grid bg-slate-50 border border-slate-200 px-4 py-5">${resistorSvg(mode)}</div>
      <div class="mt-5 rounded-xl bg-brand-600 text-white p-5" aria-live="polite">
        <p class="text-xs font-semibold uppercase tracking-wider text-brand-100">Nilai Resistansi</p>
        <p class="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight">${formatOhm(r.ohm)} <span class="text-xl font-bold text-brand-100">${tolLabel(r.tol)}</span></p>
        <p class="mt-2 text-sm text-brand-100">Rentang nilai: ${formatOhm(r.min)} – ${formatOhm(r.max)}</p>
        <p class="mt-1 text-sm text-brand-100">$${texNum(r.base.toLocaleString('id-ID'))} \\times ${texNum(r.mult >= 1 ? r.mult.toLocaleString('id-ID') : String(r.mult).replace('.', ','))} = ${texNum(r.ohm.toLocaleString('id-ID', { maximumFractionDigits: 4 }))}\\,\\Omega$</p>
      </div>
      <div class="mt-3 flex flex-wrap gap-1.5">${chain}</div>
      <div class="mt-6 space-y-5">
        ${bandDefs(mode).map((band) => `
          <fieldset>
            <legend class="text-sm font-semibold text-slate-800">${band.label} <span class="font-normal text-slate-500">— ${RC[sel[band.key]].name}</span></legend>
            <div class="mt-2 flex flex-wrap gap-2">
              ${band.options.map((c) => {
                const pressed = sel[band.key] === c.key;
                const tip = band.key === 'mult' ? multLabel(c.mult) : band.key === 'tol' ? tolLabel(c.tol) : c.digit;
                return c.hex
                  ? `<button type="button" data-band="${band.key}" data-color="${c.key}" aria-pressed="${pressed}" title="${c.name} (${tip})" aria-label="${c.name}, ${tip}" class="swatch w-9 h-9 rounded-lg text-[11px] font-bold transition hover:scale-105" style="background:${c.hex};color:${textOn(c.hex)}">${band.key.startsWith('d') ? c.digit : ''}</button>`
                  : `<button type="button" data-band="${band.key}" data-color="${c.key}" aria-pressed="${pressed}" title="Tanpa warna (± 20%)" aria-label="Tanpa warna, ± 20%" class="swatch h-9 px-2.5 rounded-lg border-2 border-dashed border-slate-300 bg-white text-[11px] font-semibold text-slate-500">Tanpa</button>`;
              }).join('')}
            </div>
          </fieldset>`).join('')}
      </div>`;
  }

  /* =====================================================================
     RANGKAIAN: kalkulator Hukum Ohm & skema
     ===================================================================== */
  const OHM = {
    V: { label: 'Tegangan', unit: 'V', unitName: 'Volt', formula: 'V = I \\times R', unitTex: '\\text{V}' },
    I: { label: 'Arus', unit: 'A', unitName: 'Ampere', formula: 'I = \\dfrac{V}{R}', unitTex: '\\text{A}' },
    R: { label: 'Hambatan', unit: 'Ω', unitName: 'Ohm', formula: 'R = \\dfrac{V}{I}', unitTex: '\\Omega' },
  };

  function initOhm() {
    $('#ohmTargets').innerHTML = Object.entries(OHM).map(([k, o]) =>
      `<button type="button" role="tab" data-ohm-target="${k}" class="rounded-lg px-2 py-2 text-sm font-semibold transition">Cari ${o.label} <span class="font-mono">(${k})</span></button>`
    ).join('');
    renderOhm();
  }

  function renderOhm() {
    const target = state.ohmTarget;
    $$('[data-ohm-target]').forEach((b) => {
      const active = b.dataset.ohmTarget === target;
      b.setAttribute('aria-selected', String(active));
      b.className = `rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition ${active ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`;
    });
    const inputs = Object.keys(OHM).filter((k) => k !== target);
    $('#ohmInputs').innerHTML = inputs.map((k) => `
      <div>
        <label for="ohm-${k}" class="block text-sm font-semibold text-slate-700">${OHM[k].label} (${k})</label>
        <div class="mt-1.5 flex rounded-xl border border-slate-300 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100 overflow-hidden bg-white">
          <input id="ohm-${k}" data-ohm-input="${k}" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(state.ohmValues[k])}" class="w-full px-3.5 py-2.5 outline-none text-slate-900" />
          <span class="grid place-items-center px-3.5 bg-slate-50 border-l border-slate-200 text-sm font-semibold text-slate-600 min-w-[52px]">${OHM[k].unit}</span>
        </div>
      </div>`).join('');
    computeOhm();
  }

  function computeOhm() {
    const target = state.ohmTarget;
    const parse = (k) => {
      const raw = String(state.ohmValues[k] ?? '').trim().replace(',', '.');
      if (raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : NaN;
    };
    const [a, b] = Object.keys(OHM).filter((k) => k !== target);
    const va = parse(a);
    const vb = parse(b);
    const out = $('#ohmResult');

    const info = (html, tone = 'slate') => {
      out.innerHTML = `<div class="rounded-xl border p-4 text-sm ${tone === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-slate-50 border-slate-200 text-slate-600'}">${html}</div>`;
    };

    if (va === null || vb === null) return info(`Masukkan nilai ${OHM[a].label.toLowerCase()} dan ${OHM[b].label.toLowerCase()} untuk menghitung <strong>${OHM[target].label.toLowerCase()}</strong> menggunakan rumus <span class="font-semibold">$${OHM[target].formula}$</span>.`);
    if (Number.isNaN(va) || Number.isNaN(vb)) return info('Masukkan angka yang valid (contoh: 12 atau 0,5).', 'error');
    if (va < 0 || vb < 0) return info('Nilai tidak boleh negatif.', 'error');

    let result;
    let steps;
    const v = { [a]: va, [b]: vb };
    if (target === 'V') {
      result = v.I * v.R;
      steps = `V = I \\times R = ${texNum(fmtNum(v.I))}\\,\\text{A} \\times ${texNum(fmtNum(v.R))}\\,\\Omega`;
    } else if (target === 'I') {
      if (v.R === 0) return info('Hambatan tidak boleh 0 Ω (pembagian dengan nol / hubung singkat).', 'error');
      result = v.V / v.R;
      steps = `I = \\dfrac{V}{R} = \\dfrac{${texNum(fmtNum(v.V))}\\,\\text{V}}{${texNum(fmtNum(v.R))}\\,\\Omega}`;
    } else {
      if (v.I === 0) return info('Arus tidak boleh 0 A (pembagian dengan nol).', 'error');
      result = v.V / v.I;
      steps = `R = \\dfrac{V}{I} = \\dfrac{${texNum(fmtNum(v.V))}\\,\\text{V}}{${texNum(fmtNum(v.I))}\\,\\text{A}}`;
    }

    let extra = '';
    if (target === 'I' && result > 0 && result < 1) extra = ` <span class="text-brand-100">(${fmtNum(result * 1000)} mA)</span>`;
    if (target === 'R' && result >= 1000) extra = ` <span class="text-brand-100">(${formatOhm(result)})</span>`;

    out.innerHTML = `
      <div class="rounded-xl bg-brand-600 text-white p-5">
        <p class="text-xs font-semibold uppercase tracking-wider text-brand-100">${OHM[target].label} (${target})</p>
        <p class="mt-1 text-3xl font-extrabold tracking-tight">${fmtNum(result)} ${OHM[target].unit}${extra}</p>
        <p class="mt-2 text-sm text-brand-100">$${steps} = ${texNum(fmtNum(result))}\\,${OHM[target].unitTex}$</p>
      </div>`;
  }

  function injectSchematics() {
    $$('[data-schematic]').forEach((el) => { el.innerHTML = SCHEMATICS[el.dataset.schematic] || ''; });
  }

  /* ---------- Pengukuran: sorot bagian multimeter ---------- */
  function highlightMultimeterPart(part) {
    state.mmPart = state.mmPart === part ? null : part;
    $$('[data-mm-part]').forEach((el) => {
      const on = el.dataset.mmPart === state.mmPart;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-pressed', String(on));
    });
    $$('[data-mm-hl]').forEach((el) => el.classList.toggle('is-on', el.dataset.mmHl === state.mmPart));
  }

  /* =====================================================================
     KUIS (dengan penguncian menu)
     ===================================================================== */
  function lockUI(on) {
    state.quizActive = on;
    document.body.classList.toggle('quiz-locked', on);
    if (on) toggleMobileNav(false);
  }

  function renderQuiz() {
    const student = Store.current();
    if (!student) return;
    if (student.quiz) return renderQuizResult(student);
    if (student.quizSession) return renderQuizActive(student);
    return renderQuizIntro(student);
  }

  function renderQuizIntro(student) {
    const pct = progressOf(student);
    const unlocked = quizUnlocked(student);
    $('#quizRoot').innerHTML = `
      <p class="text-xs font-semibold uppercase tracking-wider text-brand-600">Evaluasi</p>
      <h2 class="mt-1 text-3xl font-bold text-slate-900">Kuis Evaluasi</h2>
      <p class="mt-2 text-slate-600 max-w-2xl">Uji pemahamanmu tentang komponen, rangkaian listrik, pengukuran, dan K3 melalui 10 soal pilihan ganda berbasis HOTS.</p>
      <div class="mt-8 grid lg:grid-cols-[1.3fr_1fr] gap-6">
        <article class="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
          <h3 class="text-lg font-bold text-slate-900">Aturan Kuis</h3>
          <ul class="mt-4 space-y-3 text-sm">
            <li class="flex gap-3"><span class="shrink-0 grid place-items-center w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-bold text-xs">1</span><span>Kuis baru dapat dikerjakan setelah <strong>progres membaca materi 100%</strong> (semua kartu komponen ditandai paham).</span></li>
            <li class="flex gap-3"><span class="shrink-0 grid place-items-center w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-bold text-xs">2</span>Terdiri dari 10 soal pilihan ganda (A–D), setiap soal bernilai 10.</li>
            <li class="flex gap-3"><span class="shrink-0 grid place-items-center w-7 h-7 rounded-lg bg-amber-50 text-amber-700">${ICON.lock('w-3.5 h-3.5')}</span><span>Setelah menekan <strong>Mulai Kuis</strong>, seluruh menu akan <strong>dikunci</strong> sehingga materi tidak dapat dibuka sampai jawaban dikumpulkan.</span></li>
            <li class="flex gap-3"><span class="shrink-0 grid place-items-center w-7 h-7 rounded-lg bg-rose-50 text-rose-700">${ICON.alert('w-3.5 h-3.5')}</span><span>Kuis hanya dapat dikerjakan <strong>satu kali</strong>. Nilai langsung tersimpan atas namamu.</span></li>
            <li class="flex gap-3"><span class="shrink-0 grid place-items-center w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-bold text-xs">5</span>Jawaban tersimpan otomatis. Jika halaman tertutup, kuis berlanjut dari jawaban terakhir.</li>
            <li class="flex gap-3"><span class="shrink-0 grid place-items-center w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-bold text-xs">6</span>Setelah dikumpulkan, kamu dapat melihat skor, status benar/salah, dan pembahasan setiap soal.</li>
          </ul>
        </article>
        <aside class="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col">
          <p class="text-sm text-slate-500">Peserta</p>
          <p class="font-bold text-slate-900 text-lg">${esc(student.nama)}</p>
          <p class="text-sm text-slate-500">${esc(student.kelas)} · No. Absen ${esc(student.absen)}</p>
          <div class="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
            <div class="flex justify-between"><span>Progres materi</span><span class="font-bold text-brand-700">${pct}%</span></div>
            <div class="mt-2 h-2 rounded-full bg-slate-200 overflow-hidden"><div class="h-full bg-brand-600 rounded-full" style="width:${pct}%"></div></div>
            ${unlocked ? '<p class="mt-2 text-xs text-emerald-700">Semua materi komponen sudah kamu pahami. Siap mengerjakan kuis.</p>' : `<p class="mt-2 text-xs text-slate-500">Kuis terbuka setelah progres mencapai 100%. Tandai ${TYPE_IDS.length - doneCount(student)} kartu lagi di halaman Komponen.</p>`}
          </div>
          ${unlocked
            ? `<button type="button" data-action="start-quiz" class="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 text-white font-semibold px-4 py-3 hover:bg-brand-700 transition">Mulai Kuis ${ICON.arrow('w-4 h-4')}</button>`
            : `<button type="button" disabled class="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-200 text-slate-500 font-semibold px-4 py-3 cursor-not-allowed">${ICON.lock('w-4 h-4')} Kuis Terkunci</button>
               <a href="#komponen" class="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-brand-200 text-brand-700 font-semibold px-4 py-3 hover:bg-brand-50 transition">Lanjutkan Materi Komponen ${ICON.arrow('w-4 h-4')}</a>`}
        </aside>
      </div>`;
  }

  async function startQuiz() {
    const student = Store.current();
    if (!student || student.quiz) return;
    if (!quizUnlocked(student)) {
      toast('Selesaikan progres materi hingga 100% sebelum mengerjakan kuis.', 'warn');
      return;
    }
    const ok = await confirmDialog({
      title: 'Mulai kuis sekarang?',
      message: 'Menu navigasi akan dikunci sampai kamu menekan <strong>Kumpulkan Jawaban</strong>. Kuis hanya dapat dikerjakan satu kali.',
      confirmText: 'Mulai Kuis',
    });
    if (!ok) return;
    Store.update(student.id, (s) => {
      s.quizSession = { startedAt: nowISO(), answers: Array(QUIZ.length).fill(null), current: 0 };
    });
    lockUI(true);
    renderQuiz();
    window.scrollTo({ top: 0 });
  }

  function renderQuizActive(student) {
    const sess = student.quizSession;
    const i = Math.min(Math.max(sess.current || 0, 0), QUIZ.length - 1);
    const q = QUIZ[i];
    const answered = sess.answers.filter((a) => a !== null).length;
    const last = i === QUIZ.length - 1;

    $('#quizRoot').innerHTML = `
      <div class="grid lg:grid-cols-[1fr_290px] gap-6 items-start">
        <article class="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
          <div class="flex items-center justify-between gap-3 text-sm">
            <span class="font-semibold text-slate-800">Soal ${i + 1} dari ${QUIZ.length}</span>
            <span class="rounded-full bg-brand-50 border border-brand-100 text-brand-700 px-2.5 py-0.5 text-xs font-semibold">${q.topic}</span>
          </div>
          <div class="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-brand-600 rounded-full transition-all" style="width:${((i + 1) / QUIZ.length) * 100}%"></div></div>
          <h3 class="mt-6 text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">${q.question}</h3>
          <div class="mt-6 space-y-3" role="radiogroup" aria-label="Pilihan jawaban">
            ${q.options.map((opt, k) => {
              const chosen = sess.answers[i] === k;
              return `<button type="button" role="radio" aria-checked="${chosen}" data-quiz-opt="${k}" class="w-full text-left flex items-start gap-3 rounded-xl border px-4 py-3.5 transition ${chosen ? 'border-brand-500 bg-brand-50 ring-4 ring-brand-100' : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50'}">
                <span class="shrink-0 grid place-items-center w-7 h-7 rounded-lg text-sm font-bold ${chosen ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}">${LETTERS[k]}</span>
                <span class="pt-0.5 ${chosen ? 'text-slate-900 font-medium' : 'text-slate-700'}">${opt}</span>
              </button>`;
            }).join('')}
          </div>
          <div class="mt-8 flex items-center justify-between gap-3">
            <button type="button" data-quiz-goto="${i - 1}" ${i === 0 ? 'disabled' : ''} class="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">${ICON.arrowL('w-4 h-4')} Sebelumnya</button>
            ${last
              ? `<button type="button" data-action="submit-quiz" class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">${ICON.check('w-4 h-4')} Kumpulkan Jawaban</button>`
              : `<button type="button" data-quiz-goto="${i + 1}" class="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Berikutnya ${ICON.arrow('w-4 h-4')}</button>`}
          </div>
        </article>
        <aside class="rounded-2xl bg-white border border-slate-200 p-6 lg:sticky lg:top-24">
          <p class="text-sm text-slate-500">Peserta</p>
          <p class="font-bold text-slate-900 truncate">${esc(student.nama)}</p>
          <p class="mt-4 text-sm font-semibold text-slate-800">Navigasi Soal <span class="font-normal text-slate-500">(${answered}/${QUIZ.length} dijawab)</span></p>
          <div class="mt-3 grid grid-cols-5 gap-2">
            ${QUIZ.map((_, k) => {
              const isCur = k === i;
              const isAns = sess.answers[k] !== null;
              return `<button type="button" data-quiz-goto="${k}" aria-label="Soal ${k + 1}${isAns ? ', sudah dijawab' : ''}" class="h-10 rounded-lg text-sm font-bold border transition ${isCur ? 'border-brand-600 ring-2 ring-brand-200' : 'border-transparent'} ${isAns ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">${k + 1}</button>`;
            }).join('')}
          </div>
          <div class="mt-4 flex gap-4 text-xs text-slate-500">
            <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-brand-600"></span>Dijawab</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-slate-200"></span>Belum</span>
          </div>
          <button type="button" data-action="submit-quiz" class="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700">${ICON.check('w-4 h-4')} Kumpulkan Jawaban</button>
          <p class="mt-4 flex gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">${ICON.lock('w-4 h-4 shrink-0')} Menu dikunci selama kuis berlangsung.</p>
        </aside>
      </div>`;
  }

  function chooseAnswer(k) {
    const student = Store.current();
    if (!student?.quizSession) return;
    Store.update(student.id, (s) => { s.quizSession.answers[s.quizSession.current || 0] = k; });
    renderQuiz();
  }

  function gotoQuestion(k) {
    const student = Store.current();
    if (!student?.quizSession || k < 0 || k >= QUIZ.length) return;
    Store.update(student.id, (s) => { s.quizSession.current = k; });
    renderQuiz();
    $('#quizRoot').scrollIntoView({ block: 'start' });
  }

  async function submitQuiz() {
    const student = Store.current();
    if (!student?.quizSession) return;
    const unanswered = student.quizSession.answers.filter((a) => a === null).length;
    const ok = await confirmDialog({
      title: 'Kumpulkan jawaban?',
      message: unanswered
        ? `Masih ada <strong>${unanswered} soal</strong> yang belum dijawab dan akan dihitung salah. Jawaban tidak dapat diubah setelah dikumpulkan.`
        : 'Semua soal sudah dijawab. Jawaban tidak dapat diubah setelah dikumpulkan.',
      confirmText: 'Kumpulkan',
      danger: unanswered > 0,
    });
    if (!ok) return;

    const updated = Store.update(student.id, (s) => {
      const answers = s.quizSession.answers.slice();
      const correct = QUIZ.reduce((n, q, idx) => n + (answers[idx] === q.answer ? 1 : 0), 0);
      s.quiz = {
        score: Math.round((correct / QUIZ.length) * 100),
        correct,
        total: QUIZ.length,
        answers,
        startedAt: s.quizSession.startedAt,
        submittedAt: nowISO(),
      };
      s.quizSession = null;
    });
    lockUI(false);
    renderNav();
    renderQuiz();
    window.scrollTo({ top: 0 });
    if (updated) toast(`Jawaban terkumpul. Skor akhirmu: ${updated.quiz.score}`, 'success');
  }

  function renderQuizResult(student) {
    const r = student.quiz;
    const pass = r.score >= 75;
    const wrong = r.total - r.correct;
    const circ = 2 * Math.PI * 52;
    $('#quizRoot').innerHTML = `
      <p class="text-xs font-semibold uppercase tracking-wider text-brand-600">Hasil Evaluasi</p>
      <h2 class="mt-1 text-3xl font-bold text-slate-900">Kuis Evaluasi</h2>
      <div class="mt-8 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 grid md:grid-cols-[180px_1fr] gap-8 items-center">
        <div class="relative mx-auto w-40 h-40">
          <svg viewBox="0 0 120 120" class="w-full h-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#e2e8f0" stroke-width="10"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke="${pass ? '#059669' : '#1a5ff5'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - r.score / 100)}"/>
          </svg>
          <div class="absolute inset-0 grid place-items-center text-center">
            <div><p class="text-4xl font-extrabold text-slate-900">${r.score}</p><p class="text-xs text-slate-500">Skor Akhir</p></div>
          </div>
        </div>
        <div>
          <h3 class="text-xl font-bold text-slate-900">${pass ? 'Selamat, kamu mencapai KKM!' : 'Terus semangat belajar!'}</h3>
          <p class="mt-1 text-slate-600">Nilai tersimpan atas nama <strong class="text-slate-800">${esc(student.nama)}</strong> (${esc(student.kelas)}, No. ${esc(student.absen)}) pada ${fmtDate(r.submittedAt)}.</p>
          <dl class="mt-5 grid grid-cols-3 gap-3 max-w-md">
            <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-3"><dt class="text-xs text-emerald-700">Benar</dt><dd class="text-2xl font-bold text-emerald-700">${r.correct}</dd></div>
            <div class="rounded-xl bg-rose-50 border border-rose-200 p-3"><dt class="text-xs text-rose-700">Salah</dt><dd class="text-2xl font-bold text-rose-700">${wrong}</dd></div>
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><dt class="text-xs text-slate-500">KKM</dt><dd class="text-2xl font-bold text-slate-800">75</dd></div>
          </dl>
          <p class="mt-4 text-sm text-slate-500">Kuis hanya dapat dikerjakan satu kali. Pelajari pembahasan di bawah ini untuk memperkuat pemahamanmu.</p>
        </div>
      </div>
      <h3 class="mt-10 text-xl font-bold text-slate-900">Pembahasan Soal</h3>
      <div class="mt-5 space-y-4">
        ${QUIZ.map((q, idx) => {
          const ua = r.answers[idx];
          const ok = ua === q.answer;
          return `
            <article class="rounded-2xl bg-white border p-5 sm:p-6 ${ok ? 'border-emerald-200' : 'border-rose-200'}">
              <div class="flex items-start justify-between gap-3">
                <p class="text-sm font-semibold text-slate-500">Soal ${idx + 1} · ${q.topic}</p>
                <span class="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">${ok ? `${ICON.check('w-3.5 h-3.5')} Benar` : `${ICON.x('w-3.5 h-3.5')} Salah`}</span>
              </div>
              <p class="mt-2 font-semibold text-slate-900 leading-relaxed">${q.question}</p>
              <ul class="mt-4 grid sm:grid-cols-2 gap-2 text-sm">
                ${q.options.map((opt, k) => {
                  const isKey = k === q.answer;
                  const isUser = k === ua;
                  const cls = isKey ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : isUser ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-slate-200 text-slate-600';
                  const tag = isKey ? '<span class="ml-auto text-[11px] font-bold text-emerald-700">Kunci</span>' : isUser ? '<span class="ml-auto text-[11px] font-bold text-rose-700">Jawabanmu</span>' : '';
                  return `<li class="flex items-start gap-2 rounded-lg border px-3 py-2 ${cls}"><span class="font-bold">${LETTERS[k]}.</span><span>${opt}</span>${tag}</li>`;
                }).join('')}
              </ul>
              ${ua === null ? '<p class="mt-3 text-xs font-semibold text-rose-700">Soal ini tidak dijawab.</p>' : ''}
              <div class="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm leading-relaxed">
                <p class="text-xs font-bold uppercase tracking-wider text-brand-600">Pembahasan</p>
                <p class="mt-1 text-slate-700">${q.explanation}</p>
              </div>
            </article>`;
        }).join('')}
      </div>`;
  }

  /* =====================================================================
     AKSES GURU
     ===================================================================== */
  const isTeacher = () => sessionStorage.getItem(KEYS.teacher) === '1';

  function renderGuru() {
    if (!isTeacher()) return renderGuruLogin();
    renderGuruDashboard();
  }

  function renderGuruLogin() {
    $('#guruRoot').innerHTML = `
      <div class="max-w-md mx-auto py-6">
        <div class="text-center">
          <span class="inline-grid place-items-center w-12 h-12 rounded-2xl bg-brand-50 text-brand-600">${ICON.lock('w-6 h-6')}</span>
          <h2 class="mt-4 text-2xl font-bold text-slate-900">Akses Guru</h2>
          <p class="mt-1 text-slate-500">Masuk untuk melihat progres belajar dan nilai kuis siswa.</p>
        </div>
        <form id="guruLoginForm" class="mt-8 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-4" novalidate>
          <div>
            <label for="gUser" class="block text-sm font-semibold text-slate-700">Username</label>
            <input id="gUser" name="username" type="text" autocomplete="username" class="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          </div>
          <div>
            <label for="gPass" class="block text-sm font-semibold text-slate-700">Password</label>
            <input id="gPass" name="password" type="password" autocomplete="current-password" class="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          </div>
          <p id="guruLoginError" class="hidden text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2" role="alert"></p>
          <button type="submit" class="w-full rounded-xl bg-brand-600 text-white font-semibold px-4 py-3 hover:bg-brand-700 transition">Masuk</button>
        </form>
      </div>`;
  }

  function handleGuruLogin(form) {
    const u = form.username.value.trim();
    const p = form.password.value;
    const err = $('#guruLoginError');
    if (u === TEACHER_ACCOUNT.username && p === TEACHER_ACCOUNT.password) {
      sessionStorage.setItem(KEYS.teacher, '1');
      toast('Berhasil masuk sebagai guru.', 'success');
      renderGuru();
    } else {
      err.textContent = 'Username atau password salah.';
      err.classList.remove('hidden');
      form.password.value = '';
      form.password.focus();
    }
  }

  function sortedStudents() {
    return Store.list().sort((a, b) =>
      String(a.kelas).localeCompare(String(b.kelas), 'id', { numeric: true }) || Number(a.absen) - Number(b.absen) || String(a.nama).localeCompare(String(b.nama), 'id')
    );
  }

  function filteredStudents() {
    const q = norm(state.guruQuery);
    return sortedStudents().filter((s) =>
      (!state.guruKelas || s.kelas === state.guruKelas) && (!q || norm(s.nama).includes(q) || String(s.absen) === q)
    );
  }

  function renderGuruDashboard() {
    const all = Store.list();
    const kelasList = [...new Set(all.map((s) => s.kelas))].sort((a, b) => String(a).localeCompare(String(b), 'id', { numeric: true }));
    if (state.guruKelas && !kelasList.includes(state.guruKelas)) state.guruKelas = '';
    const done = all.filter((s) => s.quiz);
    const avgScore = done.length ? Math.round(done.reduce((n, s) => n + s.quiz.score, 0) / done.length) : null;
    const avgProg = all.length ? Math.round(all.reduce((n, s) => n + progressOf(s), 0) / all.length) : null;

    $('#guruRoot').innerHTML = `
      <div class="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-brand-600">Dasbor Guru</p>
          <h2 class="mt-1 text-3xl font-bold text-slate-900">Rekap Belajar Siswa</h2>
          <p class="mt-1 text-sm text-slate-500">Data diambil dari penyimpanan lokal (localStorage) perangkat ini.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-action="guru-refresh" class="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">${ICON.rotate('w-4 h-4')} Muat Ulang</button>
          <button type="button" data-action="guru-export" class="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">${ICON.download('w-4 h-4')} Ekspor Excel</button>
          <button type="button" data-action="guru-logout" class="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800">${ICON.logout('w-4 h-4')} Keluar</button>
        </div>
      </div>
      <dl class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="rounded-2xl bg-white border border-slate-200 p-5"><dt class="text-sm text-slate-500">Total Siswa</dt><dd class="mt-1 text-3xl font-bold text-slate-900">${all.length}</dd></div>
        <div class="rounded-2xl bg-white border border-slate-200 p-5"><dt class="text-sm text-slate-500">Sudah Kuis</dt><dd class="mt-1 text-3xl font-bold text-slate-900">${done.length}<span class="text-base font-semibold text-slate-400"> / ${all.length}</span></dd></div>
        <div class="rounded-2xl bg-white border border-slate-200 p-5"><dt class="text-sm text-slate-500">Rata-rata Nilai</dt><dd class="mt-1 text-3xl font-bold text-slate-900">${avgScore ?? '—'}</dd></div>
        <div class="rounded-2xl bg-white border border-slate-200 p-5"><dt class="text-sm text-slate-500">Rata-rata Progres</dt><dd class="mt-1 text-3xl font-bold text-slate-900">${avgProg != null ? `${avgProg}%` : '—'}</dd></div>
      </dl>
      <div class="mt-6 rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div class="p-4 sm:p-5 flex flex-col sm:flex-row gap-3 border-b border-slate-200">
          <label class="relative flex-1">
            <span class="sr-only">Cari siswa</span>
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${ICON.search('w-4 h-4')}</span>
            <input id="guruSearch" type="search" placeholder="Cari nama atau nomor absen…" value="${esc(state.guruQuery)}" class="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          </label>
          <label class="sm:w-48">
            <span class="sr-only">Filter kelas</span>
            <select id="guruKelas" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100">
              <option value="">Semua kelas</option>
              ${kelasList.map((k) => `<option value="${esc(k)}" ${k === state.guruKelas ? 'selected' : ''}>${esc(k)}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="overflow-x-auto scroll-thin">
          <table class="w-full text-sm min-w-[760px]">
            <thead class="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-3 font-semibold">Nama Siswa</th>
                <th class="px-4 py-3 font-semibold">Kelas</th>
                <th class="px-4 py-3 font-semibold text-center">No Absen</th>
                <th class="px-4 py-3 font-semibold w-56">Progres Membaca Materi</th>
                <th class="px-4 py-3 font-semibold text-center">Nilai Kuis</th>
                <th class="px-5 py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody id="guruTableBody"></tbody>
          </table>
        </div>
      </div>`;
    renderGuruTable();
  }

  function renderGuruTable() {
    const body = $('#guruTableBody');
    if (!body) return;
    const rows = filteredStudents();
    if (!rows.length) {
      body.innerHTML = `<tr><td colspan="6" class="px-5 py-12 text-center text-slate-500">${Store.list().length ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada data siswa. Data muncul setelah siswa mengisi identitas di halaman Beranda.'}</td></tr>`;
      return;
    }
    body.innerHTML = rows.map((s) => {
      const pct = progressOf(s);
      const score = s.quiz
        ? `<span class="inline-flex min-w-[48px] justify-center rounded-lg px-2 py-1 font-bold ${s.quiz.score >= 75 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">${s.quiz.score}</span>`
        : s.quizSession
          ? '<span class="text-xs font-semibold text-amber-700 bg-amber-50 rounded-lg px-2 py-1">Sedang dikerjakan</span>'
          : '<span class="text-xs font-semibold text-slate-400">Belum</span>';
      return `
        <tr class="border-t border-slate-100 hover:bg-slate-50/60">
          <td class="px-5 py-3.5"><p class="font-semibold text-slate-900">${esc(s.nama)}</p><p class="text-xs text-slate-400">Aktif ${fmtDate(s.updatedAt)}</p></td>
          <td class="px-4 py-3.5 text-slate-700">${esc(s.kelas)}</td>
          <td class="px-4 py-3.5 text-center font-mono text-slate-700">${esc(s.absen)}</td>
          <td class="px-4 py-3.5">
            <div class="flex items-center gap-3"><div class="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full ${pct === 100 ? 'bg-emerald-500' : 'bg-brand-600'}" style="width:${pct}%"></div></div><span class="w-10 text-right font-semibold text-slate-800">${pct}%</span></div>
            <p class="mt-1 text-xs text-slate-400">${doneCount(s)} / ${TYPE_IDS.length} kartu</p>
          </td>
          <td class="px-4 py-3.5 text-center">${score}</td>
          <td class="px-5 py-3.5">
            <div class="flex justify-end gap-1.5">
              <button type="button" data-action="guru-reset-quiz" data-id="${esc(s.id)}" ${!s.quiz && !s.quizSession ? 'disabled' : ''} title="Izinkan mengulang kuis" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed">${ICON.reset('w-3.5 h-3.5')} Reset Kuis</button>
              <button type="button" data-action="guru-delete" data-id="${esc(s.id)}" title="Hapus data siswa" aria-label="Hapus data ${esc(s.nama)}" class="inline-flex items-center rounded-lg border border-slate-200 px-2 py-1.5 text-rose-600 hover:bg-rose-50">${ICON.trash('w-3.5 h-3.5')}</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  // Rekap: Nama, Kelas, Absen, Progres Materi, nilai per soal (1 = benar, 0 = salah), Nilai Akhir
  function buildRekap() {
    const header = ['Nama', 'Kelas', 'No Absen', 'Progres Materi (%)', ...QUIZ.map((_, i) => `Soal ${i + 1}`), 'Nilai Akhir Kuis'];
    const rows = filteredStudents().map((s) => [
      s.nama,
      s.kelas,
      Number.isFinite(Number(s.absen)) ? Number(s.absen) : s.absen,
      progressOf(s),
      ...QUIZ.map((q, i) => (s.quiz ? (s.quiz.answers?.[i] === q.answer ? 1 : 0) : '')),
      s.quiz ? s.quiz.score : '',
    ]);
    return { header, rows };
  }

  function exportExcel() {
    const { header, rows } = buildRekap();
    if (!rows.length) return toast('Tidak ada data untuk diekspor.', 'warn');
    const stamp = new Date().toISOString().slice(0, 10);

    if (window.XLSX) {
      const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
      ws['!cols'] = header.map((h, i) => ({ wch: i === 0 ? 28 : i === 3 ? 18 : i === header.length - 1 ? 16 : i < 3 ? 10 : 8 }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Rekap KABEL-KU');
      XLSX.writeFile(wb, `rekap-kabelku-${stamp}.xlsx`);
      return toast('File Excel berhasil dibuat.', 'success');
    }

    // Cadangan jika pustaka Excel gagal dimuat (mis. tanpa internet): unduh CSV
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = `\ufeff${[header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-kabelku-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Pustaka Excel tidak termuat, data diunduh sebagai CSV.', 'warn');
  }

  async function guruResetQuiz(id) {
    const s = Store.list().find((x) => x.id === id);
    if (!s) return;
    const ok = await confirmDialog({
      title: 'Reset kuis siswa?',
      message: `Nilai kuis <strong>${esc(s.nama)}</strong> akan dihapus sehingga siswa dapat mengerjakan kuis kembali.`,
      confirmText: 'Reset Kuis',
      danger: true,
    });
    if (!ok) return;
    Store.update(id, (x) => { x.quiz = null; x.quizSession = null; });
    toast('Kuis siswa berhasil direset.', 'success');
    renderGuruDashboard();
  }

  async function guruDelete(id) {
    const s = Store.list().find((x) => x.id === id);
    if (!s) return;
    const ok = await confirmDialog({
      title: 'Hapus data siswa?',
      message: `Seluruh progres dan nilai <strong>${esc(s.nama)}</strong> akan dihapus permanen dari perangkat ini.`,
      confirmText: 'Hapus',
      danger: true,
    });
    if (!ok) return;
    Store.remove(id);
    toast('Data siswa dihapus.', 'success');
    renderNav();
    renderGuruDashboard();
  }

  /* =====================================================================
     EVENT
     ===================================================================== */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action],[data-flip],[data-comp-tab],[data-understand],[data-band],[data-calc-mode],[data-ohm-target],[data-quiz-opt],[data-quiz-goto],[data-mm-part]');
      if (!el) return;

      if (el.dataset.understand) return markUnderstood(el.dataset.understand, el);
      if (el.hasAttribute('data-flip')) {
        const flipped = el.classList.toggle('is-flipped');
        el.setAttribute('aria-pressed', String(flipped));
        return;
      }
      if (el.dataset.compTab) {
        state.activeComp = el.dataset.compTab;
        renderKomponen();
        if (el.hasAttribute('data-scroll-top')) $('#komponenTabs').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (el.dataset.band) {
        state.calc[state.calcMode][el.dataset.band] = el.dataset.color;
        return renderCalc();
      }
      if (el.dataset.calcMode) {
        state.calcMode = Number(el.dataset.calcMode);
        return renderCalc();
      }
      if (el.dataset.ohmTarget) {
        state.ohmTarget = el.dataset.ohmTarget;
        return renderOhm();
      }
      if (el.dataset.quizOpt != null) return chooseAnswer(Number(el.dataset.quizOpt));
      if (el.dataset.quizGoto != null) return gotoQuestion(Number(el.dataset.quizGoto));
      if (el.dataset.mmPart) return highlightMultimeterPart(el.dataset.mmPart);

      switch (el.dataset.action) {
        case 'switch-student': return switchStudent();
        case 'start-quiz': return startQuiz();
        case 'submit-quiz': return submitQuiz();
        case 'guru-logout':
          sessionStorage.removeItem(KEYS.teacher);
          toast('Anda telah keluar dari Dasbor Guru.');
          return renderGuru();
        case 'guru-refresh':
          renderGuruDashboard();
          return toast('Data diperbarui.');
        case 'guru-export': return exportExcel();
        case 'guru-reset-quiz': return guruResetQuiz(el.dataset.id);
        case 'guru-delete': return guruDelete(el.dataset.id);
        default:
      }
    });

    document.addEventListener('keydown', (e) => {
      const card = e.target.closest?.('[data-flip],[data-mm-part]');
      if (card && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        card.click();
      }
    });

    document.addEventListener('submit', (e) => {
      if (e.target.id === 'identityForm') { e.preventDefault(); handleIdentitySubmit(e.target); }
      if (e.target.id === 'guruLoginForm') { e.preventDefault(); handleGuruLogin(e.target); }
    });

    document.addEventListener('input', (e) => {
      if (e.target.dataset.ohmInput) {
        state.ohmValues[e.target.dataset.ohmInput] = e.target.value;
        computeOhm();
      }
      if (e.target.id === 'guruSearch') {
        state.guruQuery = e.target.value;
        renderGuruTable();
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target.id === 'guruKelas') {
        state.guruKelas = e.target.value;
        renderGuruTable();
      }
    });

    $('#menuBtn').addEventListener('click', () => toggleMobileNav());
    window.addEventListener('hashchange', route);

    // Peringatan saat menutup halaman ketika kuis berlangsung
    window.addEventListener('beforeunload', (e) => {
      if (state.quizActive) { e.preventDefault(); e.returnValue = ''; }
    });

    // Sinkronisasi jika data diubah dari tab lain
    window.addEventListener('storage', (e) => {
      if (e.key !== KEYS.students && e.key !== KEYS.current) return;
      const s = Store.current();
      lockUI(Boolean(s?.quizSession && !s.quiz));
      renderNav();
      route();
    });
  }

  /* ---------- Inisialisasi ---------- */
  function init() {
    $('#year').textContent = new Date().getFullYear();
    injectSchematics();
    initOhm();
    bindEvents();
    const student = Store.current();
    if (student?.quizSession && !student.quiz) {
      lockUI(true);
      if (location.hash !== '#kuis') history.replaceState(null, '', '#kuis');
    }
    renderNav();
    route();
  }

  init();
})();
