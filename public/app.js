const keywordInput = document.getElementById('keywordInput');
const regionChips = document.getElementById('regionChips');
const addRegionBtn = document.getElementById('addRegionBtn');
const regionDropdown = document.getElementById('regionDropdown');
const regionDropdownList = document.getElementById('regionDropdownList');
const regionFilterSelect = document.getElementById('regionFilterSelect');
const resultPill = document.getElementById('resultPill');
const sidebarEmpty = document.getElementById('sidebarEmpty');
const appCards = document.getElementById('appCards');
const tableBody = document.getElementById('tableBody');
const emptyRow = document.getElementById('emptyRow');
const loading = document.getElementById('loading');
const errorEl = document.getElementById('error');
const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');
const addAppModalOverlay = document.getElementById('addAppModalOverlay');
const addAppSearchInput = document.getElementById('addAppSearchInput');
const addAppSearchBtn = document.getElementById('addAppSearchBtn');
const addAppModalClose = document.getElementById('addAppModalClose');
const addAppResults = document.getElementById('addAppResults');
const addAppResultsEmpty = document.getElementById('addAppResultsEmpty');
const addAppBtn = document.getElementById('addAppBtn');
const trackedAppSection = document.getElementById('trackedAppSection');
const trackedAppIcon = document.getElementById('trackedAppIcon');
const trackedAppName = document.getElementById('trackedAppName');
const clearTrackedApp = document.getElementById('clearTrackedApp');
const contextMenu = document.getElementById('contextMenu');
const contextMenuExtractCompetition = document.getElementById('contextMenuExtractCompetition');
const compModalOverlay = document.getElementById('compModalOverlay');
const compModalTitle = document.getElementById('compModalTitle');
const compModalBody = document.getElementById('compModalBody');
const compModalClose = document.getElementById('compModalClose');

const REGIONS = [
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
];

const STORAGE_KEY = 'app-store-keyword-search-state';
const STATE_VERSION = 2;

let currentStore = 'ios';
let keywordRowsByStore = { ios: [], android: [] };
let trackedAppByStore = { ios: null, android: null };
let keywordRows = keywordRowsByStore.ios;
let trackedApp = null;
let selectedKeywordIndex = -1;
let selectedRegions = ['US'];
let regionFilter = 'all';
let contextMenuRowIndex = -1;

function syncCurrentStoreRefs() {
  keywordRows = keywordRowsByStore[currentStore];
  trackedApp = trackedAppByStore[currentStore];
}

function switchStore(store) {
  if (store === currentStore) return;
  currentStore = store;
  syncCurrentStoreRefs();
  selectedKeywordIndex = keywordRows.length > 0 ? 0 : -1;
  renderRegionChips();
  updateRegionFilterOptions();
  if (regionFilter !== 'all' && !keywordRows.some((r) => r.region === regionFilter)) {
    regionFilter = 'all';
  }
  renderTable();
  if (keywordRows.length > 0) {
    const row = keywordRows[selectedKeywordIndex >= 0 ? selectedKeywordIndex : 0];
    updateSidebar(row.apps || [], row.keyword, row.region);
  } else {
    updateSidebar([], '', null);
  }
  updatePill();
  if (trackedApp) {
    trackedAppSection.hidden = false;
    trackedAppIcon.src = trackedApp.icon || '';
    trackedAppIcon.alt = trackedApp.name || '';
    trackedAppName.textContent = trackedApp.name || '';
  } else {
    trackedAppSection.hidden = true;
  }
  document.getElementById('storeIos').classList.toggle('active', currentStore === 'ios');
  document.getElementById('storeIos').setAttribute('aria-pressed', currentStore === 'ios');
  document.getElementById('storeAndroid').classList.toggle('active', currentStore === 'android');
  document.getElementById('storeAndroid').setAttribute('aria-pressed', currentStore === 'android');
  saveState();
}

