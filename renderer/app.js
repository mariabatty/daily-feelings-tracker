
(function () {
  'use strict';

  // ── State ───
  let selectedFeeling = null;
  let allEntries = {}; 

  // ── Helpers ───
  function todayKey() {
    return new Date().toISOString().split('T')[0];
  }

  function formatDateLong(isoKey) {
    const [y, m, d] = isoKey.split('-').map(Number);
    const months = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const date = new Date(y, m - 1, d);
    return `${days[date.getDay()]}, ${d} de ${months[m - 1]} de ${y}`;
  }

  function formatDateShort(isoKey) {
    const [y, m, d] = isoKey.split('-').map(Number);
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return `${d} ${months[m - 1]} ${y}`;
  }

  function getFeelingById(id) {
    return FEELINGS.find(f => f.id === id) || null;
  }

  const isElectron = typeof window !== 'undefined' && window.dailyApp;

  async function loadAllEntries() {
    if (isElectron) {
      const data = await window.dailyApp.getAll();
      return data.entries || {};
    } else {
      const entries = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
          try { entries[k] = JSON.parse(localStorage.getItem(k)); } catch (e) {}
        }
      }
      return entries;
    }
  }

  async function saveEntry(date, entry) {
    if (isElectron) {
      await window.dailyApp.save(date, entry);
    } else {
      localStorage.setItem(date, JSON.stringify(entry));
    }
  }

  async function deleteEntry(date) {
    if (isElectron) {
      await window.dailyApp.delete(date);
    } else {
      localStorage.removeItem(date);
    }
    delete allEntries[date];
  }

  // ── Render: header date ──
  function renderDateHeader() {
    document.getElementById('date-display').textContent =
      formatDateLong(todayKey()).toUpperCase();
  }

  // ── Render: feelings grid ──
  function renderGrid() {
    const grid = document.getElementById('feelings-grid');
    grid.innerHTML = '';

    FEELINGS.forEach(f => {
      const card = document.createElement('div');
      card.className = 'feeling-card' + (selectedFeeling === f.id ? ' selected' : '');
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-pressed', selectedFeeling === f.id ? 'true' : 'false');
      card.setAttribute('aria-label', f.name);
      card.innerHTML = `
        <div class="icon-wrap">${f.svg}</div>
        <div class="feeling-name">${f.name}</div>
      `;

      const toggle = () => {
        selectedFeeling = selectedFeeling === f.id ? null : f.id;
        renderGrid();
      };

      card.addEventListener('click', toggle);
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });

      grid.appendChild(card);
    });
  }

  // ── Render: past entries list ───
  function renderEntries() {
    const list = document.getElementById('entries-list');
    const today = todayKey();

    const past = Object.entries(allEntries)
      .filter(([date]) => date !== today)
      .sort(([a], [b]) => b.localeCompare(a));

    if (past.length === 0) {
      list.innerHTML = '<div class="no-entries">Aún no hay entradas anteriores…</div>';
      return;
    }

    list.innerHTML = '';

    past.forEach(([date, entry]) => {
      const f = getFeelingById(entry.feeling);
      const item = document.createElement('div');
      item.className = 'entry-item';
      item.innerHTML = `
        <div class="entry-top">
          <div class="entry-meta">
            <span class="entry-dot"></span>
            <span class="entry-feeling-name">${f ? f.name : 'Sin sentimiento'}</span>
            <span class="entry-date">${formatDateShort(date)}</span>
          </div>
          <div class="entry-actions">
            <button class="btn-delete" data-date="${date}">Eliminar</button>
          </div>
        </div>
        <div class="entry-body">
          <div class="entry-text-block">
            <span class="entry-text-label">¿Qué me hizo sentir así?</span>
            <span class="entry-text-content">${entry.why || '<em style="opacity:0.5">Sin nota</em>'}</span>
          </div>
          <div class="entry-text-block">
            <span class="entry-text-label">¿Qué espero para mañana?</span>
            <span class="entry-text-content">${entry.tomorrow || '<em style="opacity:0.5">Sin nota</em>'}</span>
          </div>
        </div>
      `;

      item.querySelector('.btn-delete').addEventListener('click', async (e) => {
        const d = e.target.dataset.date;
        if (confirm(`¿Eliminar la entrada del ${formatDateShort(d)}?`)) {
          await deleteEntry(d);
          renderEntries();
        }
      });

      list.appendChild(item);
    });
  }

  // ── Load today's saved entry ───
  function loadToday() {
    const today = todayKey();
    const entry = allEntries[today];
    if (!entry) return;
    selectedFeeling = entry.feeling || null;
    document.getElementById('txt-why').value = entry.why || '';
    document.getElementById('txt-tomorrow').value = entry.tomorrow || '';
    renderGrid();
  }

  // ── Show save confirmation ──
  function showSavedMsg() {
    const msg = document.getElementById('save-msg');
    msg.textContent = 'Entrada guardada ✓';
    msg.classList.add('visible');
    setTimeout(() => msg.classList.remove('visible'), 2800);
  }

  // ── Toast for data path ───
  function showToast(text) {
    let toast = document.getElementById('app-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.id = 'app-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('visible'), 4000);
  }

  // ── Save button ───
  document.getElementById('btn-save').addEventListener('click', async () => {
    const entry = {
      feeling: selectedFeeling,
      why: document.getElementById('txt-why').value.trim(),
      tomorrow: document.getElementById('txt-tomorrow').value.trim()
    };
    const today = todayKey();
    await saveEntry(today, entry);
    allEntries[today] = { ...entry, savedAt: new Date().toISOString() };
    showSavedMsg();
    renderEntries();
  });

  // ── Data path button ───
  document.getElementById('btn-show-path').addEventListener('click', async () => {
    if (isElectron) {
      const p = await window.dailyApp.getDataPath();
      showToast(`📂 ${p}`);
    } else {
      showToast('Datos guardados en localStorage del navegador');
    }
  });

  // ── Keyboard shortcut: Cmd/Ctrl + S ───
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      document.getElementById('btn-save').click();
    }
  });

  // ── Init ───
  async function init() {
    renderDateHeader();
    renderGrid();
    allEntries = await loadAllEntries();
    loadToday();
    renderEntries();
  }

  init();
})();
