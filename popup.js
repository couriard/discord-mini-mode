const DEFAULTS = {
  dfm_dev_mode:          false,
  dfm_show_sidebars:     false,
  dfm_show_toolbar:      false,
  dfm_show_topbar_icons: false,
  dfm_show_gif:          false,
  dfm_show_sticker:      false,
  dfm_show_gift:         false,
  dfm_show_apps:         false,
  dfm_show_emoji:        false,
};

const ALL_KEYS = Object.keys(DEFAULTS);

// JS object is source of truth — never read state back from the DOM
const state = { ...DEFAULTS };

const btnOn   = document.getElementById('dev-mode-on');
const btnOff  = document.getElementById('dev-mode-off');
const content = document.querySelector('.content');

function applyDevMode(on) {
  btnOn.className  = 'radio-btn' + (on  ? ' active-on'  : '');
  btnOff.className = 'radio-btn' + (!on ? ' active-off' : '');
  content.classList.toggle('dev-disabled', !on);
}

function setEyeBtn(btn, value) {
  btn.setAttribute('aria-pressed', value ? 'true' : 'false');
}

document.querySelectorAll('.toggle-row').forEach(row => {
  const key = row.dataset.key;
  const btn = row.querySelector('.eye-btn');
  if (!key || !btn) return;

  row.addEventListener('click', () => {
    if (content.classList.contains('dev-disabled')) return;
    state[key] = !state[key];
    setEyeBtn(btn, state[key]);
    chrome.storage.local.set({ [key]: state[key] }).catch(() => {});
  });
});

try {
  chrome.storage.local.get(ALL_KEYS, (result) => {
    if (chrome.runtime.lastError) return;
    ALL_KEYS.forEach(k => { state[k] = result[k] ?? DEFAULTS[k]; });

    applyDevMode(state.dfm_dev_mode);

    document.querySelectorAll('.toggle-row').forEach(row => {
      const key = row.dataset.key;
      const btn = row.querySelector('.eye-btn');
      if (!key || !btn) return;
      setEyeBtn(btn, state[key]);
    });
  });

  btnOn.addEventListener('click', () => {
    state.dfm_dev_mode = true;
    chrome.storage.local.set({ dfm_dev_mode: true }).catch(() => {});
    applyDevMode(true);
  });

  btnOff.addEventListener('click', () => {
    state.dfm_dev_mode = false;
    chrome.storage.local.set({ dfm_dev_mode: false }).catch(() => {});
    applyDevMode(false);
  });

} catch (e) {
  console.warn('[DFM] Chrome storage unavailable:', e.message);
}

document.getElementById('close-popup').addEventListener('click', () => window.close());