function saveState() {
  try {
    const state = {
      keywordRowsByStore,
      trackedAppByStore,
      currentStore,
      selectedRegions,
      regionFilter,
      version: STATE_VERSION,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save state to localStorage', e);
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const state = JSON.parse(raw);
    if (!state || !state.version) return;

    if (state.version >= 2) {
      if (state.keywordRowsByStore && typeof state.keywordRowsByStore === 'object') {
        keywordRowsByStore.ios = Array.isArray(state.keywordRowsByStore.ios) ? state.keywordRowsByStore.ios : [];
        keywordRowsByStore.android = Array.isArray(state.keywordRowsByStore.android) ? state.keywordRowsByStore.android : [];
      }
      if (state.trackedAppByStore && typeof state.trackedAppByStore === 'object') {
        trackedAppByStore.ios = state.trackedAppByStore.ios && state.trackedAppByStore.ios.id != null ? state.trackedAppByStore.ios : null;
        trackedAppByStore.android = state.trackedAppByStore.android && state.trackedAppByStore.android.id != null ? state.trackedAppByStore.android : null;
      }
      if (state.currentStore === 'android' || state.currentStore === 'ios') {
        currentStore = state.currentStore;
      }
    } else if (state.version === 1) {
      if (Array.isArray(state.keywordRows) && state.keywordRows.length > 0) {
        keywordRowsByStore.ios = state.keywordRows;
      }
      if (state.trackedApp && state.trackedApp.id != null) {
        trackedAppByStore.ios = state.trackedApp;
      }
    }

    if (Array.isArray(state.selectedRegions) && state.selectedRegions.length > 0) {
      selectedRegions = state.selectedRegions;
    }
    if (typeof state.regionFilter === 'string') {
      regionFilter = state.regionFilter;
    }

    syncCurrentStoreRefs();
    selectedKeywordIndex = keywordRows.length > 0 ? 0 : -1;
  } catch (e) {
    console.warn('Could not load state from localStorage', e);
  }
}

function getRegionByCode(code) {
  return REGIONS.find((r) => r.code === code) || { code, name: code, flag: '🌐' };
}

function renderRegionChips() {
  regionChips.innerHTML = selectedRegions
    .map((code) => {
      const r = getRegionByCode(code);
      return `<span class="region-chip" data-code="${escapeHtml(code)}">
        <span>${r.flag}</span>
        <span>${escapeHtml(r.code)}</span>
        <button type="button" class="region-chip-remove" aria-label="Remove ${escapeHtml(r.name)}">×</button>
      </span>`;
    })
    .join('');

  regionChips.querySelectorAll('.region-chip').forEach((chip) => {
    const code = chip.dataset.code;
    chip.querySelector('.region-chip-remove').addEventListener('click', (e) => {
      e.stopPropagation();
      removeRegion(code);
    });
  });
}

function addRegion(code) {
  if (!selectedRegions.includes(code)) {
    selectedRegions.push(code);
    renderRegionChips();
    updateRegionFilterOptions();
    closeRegionDropdown();
    saveState();
  }
}

function removeRegion(code) {
  selectedRegions = selectedRegions.filter((c) => c !== code);
  if (selectedRegions.length === 0) selectedRegions = ['US'];
  renderRegionChips();
  updateRegionFilterOptions();
  renderTable();
  saveState();
}

function openRegionDropdown() {
  regionDropdown.hidden = false;
  addRegionBtn.setAttribute('aria-expanded', 'true');
  const available = REGIONS.filter((r) => !selectedRegions.includes(r.code));
  regionDropdownList.innerHTML = available.length === 0
    ? '<div class="region-dropdown-item" style="pointer-events:none;color:var(--text-subtle)">All regions added</div>'
    : available
        .map(
          (r) =>
            `<button type="button" class="region-dropdown-item" data-code="${escapeHtml(r.code)}">
              <span class="item-flag">${r.flag}</span>
              <span>${escapeHtml(r.name)}</span>
            </button>`
        )
        .join('');
  regionDropdownList.querySelectorAll('.region-dropdown-item[data-code]').forEach((btn) => {
    btn.addEventListener('click', () => addRegion(btn.dataset.code));
  });
}

function closeRegionDropdown() {
  regionDropdown.hidden = true;
  addRegionBtn.setAttribute('aria-expanded', 'false');
}

function updateRegionFilterOptions() {
  const current = regionFilterSelect.value;
  const codes = [...new Set(keywordRows.map((r) => r.region).filter(Boolean))];
  regionFilterSelect.innerHTML =
    '<option value="all">All regions</option>' +
    codes
      .map((code) => {
        const r = getRegionByCode(code);
        return `<option value="${escapeHtml(code)}">${r.flag} ${escapeHtml(r.name)}</option>`;
      })
      .join('');
  if (codes.includes(current)) regionFilterSelect.value = current;
  else if (current !== 'all') regionFilterSelect.value = 'all';
  regionFilter = regionFilterSelect.value;
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
  setTimeout(() => { errorEl.hidden = true; }, 4000);
}

function setLoading(on) {
  loading.hidden = !on;
}

async function api(path) {
  const r = await fetch(path);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || r.statusText);
  return data;
}

