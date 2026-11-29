/* KABEL-KU — Widget chatbot AI (terhubung ke /.netlify/functions/chat)
   - Tidak ada API key di sini; semua panggilan AI lewat backend.
   - Mengikuti mekanisme kunci kuis: disembunyikan saat <body> berkelas "quiz-locked"
     (diatur app.js), dan hanya tampil setelah siswa mengisi identitas. */
(() => {
  'use strict';
  const ENDPOINT = '/.netlify/functions/chat';
  const KEY_CURRENT = 'kabelku.currentStudentId';
  const KEY_STUDENTS = 'kabelku.students';
  const MAX_LEN = 500;
  const SUGGEST = ['Jelaskan Hukum Ohm', 'Cara menghitung R total seri-paralel', 'Cara membaca skala multimeter', 'Apa saja APD di bengkel?'];

  const history = [];
  let busy = false, ctrl = null, root = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const locked = () => document.body.classList.contains('quiz-locked');
  const identified = () => {
    try {
      const id = localStorage.getItem(KEY_CURRENT);
      if (!id) return false;
      return (JSON.parse(localStorage.getItem(KEY_STUDENTS) || '[]') || []).some((s) => s.id === id);
    } catch { return false; }
  };

  // Markdown ringan: **tebal**, daftar, paragraf. Teks di-escape dulu; LaTeX ($...$) dirender KaTeX.
  function md(text) {
    const lines = esc(text).split('\n');
    let html = '', list = null;
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    for (const raw of lines) {
      const line = raw.trim();
      const ul = line.match(/^[-*•]\s+(.*)/), ol = line.match(/^\d+[.)]\s+(.*)/);
      if (ul || ol) {
        const tag = ul ? 'ul' : 'ol';
        if (list !== tag) { close(); html += `<${tag}>`; list = tag; }
        html += `<li>${inline((ul || ol)[1])}</li>`;
      } else if (!line) { close(); }
      else { close(); html += `<p>${inline(line)}</p>`; }
    }
    close();
    return html;
  }

  function typeset(el) {
    if (window.renderMathInElement) {
      try {
        renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
      } catch (e) { /* abaikan */ }
    }
  }

  function build() {
    root = document.createElement('div');
    root.id = 'kkChatRoot';
    root.hidden = true;
    root.innerHTML = `
      <section class="kk-panel" id="kkPanel" role="dialog" aria-label="Asisten KABEL-KU">
        <div class="kk-head"><div><strong>Asisten KABEL-KU</strong><small>Tanya seputar materi di website ini</small></div><button type="button" class="kk-x" id="kkClose" aria-label="Tutup chatbot">×</button></div>
        <div class="kk-msgs" id="kkMsgs" aria-live="polite"></div>
        <form class="kk-form" id="kkForm"><textarea id="kkInput" rows="1" maxlength="${MAX_LEN}" placeholder="Tulis pertanyaanmu…" aria-label="Pertanyaan"></textarea><button type="submit" id="kkSend">Kirim</button></form>
        <p class="kk-note">Hanya menjawab materi KABEL-KU. Jawaban AI bisa keliru, cek ke gurumu jika ragu.</p>
      </section>
      <button type="button" class="kk-fab" id="kkFab" aria-expanded="false" aria-controls="kkPanel">💬 Tanya Asisten</button>`;
    document.body.appendChild(root);

    root.querySelector('#kkFab').addEventListener('click', () => toggle());
    root.querySelector('#kkClose').addEventListener('click', () => toggle(false));
    root.querySelector('#kkForm').addEventListener('submit', (e) => { e.preventDefault(); send(); });
    const input = root.querySelector('#kkInput');
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 96)}px`; });

    addBot('Halo! Aku bisa membantu menjelaskan materi **komponen elektronika, rangkaian listrik, pengukuran,** dan **K3**, termasuk menghitung langkah demi langkah. Mau tanya apa?');
    const chips = document.createElement('div');
    chips.className = 'kk-chips';
    chips.innerHTML = SUGGEST.map((s) => `<button type="button" class="kk-chip">${esc(s)}</button>`).join('');
    chips.addEventListener('click', (e) => { const b = e.target.closest('.kk-chip'); if (b) { chips.remove(); send(b.textContent); } });
    root.querySelector('#kkMsgs').appendChild(chips);
  }

  function toggle(force) {
    if (locked()) return;
    const panel = root.querySelector('#kkPanel');
    const open = force ?? !panel.classList.contains('is-open');
    panel.classList.toggle('is-open', open);
    root.querySelector('#kkFab').setAttribute('aria-expanded', String(open));
    if (open) root.querySelector('#kkInput').focus();
  }

  function push(cls, html) {
    const box = root.querySelector('#kkMsgs');
    const d = document.createElement('div');
    d.className = `kk-m ${cls}`;
    d.innerHTML = html;
    box.appendChild(d);
    typeset(d);
    box.scrollTop = box.scrollHeight;
    return d;
  }
  const addBot = (t) => push('bot', md(t));

  async function send(preset) {
    const input = root.querySelector('#kkInput');
    const text = String(preset ?? input.value).trim().slice(0, MAX_LEN);
    if (!text || busy || locked()) return;
    input.value = ''; input.style.height = 'auto';
    push('me', `<p>${esc(text)}</p>`);
    history.push({ role: 'user', content: text });
    busy = true;
    root.querySelector('#kkSend').disabled = true;
    const wait = push('bot', '<span class="kk-dots"><span></span><span></span><span></span></span>');
    ctrl = new AbortController();
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ messages: history.slice(-8) }),
      });
      const data = await res.json().catch(() => ({}));
      if (locked()) { wait.remove(); return; } // kuis dimulai saat menunggu: buang jawaban
      if (!res.ok || !data.reply) throw new Error(data.error || 'Asisten tidak dapat dihubungi.');
      wait.className = 'kk-m bot';
      wait.innerHTML = md(data.reply);
      typeset(wait);
      history.push({ role: 'assistant', content: data.reply });
    } catch (err) {
      if (err.name === 'AbortError') { wait.remove(); history.pop(); return; }
      wait.className = 'kk-m err';
      wait.textContent = err instanceof TypeError ? 'Chatbot belum tersambung ke server. Pastikan website dibuka dari alamat Netlify.' : err.message;
      history.pop();
    } finally {
      busy = false; ctrl = null;
      const b = root.querySelector('#kkSend'); if (b) b.disabled = false;
      const box = root.querySelector('#kkMsgs'); box.scrollTop = box.scrollHeight;
    }
  }

  // Tampil hanya jika siswa sudah mengisi identitas dan kuis tidak sedang berlangsung
  function sync() {
    const show = identified() && !locked();
    root.hidden = !show;
    if (!show) {
      root.querySelector('#kkPanel').classList.remove('is-open');
      if (ctrl) ctrl.abort();
    }
  }

  function init() {
    build();
    sync();
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('storage', sync);
    window.addEventListener('hashchange', sync);
    setInterval(sync, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