function escapeHtml(s) {
  if (s == null) return '';
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

function formatLast(date) {
  const d = new Date(date);
  const now = new Date();
  const diff = (now - d) / 60000;
  if (diff < 1) return 'Just now';
  if (diff < 60) return 'A few min ago';
  if (diff < 1440) return 'Today';
  if (diff < 2880) return 'Yesterday';
  return d.toLocaleDateString();
}

function barClass(value, type) {
  if (value == null || value === '') return '';
  const n = Number(value);
  if (type === 'popularity') {
    if (n >= 60) return 'popularity-high';
    if (n >= 30) return 'popularity-mid';
    return 'popularity-low';
  }
  if (type === 'difficulty') {
    if (n >= 60) return 'difficulty-high';
    if (n >= 30) return 'difficulty-mid';
    return 'difficulty-low';
  }
  return '';
}

function renderBar(value, type) {
  if (value != null && value !== '') {
    const n = Math.min(100, Math.max(0, Number(value)));
    const cls = barClass(n, type);
    return `<div class="bar-wrap">
      <span class="bar-value">${n}</span>
      <div class="bar-track"><div class="bar-fill ${cls}" style="width:${n}%"></div></div>
    </div>`;
  }
  return '<span class="bar-na">—</span>';
}

function getPositionForTrackedApp(row) {
  if (!trackedApp || !row.apps || !row.apps.length) return null;
  const idx = row.apps.findIndex((a) => String(a.id) === String(trackedApp.id));
  if (idx === -1) return null;
  return idx + 1;
}

function getFilteredRows() {
  if (regionFilter === 'all') return keywordRows;
  return keywordRows.filter((r) => r.region === regionFilter);
}

function renderTable() {
  const rows = getFilteredRows();
  if (rows.length === 0) {
    emptyRow.hidden = false;
    tableBody.querySelectorAll('tr.data-row').forEach((r) => r.remove());
    return;
  }
  emptyRow.hidden = true;
  tableBody.querySelectorAll('tr.data-row').forEach((r) => r.remove());

  rows.forEach((row, displayIdx) => {
    const idx = keywordRows.indexOf(row);
    const apps = row.apps || [];
    const visibleApps = apps.slice(0, 5);
    const rest = apps.length - visibleApps.length;
    const regionInfo = getRegionByCode(row.region || '');
    const tr = document.createElement('tr');
    tr.className = 'data-row' + (selectedKeywordIndex === idx ? ' selected' : '');
    tr.dataset.index = idx;
    tr.innerHTML = `
      <td class="col-region">${regionInfo.flag} ${escapeHtml(regionInfo.code)}</td>
      <td class="col-keyword">${escapeHtml(row.keyword)}</td>
      <td class="col-notes"></td>
      <td class="col-last">${escapeHtml(formatLast(row.last))}</td>
      <td class="col-popularity">${renderBar(row.popularity, 'popularity')}</td>
      <td class="col-difficulty">${renderBar(row.difficulty, 'difficulty')}</td>
      <td class="col-position"><div class="position-cell"><span class="pos-num">${getPositionForTrackedApp(row) ?? '—'}</span></div></td>
      <td class="col-apps">
        <div class="ranking-apps">
          ${visibleApps.map((a) => `<img src="${escapeHtml(a.icon || '')}" alt="" loading="lazy" />`).join('')}
          ${rest > 0 ? `<span class="more">+${rest}</span>` : ''}
        </div>
      </td>
    `;
    tr.addEventListener('click', () => selectRow(idx));
    tr.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      contextMenuRowIndex = idx;
      contextMenu.hidden = false;
      contextMenu.style.left = `${e.clientX}px`;
      contextMenu.style.top = `${e.clientY}px`;
    });
    tableBody.appendChild(tr);
  });
}

function hideContextMenu() {
  contextMenu.hidden = true;
}

let competitionKeywordList = [];

function renderCompKeywordBar(value, type) {
  if (value != null && value !== '') {
    const n = Math.min(100, Math.max(0, Number(value)));
    const cls = barClass(n, type);
    return `<div class="bar-wrap bar-wrap-mini"><div class="bar-track"><div class="bar-fill ${cls}" style="width:${n}%"></div></div><span class="bar-value">${n}</span></div>`;
  }
  return '<span class="bar-na">—</span>';
}

async function extractCompetitionKeywords(row) {
  const apps = (row.apps || []).slice(0, 10);
  if (apps.length === 0) {
    showError('No apps in this row to extract keywords from.');
    return;
  }

  modalOverlay.hidden = true;
  compModalOverlay.hidden = false;
  compModalTitle.textContent = `Competition keywords: ${row.keyword}`;
  compModalBody.innerHTML = `<p class="modal-hint">Loading keywords from top ${apps.length} apps…</p>`;

  const country = (row.region || 'US').toLowerCase().slice(0, 2);

  const results = await Promise.allSettled(
    apps.map((app) => api(`/api/apps/${app.id}/keywords?country=${country}`))
  );

  const countByWord = {};
  results.forEach((outcome) => {
    if (outcome.status === 'fulfilled' && outcome.value.extractedKeywords) {
      outcome.value.extractedKeywords.forEach((w) => {
        const key = w.toLowerCase();
        countByWord[key] = (countByWord[key] || 0) + 1;
      });
    }
  });

  const sorted = Object.entries(countByWord)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 80);

  compModalBody.innerHTML = `<p class="modal-hint">Loading popularity & difficulty for ${sorted.length} terms…</p>`;

  const metricsResults = await Promise.allSettled(
    sorted.map(([word]) => api(`/api/keywords/${encodeURIComponent(word)}`))
  );

  competitionKeywordList = sorted.map(([word, freq], i) => {
    const m = metricsResults[i].status === 'fulfilled' ? metricsResults[i].value : {};
    return {
      word,
      frequency: freq,
      popularity: m.popularity != null ? m.popularity : null,
      difficulty: m.difficulty != null ? m.difficulty : null,
    };
  });

  const tableRows = competitionKeywordList
    .map(
      (item, i) => `
    <tr>
      <td class="comp-col-check"><input type="checkbox" class="comp-check" data-i="${i}" /></td>
      <td class="comp-col-name">${escapeHtml(item.word)}</td>
      <td class="comp-col-freq">${item.frequency}</td>
      <td class="comp-col-pop">${renderCompKeywordBar(item.popularity, 'popularity')}</td>
      <td class="comp-col-diff">${renderCompKeywordBar(item.difficulty, 'difficulty')}</td>
    </tr>`
    )
    .join('');

  compModalBody.innerHTML = `
    <p class="modal-hint">From subtitle, description & category of the top ${apps.length} apps. Select terms and add them to your main keyword table.</p>
    <div class="comp-table-wrap">
      <table class="comp-keywords-table">
        <thead>
          <tr>
            <th class="comp-col-check"><input type="checkbox" id="compSelectAll" title="Select all" /></th>
            <th class="comp-col-name">Keyword</th>
            <th class="comp-col-freq">Freq</th>
            <th class="comp-col-pop">Popularity</th>
            <th class="comp-col-diff">Difficulty</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
    <div class="comp-modal-actions">
      <button type="button" class="btn btn-primary" id="compAddSelectedBtn">Add selected to list</button>
    </div>
  `;

  compModalBody.querySelector('#compSelectAll').addEventListener('change', (e) => {
    compModalBody.querySelectorAll('.comp-check').forEach((cb) => {
      cb.checked = e.target.checked;
    });
  });

  compModalBody.querySelector('#compAddSelectedBtn').addEventListener('click', () => {
    addCompetitionKeywordsToMainList();
  });
}

async function addCompetitionKeywordsToMainList() {
  const checked = Array.from(compModalBody.querySelectorAll('.comp-check:checked')).map(
    (cb) => competitionKeywordList[parseInt(cb.dataset.i, 10)]
  );
  if (checked.length === 0) {
    showError('Select at least one keyword.');
    return;
  }

  const keywords = checked.map((c) => c.word);
  setLoading(true);
  errorEl.hidden = true;

  const now = new Date().toISOString();
  const tasks = [];
  for (const keyword of keywords) {
    for (const region of selectedRegions) {
      tasks.push({ keyword, region });
    }
  }

  const results = await Promise.allSettled(
    tasks.map(async ({ keyword, region }) => {
      const [metrics, searchResult] = await Promise.all([
        api(`/api/keywords/${encodeURIComponent(keyword)}`),
        api(`/api/apps/search?keyword=${encodeURIComponent(keyword)}&country=${region}&limit=30`),
      ]);
      return {
        keyword,
        region,
        popularity: metrics.popularity != null ? metrics.popularity : null,
        difficulty: metrics.difficulty != null ? metrics.difficulty : null,
        apps: searchResult.apps || [],
        last: now,
      };
    })
  );

  const newRows = [];
  results.forEach((outcome, i) => {
    if (outcome.status === 'fulfilled') newRows.push(outcome.value);
  });

  if (newRows.length > 0) {
    keywordRowsByStore[currentStore] = [...newRows, ...keywordRowsByStore[currentStore]];
    keywordRows = keywordRowsByStore[currentStore];
    selectedKeywordIndex = 0;
    updateRegionFilterOptions();
    renderTable();
    updateSidebar(newRows[0].apps, newRows[0].keyword, newRows[0].region);
    updatePill();
    saveState();
  }

  setLoading(false);
  if (newRows.length > 0) {
    closeCompModal();
  } else {
    showError('None added. Try again.');
  }
}

function selectRow(idx) {
  selectedKeywordIndex = idx;
  tableBody.querySelectorAll('tr.data-row').forEach((r) => r.classList.remove('selected'));
  const row = tableBody.querySelector(`tr.data-row[data-index="${idx}"]`);
  if (row) row.classList.add('selected');
  updateSidebar(keywordRows[idx]?.apps || [], keywordRows[idx]?.keyword || '', keywordRows[idx]?.region);
}

function updateSidebar(apps, keyword, region) {
  if (!apps || apps.length === 0) {
    sidebarEmpty.hidden = false;
    appCards.hidden = true;
    appCards.innerHTML = '';
    return;
  }
  sidebarEmpty.hidden = true;
  appCards.hidden = false;
  const regionCode = region || selectedRegions[0];
  appCards.innerHTML = apps.map((app) => `
    <div class="sidebar-app-card" data-app-id="${escapeHtml(app.id)}" data-app-name="${escapeHtml(app.name)}" data-region="${escapeHtml(regionCode)}">
      <img class="app-icon" src="${escapeHtml(app.icon || '')}" alt="" loading="lazy" />
      <div class="app-info">
        <p class="app-name">${escapeHtml(app.name)}</p>
        <p class="app-platform">iPhone</p>
      </div>
    </div>
  `).join('');

  appCards.querySelectorAll('.sidebar-app-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      openAppKeywords(card.dataset.appId, card.dataset.appName, card.dataset.region);
    });
  });
}

function updatePill() {
  const total = keywordRows.reduce((acc, r) => acc + (r.apps?.length || 0), 0);
  if (keywordRows.length === 0) {
    resultPill.hidden = true;
    return;
  }
  resultPill.hidden = false;
  resultPill.textContent = keywordRows.length === 1
    ? `${keywordRows[0].apps?.length || 0} apps`
    : `${keywordRows.length} keywords · ${total} apps`;
}

async function openAppKeywords(appId, appName, region) {
  modalOverlay.hidden = false;
  modalTitle.textContent = appName;
  modalBody.innerHTML = '<p>Loading keywords…</p>';

  try {
    const country = (region || selectedRegions[0] || 'US').toLowerCase().slice(0, 2);
    const data = await api(`/api/apps/${appId}/keywords?country=${country}`);
    modalBody.innerHTML = `
      <p class="app-meta">${escapeHtml(data.developer || '')}${data.category ? ' · ' + escapeHtml(data.category) : ''}</p>
      ${data.subtitle ? `<p class="app-meta">${escapeHtml(data.subtitle)}</p>` : ''}
      <p class="keywords-label">Extracted keywords (from subtitle, description, category):</p>
      <div class="modal-keywords">
        ${(data.extractedKeywords || []).map((k) => `<span>${escapeHtml(k)}</span>`).join('')}
      </div>
    `;
  } catch (e) {
    modalBody.innerHTML = `<p class="error-msg">Failed to load: ${escapeHtml(e.message)}</p>`;
  }
}

function closeModal() {
  modalOverlay.hidden = true;
}

function closeCompModal() {
  compModalOverlay.hidden = true;
}

function openAddAppModal() {
  addAppModalOverlay.hidden = false;
  addAppSearchInput.value = '';
  addAppSearchInput.focus();
  addAppResultsEmpty.hidden = false;
  addAppResultsEmpty.textContent = 'Type a name and search to see apps';
  addAppResults.querySelectorAll('.add-app-result-item').forEach((el) => el.remove());
}

function closeAddAppModal() {
  addAppModalOverlay.hidden = true;
}

async function searchAppsForAddApp() {
  const query = addAppSearchInput.value.trim();
  if (!query) return;
  if (currentStore === 'android') {
    addAppResultsEmpty.textContent = 'Google Play app search coming soon.';
    addAppResultsEmpty.hidden = false;
    return;
  }

  addAppResultsEmpty.textContent = 'Searching…';
  addAppResultsEmpty.hidden = false;
  addAppResults.querySelectorAll('.add-app-result-item').forEach((el) => el.remove());

  try {
    const country = selectedRegions[0] || 'US';
    const data = await api(`/api/apps/search?keyword=${encodeURIComponent(query)}&country=${country}&limit=25`);
    const apps = data.apps || [];

    addAppResultsEmpty.hidden = apps.length > 0;
    addAppResultsEmpty.textContent = apps.length === 0 ? 'No apps found' : '';

    apps.forEach((app) => {
      const el = document.createElement('div');
      el.className = 'add-app-result-item';
      el.innerHTML = `
        <img src="${escapeHtml(app.icon || '')}" alt="" />
        <div>
          <p class="result-name">${escapeHtml(app.name)}</p>
          <p class="result-developer">${escapeHtml(app.developer)}</p>
        </div>
      `;
      el.addEventListener('click', () => selectTrackedApp(app));
      addAppResults.appendChild(el);
    });
  } catch (e) {
    addAppResultsEmpty.textContent = 'Search failed: ' + e.message;
    addAppResultsEmpty.hidden = false;
  }
}

function selectTrackedApp(app) {
  trackedApp = { id: app.id, name: app.name, icon: app.icon };
  trackedAppByStore[currentStore] = trackedApp;
  trackedAppSection.hidden = false;
  trackedAppIcon.src = app.icon || '';
  trackedAppIcon.alt = app.name;
  trackedAppName.textContent = app.name;
  closeAddAppModal();
  renderTable();
  saveState();
}

function clearTrackedAppSelection() {
  trackedApp = null;
  trackedAppByStore[currentStore] = null;
  trackedAppSection.hidden = true;
  renderTable();
  saveState();
}

function parseKeywords(input) {
  return input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function addKeyword() {
  const keywords = parseKeywords(keywordInput.value);
  if (keywords.length === 0) return;
  if (selectedRegions.length === 0) {
    showError('Add at least one region first.');
    return;
  }
  if (currentStore === 'android') {
    showError('Google Play support coming soon. Use App Store for now.');
    return;
  }

  setLoading(true);
  errorEl.hidden = true;

  const now = new Date().toISOString();
  const tasks = [];
  for (const keyword of keywords) {
    for (const region of selectedRegions) {
      tasks.push({ keyword, region });
    }
  }

  const results = await Promise.allSettled(
    tasks.map(async ({ keyword, region }) => {
      const [metrics, searchResult] = await Promise.all([
        api(`/api/keywords/${encodeURIComponent(keyword)}`),
        api(`/api/apps/search?keyword=${encodeURIComponent(keyword)}&country=${region}&limit=30`),
      ]);
      const apps = searchResult.apps || [];
      return {
        keyword,
        region,
        popularity: metrics.popularity != null ? metrics.popularity : null,
        difficulty: metrics.difficulty != null ? metrics.difficulty : null,
        apps,
        last: now,
      };
    })
  );

  const newRows = [];
  const failed = [];
  results.forEach((outcome, i) => {
    if (outcome.status === 'fulfilled') {
      newRows.push(outcome.value);
    } else {
      failed.push(tasks[i].keyword + ' (' + tasks[i].region + ')');
    }
  });

  if (newRows.length > 0) {
    keywordRowsByStore[currentStore] = [...newRows, ...keywordRowsByStore[currentStore]];
    keywordRows = keywordRowsByStore[currentStore];
    selectedKeywordIndex = 0;
    updateRegionFilterOptions();
    renderTable();
    updateSidebar(newRows[0].apps, newRows[0].keyword, newRows[0].region);
    updatePill();
    keywordInput.value = '';
    keywordInput.focus();
    saveState();
  }

  if (failed.length > 0) {
    showError(
      newRows.length > 0
        ? `Added ${newRows.length} row(s). Failed: ${failed.join(', ')}`
        : `Failed: ${failed.join(', ')}`
    );
  }

  setLoading(false);
}

keywordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addKeyword();
});

addRegionBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (regionDropdown.hidden) openRegionDropdown();
  else closeRegionDropdown();
});
regionDropdown.addEventListener('click', (e) => e.stopPropagation());
document.addEventListener('click', () => {
  if (!regionDropdown.hidden) closeRegionDropdown();
  hideContextMenu();
});

regionFilterSelect.addEventListener('change', () => {
  regionFilter = regionFilterSelect.value;
  renderTable();
  saveState();
});

document.getElementById('storeIos').addEventListener('click', () => switchStore('ios'));
document.getElementById('storeAndroid').addEventListener('click', () => switchStore('android'));

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
compModalClose.addEventListener('click', closeCompModal);
compModalOverlay.addEventListener('click', (e) => {
  if (e.target === compModalOverlay) closeCompModal();
});

addAppBtn.addEventListener('click', openAddAppModal);
addAppModalClose.addEventListener('click', closeAddAppModal);
addAppModalOverlay.addEventListener('click', (e) => {
  if (e.target === addAppModalOverlay) closeAddAppModal();
});
addAppSearchBtn.addEventListener('click', searchAppsForAddApp);
addAppSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchAppsForAddApp();
});

clearTrackedApp.addEventListener('click', clearTrackedAppSelection);

contextMenuExtractCompetition.addEventListener('click', () => {
  hideContextMenu();
  if (contextMenuRowIndex >= 0 && keywordRows[contextMenuRowIndex]) {
    extractCompetitionKeywords(keywordRows[contextMenuRowIndex]);
  }
});

tableBody.addEventListener('contextmenu', (e) => {
  if (e.target.closest('tr.data-row')) return; // handled by tr
  hideContextMenu();
});
document.addEventListener('scroll', () => hideContextMenu(), true);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideContextMenu();
    if (!compModalOverlay.hidden) closeCompModal();
    else if (!addAppModalOverlay.hidden) closeAddAppModal();
    else closeModal();
  }
});

loadState();
syncCurrentStoreRefs();
document.getElementById('storeIos').classList.toggle('active', currentStore === 'ios');
document.getElementById('storeIos').setAttribute('aria-pressed', currentStore === 'ios');
document.getElementById('storeAndroid').classList.toggle('active', currentStore === 'android');
document.getElementById('storeAndroid').setAttribute('aria-pressed', currentStore === 'android');
renderRegionChips();
updateRegionFilterOptions();
if (regionFilter !== 'all' && Array.from(regionFilterSelect.options).some((o) => o.value === regionFilter)) {
  regionFilterSelect.value = regionFilter;
} else {
  regionFilter = regionFilterSelect.value;
}
renderTable();
if (keywordRows.length > 0) {
  const row = keywordRows[selectedKeywordIndex >= 0 ? selectedKeywordIndex : 0];
  selectedKeywordIndex = keywordRows.indexOf(row);
  updateSidebar(row.apps || [], row.keyword, row.region);
}
updatePill();
if (trackedApp) {
  trackedAppSection.hidden = false;
  trackedAppIcon.src = trackedApp.icon || '';
  trackedAppIcon.alt = trackedApp.name || '';
  trackedAppName.textContent = trackedApp.name || '';
} else {
  trackedAppSection.hidden = true;
}
