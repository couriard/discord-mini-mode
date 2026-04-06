/**
 * Discord Dev View - content.js
 * CSS injection: rebuilds a <style> tag on every toggle change.
 * DOM injection: mini mode toggle (title bar) + drawer button (full-width channel panel).
 */

const STORAGE_KEYS = [
  'dfm_dev_mode',
  'dfm_show_sidebars',
  'dfm_show_toolbar',
  'dfm_show_topbar_icons',
  'dfm_show_gif',
  'dfm_show_sticker',
  'dfm_show_gift',
  'dfm_show_apps',
  'dfm_show_emoji',
];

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

// ── Discord design tokens ────────────────────────────────────────
const DS = {
  bgPrimary:          '#313338',
  bgSecondary:        '#2b2d31',
  bgTertiary:         '#1e1f22',
  bgFloating:         '#111214',
  bgModifierHover:    'rgba(255,255,255,.06)',
  bgModifierSelected: 'rgba(255,255,255,.13)',
  textNormal:         '#dbdee1',
  textMuted:          '#80848e',
  interactiveNormal:  '#b5bac1',
  interactiveHover:   '#dbdee1',
  interactiveActive:  '#f2f3f5',
  brand:              '#5865f2',
  elevationHigh:      '0 8px 16px rgba(0,0,0,.24)',
  borderColor:        'rgba(255,255,255,.06)',
  radius:             '4px',
  radiusLg:           '8px',
};

const STYLE_ID       = 'dfm-injected-styles';
const DRAWER_ID      = 'dfm-drawer-btn';
const BACKDROP_ID    = 'dfm-drawer-backdrop';
const CLOSE_ID       = 'dfm-drawer-close';
const TOPBAR_TOGGLE_ID = 'dfm-topbar-toggle';

let state = {};

// ── Helpers ──────────────────────────────────────────────────────

function get(s, key) {
  return key in s ? s[key] : DEFAULTS[key];
}

// When the extension is reloaded, old content-script listeners stay alive but
// chrome APIs throw "Extension context invalidated". We track this with a flag
// so we never touch chrome APIs again after first failure.
let _destroyed = false;

// Only treat an error as fatal (context dead) if it is specifically a Chrome
// context-invalidation error. DOM errors, quota errors, etc. are transient and
// should NOT permanently silence all future storage updates.
function _isContextDead(e) {
  const m = (e && e.message) || String(e) || '';
  return m.includes('invalidated') || m.includes('Extension context');
}

function safeStorageSet(data) {
  if (_destroyed) return;
  try {
    const p = chrome.storage.local.set(data);
    if (p && typeof p.catch === 'function') p.catch(e => { if (_isContextDead(e)) _destroyed = true; });
  }
  catch (e) { if (_isContextDead(e)) _destroyed = true; }
}

// ── CSS injection ────────────────────────────────────────────────

function buildCSS(s) {
  let css = '';

  // Sidebar transitions (always on)
  css += `
    nav[aria-label*="Servers sidebar"],
    nav[class*="guilds"],
    nav[class*="wrapper-"],
    div[class*="sidebarList"],
    div[class*="sidebar_"] {
      transition: width 0.25s ease, min-width 0.25s ease, opacity 0.25s ease !important;
      overflow: hidden !important;
      opacity: 1 !important;
    }
    [class*="chatContent"],
    [class*="content_"],
    [class*="chat_"] {
      transition: flex 0.25s ease, width 0.25s ease !important;
    }
    /* Targeted min-width reset — only on the layout containers that block window
       shrinking.  The old "nuclear" #app-mount * rule broke message hover buttons,
       chat-bar icons, and other small UI widgets by collapsing them to ~4px. */
    #app-mount,
    [class*="appMount_"],
    [class*="base_"],
    [class*="content_"],
    [class*="page_"],
    [class*="chat_"],
    [class*="chatContent_"],
    [class*="sidebar_"],
    [class*="sidebarList"],
    [class*="guilds_"],
    [class*="panels_"],
    [class*="container_"] > [class*="base_"] {
      min-width: 0 !important;
    }
  `;

  // When mini mode is off, hide only our injected drawer button (not Discord's native UI).
  // All Discord elements should be fully visible when mini mode is off.
  if (!get(s, 'dfm_dev_mode')) {
    css += `#${DRAWER_ID} { display: none !important; }`;
  }

  // Remaining modifications only apply when Mini Mode is on
  if (get(s, 'dfm_dev_mode')) {
    // Each toggle explicitly sets display on/off so Discord's own responsive
    // behaviour (which can hide elements at narrow widths) cannot interfere.


    // Sidebars — Discord controls sidebar widths via CSS custom properties set
    // as inline styles on <body>. Stylesheet !important beats inline styles for
    // custom properties, so overriding on body is the most reliable approach.
    // (Research: hlysine/discord-responsive-sidebars, Die4Ever/discord-custom-css)
    if (!get(s, 'dfm_show_sidebars')) {
      css += `
        body {
          --custom-guild-sidebar-width: 0px !important;
          --custom-guild-list-width: 0px !important;
        }
        nav[aria-label*="Servers sidebar"],
        nav[class*="guilds_"],
        nav[class*="wrapper_"],
        div[class*="sidebarList"],
        div[class*="sidebar_"] {
          display: none !important;
        }
        [class*="base_"],
        [class*="content_"],
        [class*="page_"] {
          min-width: 0 !important;
        }
      `;
    }

    // Channel toolbar
    if (!get(s, 'dfm_show_toolbar')) {
      css += `
        [class*="toolbar_"],[class*="toolbar-"] { display: none !important; }
        [class*="upperContainer_"] { min-width: 0 !important; }
        [class*="chat_"],[class*="chatContent_"] { min-width: 0 !important; }
      `;
    } else {
      css += `
        [class*="toolbar_"],[class*="toolbar-"] { display: flex !important; }
        [class*="upperContainer_"] { min-width: unset !important; }
        [class*="chat_"],[class*="chatContent_"] { min-width: unset !important; }
      `;
    }

    // Inbox & Help icons (trailing container)
    if (!get(s, 'dfm_show_topbar_icons')) {
      css += `
        [class*="bar_"] [class*="trailing_"] > :not(#${TOPBAR_TOGGLE_ID}) { display: none !important; }
        [class*="bar_"] [class*="trailing_"] { min-width: 0 !important; width: auto !important; }
      `;
    } else {
      css += `
        [class*="bar_"] [class*="trailing_"] > :not(#${TOPBAR_TOGGLE_ID}) { display: flex !important; }
        [class*="bar_"] [class*="trailing_"] { min-width: unset !important; width: unset !important; }
      `;
    }

    // Chat bar buttons — hide inner button AND its wrapper container so no gap remains.
    // `:has()` targets the flex-child container; absence of the hide rule lets Discord
    // show the button naturally (no explicit show rule needed, avoiding display-type conflicts).
    // The hiddenVisually spans are 1px ghost spacers Discord injects; hiding them removes phantom gaps.
    css += `[class*="buttons_"] [class*="hiddenVisually"] { display: none !important; }`;

    if (!get(s, 'dfm_show_gif')) {
      css += `[aria-label="Open GIF picker"], [class*="buttons_"] > *:has([aria-label="Open GIF picker"]) { display: none !important; }`;
    }
    if (!get(s, 'dfm_show_sticker')) {
      css += `[aria-label="Open sticker picker"], [class*="buttons_"] > *:has([aria-label="Open sticker picker"]) { display: none !important; }`;
    }
    if (!get(s, 'dfm_show_gift')) {
      css += `[aria-label="Send a gift"], [aria-label="Give a Gift"], [class*="buttons_"] > *:has([aria-label="Send a gift"]), [class*="buttons_"] > *:has([aria-label="Give a Gift"]) { display: none !important; }`;
    }
    if (!get(s, 'dfm_show_apps')) {
      css += `[aria-label="Apps"], [class*="buttons_"] > *:has([aria-label="Apps"]) { display: none !important; }`;
    }
    if (!get(s, 'dfm_show_emoji')) {
      css += `[aria-label="Add Emoji"], [class*="buttons_"] > *:has([aria-label="Add Emoji"]) { display: none !important; }`;
    }

    // Hide the "More Active Threads" hover popout on channels
    css += `[class*="popover_"][class*="popout_"] { display: none !important; }`;
  }

  // ── Drawer overlay (full-width channel panel) ────────────────────
  // Always present; activated by body[data-dfm-drawer].
  // Overrides sidebar-hide CSS so the panel always appears when opened.
  css += `
    #${BACKDROP_ID} {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 9997;
      background: rgba(0,0,0,.5);
    }
    body[data-dfm-drawer] #${BACKDROP_ID} {
      display: block;
    }
    /* Our injected buttons: always white */
    #${DRAWER_ID}, #${CLOSE_ID} { color: #fff !important; }
    /* Close button: hidden by default, shown in drawer; pushed to far right */
    #${CLOSE_ID} { display: none !important; margin-left: auto; }
    body[data-dfm-drawer] #${CLOSE_ID} { display: flex !important; }
    body[data-dfm-drawer] div[class*="sidebar_"],
    body[data-dfm-drawer] div[class*="sidebarList"] {
      display: flex !important;
      position: fixed !important;
      top: var(--dfm-drawer-top, 0px) !important;
      left: 0 !important;
      width: 100vw !important;
      min-width: 100vw !important;
      height: calc(100vh - var(--dfm-drawer-top, 0px)) !important;
      max-height: calc(100vh - var(--dfm-drawer-top, 0px)) !important;
      z-index: 9998 !important;
      overflow-y: auto !important;
      opacity: 1 !important;
      transition: none !important;
    }
    body[data-dfm-drawer] #${BACKDROP_ID} {
      top: var(--dfm-drawer-top, 0px) !important;
    }
    /* Keep Discord's title bar above the drawer overlay */
    body[data-dfm-drawer] [class*="bar_"] {
      position: relative !important;
      z-index: 99999 !important;
    }
    /* In drawer mode: stretch all popups/menus to full width so X-position doesn't matter */
    body[data-dfm-drawer] [class*="layerContainer_"] {
      z-index: 99999 !important;
      position: fixed !important;
      left: 0 !important;
      width: 100vw !important;
    }
    body[data-dfm-drawer] [class*="layerContainer_"] > * {
      left: 0 !important;
      width: 100vw !important;
    }
    body[data-dfm-drawer] [class*="layerContainer_"] [class*="menu_"],
    body[data-dfm-drawer] [class*="layerContainer_"] [class*="popout_"],
    body[data-dfm-drawer] [class*="layerContainer_"] [class*="contextMenu_"] {
      width: auto !important;
      max-width: none !important;
      min-width: 0 !important;
      left: 0 !important;
      right: 8px !important;
      border-radius: 0 !important;
      padding-left: 0 !important;
      padding-right: 0 !important;
    }
    /* Restore Discord's native menu item layout — icons on the left */
    body[data-dfm-drawer] [class*="layerContainer_"] [role="menuitem"],
    body[data-dfm-drawer] [class*="layerContainer_"] [role="menuitemcheckbox"] {
      padding: 8px 16px !important;
      box-sizing: border-box !important;
    }
    /* Separators span full width */
    body[data-dfm-drawer] [class*="layerContainer_"] [role="separator"] {
      margin: 4px 0 !important;
    }
    /* Allow the window to be resized narrower than Discord's default min-width */
    #app-mount, [class*="appMount_"] {
      min-width: 0 !important;
    }
    /* Ensure our title-bar toggle is not draggable (applied via stylesheet to
       avoid triggering a synchronous Electron IPC from a JS style assignment) */
    #${TOPBAR_TOGGLE_ID} {
      -webkit-app-region: no-drag;
    }
    /* Discord-style tooltip */
    #dfm-tooltip {
      position: fixed;
      z-index: 999999;
      pointer-events: none;
      background: #111214;
      color: #dbdee1;
      font-size: 14px;
      font-weight: 500;
      font-family: "gg sans","Noto Sans","Helvetica Neue",Helvetica,Arial,sans-serif;
      line-height: 1;
      padding: 8px 12px;
      border-radius: 5px;
      white-space: nowrap;
      box-shadow: 0 4px 8px rgba(0,0,0,.4);
      opacity: 0;
      transition: opacity 0.1s ease;
    }
    #dfm-tooltip.dfm-tooltip-visible { opacity: 1; }
    #dfm-tooltip::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border: 5px solid transparent;
      border-top-color: #111214;
    }
  `;

  return css;
}

function applyStyles() {
  let tag = document.getElementById(STYLE_ID);
  if (!tag) {
    tag = document.createElement('style');
    tag.id = STYLE_ID;
    document.body.appendChild(tag);
  }
  tag.innerHTML = buildCSS(state);
}

// ── SVG icons ────────────────────────────────────────────────────

const SVG_HAMBURGER = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:block">
  <path d="M3 6a1 1 0 0 1 1-1h16a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1ZM3 12a1 1 0 0 1 1-1h16a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1ZM4 17a1 1 0 1 0 0 2h16a1 1 0 1 0 0-2H4Z"/>
</svg>`;

const SVG_CLOSE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" style="display:block">
  <path d="M18 6L6 18M6 6l12 12"/>
</svg>`;

const SVG_DEV = `<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block">
  <polyline points="7 7 2 12 7 17"/>
  <line x1="10.5" y1="19" x2="13.5" y2="5"/>
  <polyline points="17 7 22 12 17 17"/>
</svg>`;

// ── Icon button factory ──────────────────────────────────────────

function makeIconBtn(id, svg, title, onMouseLeave) {
  const btn = document.createElement('button');
  btn.id = id;
  btn.innerHTML = svg;
  btn.title = title;
  btn.style.cssText = `
    background: none;
    border: none;
    cursor: pointer;
    color: ${DS.interactiveNormal};
    padding: 4px;
    border-radius: ${DS.radius};
    display: flex;
    align-items: center;
    justify-content: center;
    align-self: center;
    flex-shrink: 0;
    line-height: 0;
    transition: color .15s ease, background .15s ease;
    width: 28px;
    height: 28px;
    box-sizing: border-box;
  `;
  btn.addEventListener('mouseenter', () => {
    btn.style.color      = DS.interactiveHover;
    btn.style.background = DS.bgModifierHover;
  });
  btn.addEventListener('mouseleave', () => {
    if (onMouseLeave) onMouseLeave(btn);
    else {
      btn.style.color      = DS.interactiveNormal;
      btn.style.background = 'none';
    }
  });
  return btn;
}

// ── Discord-style tooltip ────────────────────────────────────────

let _tooltipTimer = null;

function showTooltip(anchorEl, text) {
  let tip = document.getElementById('dfm-tooltip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'dfm-tooltip';
    document.body.appendChild(tip);
  }
  tip.textContent = text;
  tip.classList.remove('dfm-tooltip-visible');

  const rect = anchorEl.getBoundingClientRect();
  // Position above the element, centred
  tip.style.left = '0px'; // measure at left:0 first
  tip.style.top  = '0px';
  const tipW = tip.offsetWidth;
  const tipH = tip.offsetHeight;
  const gap  = 8; // px between element top and tooltip bottom
  tip.style.left = Math.round(rect.left + rect.width / 2 - tipW / 2) + 'px';
  tip.style.top  = Math.round(rect.top - tipH - gap) + 'px';

  clearTimeout(_tooltipTimer);
  // Small delay before showing matches Discord's behaviour
  _tooltipTimer = setTimeout(() => tip.classList.add('dfm-tooltip-visible'), 200);
}

function hideTooltip() {
  clearTimeout(_tooltipTimer);
  const tip = document.getElementById('dfm-tooltip');
  if (tip) tip.classList.remove('dfm-tooltip-visible');
}

// ── Title bar toggle state ───────────────────────────────────────

function applyTopBarState(el) {
  const on = get(state, 'dfm_dev_mode');
  const knob = el.querySelector('.dfm-toggle-knob');
  if (!knob) return;
  knob.style.background = on ? '#3ba55c' : '#ed4245';
  knob.style.left       = on ? '16px'   : '2px';
}

function updateToggleStates() {
  const tbtn = document.getElementById(TOPBAR_TOGGLE_ID);
  if (tbtn) applyTopBarState(tbtn);
}

function getGuildHeader() {
  // The guild header is a <header> element inside the channel sidebar.
  // Walk up from a known inner element rather than using direct-child selectors.
  return (
    document.querySelector('[class*="headerContent_"]')?.closest('header') ||
    document.querySelector('[class*="inviteButton_"]')?.closest('header')   ||
    document.querySelector('[class*="sidebar_"] header')                    ||
    document.querySelector('[class*="sidebarList"] header')
  );
}

function getChatHeader() {
  // The row that shows the channel name (#channel-name) + toolbar
  return document.querySelector('[class*="upperContainer_"]');
}

function injectTopBarToggle() {
  if (_destroyed) return;
  if (document.getElementById(TOPBAR_TOGGLE_ID)) return;
  const bar = document.querySelector('[class*="bar_"]');
  if (!bar) return;
  const trailing = bar.querySelector('[class*="trailing_"]');
  if (!trailing) return;

  // Note: -webkit-app-region is applied via the injected stylesheet (not inline)
  // to avoid triggering a synchronous Electron IPC that can throw on context invalidation.
  const wrapper = document.createElement('div');
  wrapper.id = TOPBAR_TOGGLE_ID;
  wrapper.style.cssText = `
    display: flex; align-items: center;
    padding: 2px 5px 2px 10px;
    border-radius: 4px; cursor: pointer;
    position: relative; z-index: 1;
  `;

  const track = document.createElement('div');
  track.style.cssText = `
    position: relative; width: 32px; height: 18px;
    border-radius: 9px; background: #36383d;
    flex-shrink: 0; pointer-events: none;
  `;
  const knob = document.createElement('div');
  knob.className = 'dfm-toggle-knob';
  knob.innerHTML = SVG_DEV;
  knob.style.cssText = `
    position: absolute; top: 2px; width: 14px; height: 14px;
    border-radius: 50%; display: flex; align-items: center;
    justify-content: center; color: white; pointer-events: none;
    transition: left 0.2s ease, background 0.2s ease;
  `;
  track.appendChild(knob);
  wrapper.appendChild(track);
  applyTopBarState(wrapper);

  wrapper.addEventListener('mouseenter', () => showTooltip(wrapper, 'Mini Mode'));
  wrapper.addEventListener('mouseleave', hideTooltip);
  wrapper.addEventListener('click', () => {
    try {
      if (_destroyed) return;
      hideTooltip();
      const newVal = !get(state, 'dfm_dev_mode');
      state.dfm_dev_mode = newVal;  // update immediately — no race on rapid clicks
      if (!newVal) closeDrawer();   // close drawer when mini mode is deactivated
      applyStyles();
      updateToggleStates();
      safeStorageSet({ dfm_dev_mode: newVal });
    } catch (e) { if (_isContextDead(e)) _destroyed = true; }
  });

  trailing.appendChild(wrapper);
}

// ── Drawer button (full-width channel panel) ─────────────────────
// Injected as a sibling AFTER the toolbar so it survives toolbar hide.

function _onEsc(e) { if (e.key === 'Escape') closeDrawer(); }

function _onSidebarClick(e) {
  // Close the drawer when the user clicks the already-active channel
  const link = e.target.closest('a[aria-current="page"]');
  if (link && document.body.hasAttribute('data-dfm-drawer')) closeDrawer();
}

function _drawerTop() {
  // Anchor the drawer below the Discord title bar by measuring the bar's bottom.
  // Using the bar directly is more reliable than the sidebar's top, which can
  // briefly read as 0 if the sidebar is already in a fixed/modified state.
  const bar = document.querySelector('[class*="bar_"]');
  return bar ? Math.round(bar.getBoundingClientRect().bottom) : 32;
}

function openDrawer() {
  document.documentElement.style.setProperty('--dfm-drawer-top', _drawerTop() + 'px');
  document.body.setAttribute('data-dfm-drawer', 'true');
  const btn = document.getElementById(DRAWER_ID);
  if (btn) { btn.style.color = DS.interactiveActive; btn.style.background = DS.bgModifierSelected; }
  document.addEventListener('keydown', _onEsc);
  document.addEventListener('click', _onSidebarClick, true);
}

function closeDrawer() {
  // Suppress sidebar transition so close is instant, not animated
  document.querySelectorAll('div[class*="sidebar_"],div[class*="sidebarList"]')
    .forEach(el => el.style.setProperty('transition', 'none', 'important'));
  document.body.removeAttribute('data-dfm-drawer');
  document.documentElement.style.removeProperty('--dfm-drawer-top');
  // Re-enable transitions after layout settles (two frames = avoids flash)
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelectorAll('div[class*="sidebar_"],div[class*="sidebarList"]')
      .forEach(el => el.style.removeProperty('transition'));
  }));
  const btn = document.getElementById(DRAWER_ID);
  if (btn) { btn.style.color = DS.interactiveNormal; btn.style.background = 'none'; }
  document.removeEventListener('keydown', _onEsc);
  document.removeEventListener('click', _onSidebarClick, true);
}

function injectDrawerBtn() {
  if (document.getElementById(DRAWER_ID)) return;

  // Backdrop (click outside to close)
  if (!document.getElementById(BACKDROP_ID)) {
    const backdrop = document.createElement('div');
    backdrop.id = BACKDROP_ID;
    backdrop.addEventListener('click', closeDrawer);
    document.body.appendChild(backdrop);
  }

  // × close button — injected into guild header, right of invite button
  if (!document.getElementById(CLOSE_ID)) {
    const header = getGuildHeader();
    if (header) {
      const closeBtn = makeIconBtn(CLOSE_ID, SVG_CLOSE, 'Close channel browser');
      closeBtn.addEventListener('click', closeDrawer);
      // Append to headerContent so it sits at the far right of the guild header row
      const hc = header.querySelector('[class*="headerContent_"]') || header;
      hc.appendChild(closeBtn);
    }
  }

  // Inject into the chat header row (channel name row) — always visible,
  // not inside the sidebar so it survives sidebar hide/show.
  const chatHeader = getChatHeader();
  if (!chatHeader) return;

  const btn = makeIconBtn(DRAWER_ID, SVG_HAMBURGER, 'Browse channels');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    document.body.hasAttribute('data-dfm-drawer') ? closeDrawer() : openDrawer();
  });

  // Append after the toolbar so it sits at the far right of the channel row
  chatHeader.appendChild(btn);
}

// ── DOM injection ────────────────────────────────────────────────

function injectDOM() {
  injectTopBarToggle();
  injectDrawerBtn();
}

// ── Keep injected DOM alive through Discord SPA re-renders ───────

let _domTimer = null;
function scheduleDOMInject(delay = 400) {
  if (_destroyed) return;
  clearTimeout(_domTimer);
  _domTimer = setTimeout(() => {
    if (_destroyed) return;
    try { injectDOM(); }
    catch (_) { /* transient DOM error — don't permanently brick */ }
  }, delay);
}

let _lastPath = window.location.pathname;

// Wrap the entire observer body — when Chrome tears down the isolated world on
// extension reload, even innocent DOM calls throw "Extension context invalidated".
const _observer = new MutationObserver(() => {
  try {
    if (_destroyed) { _observer.disconnect(); return; }
    const path = window.location.pathname;
    if (path !== _lastPath) {
      _lastPath = path;
      closeDrawer();
      scheduleDOMInject(600);
      return;
    }
    if (!document.getElementById(TOPBAR_TOGGLE_ID) || !document.getElementById(DRAWER_ID) || !document.getElementById(CLOSE_ID)) {
      scheduleDOMInject(150);
    }
    // Do NOT call scheduleButtonVisibility here — our own inline style changes
    // trigger mutations, creating a feedback loop that fights Discord's React.
  } catch (e) {
    if (_isContextDead(e)) _destroyed = true;
    try { _observer.disconnect(); } catch (__) {}
  }
});

// ── Init ─────────────────────────────────────────────────────────

function init() {
  chrome.storage.local.get(STORAGE_KEYS, (result) => {
    try {
      if (_destroyed || chrome.runtime.lastError) return;
      state = { ...DEFAULTS, ...result };
      applyStyles();
      scheduleDOMInject();
    } catch (e) { if (_isContextDead(e)) _destroyed = true; }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (_destroyed || area !== 'local') return;
    let changed = false;
    try {
      Object.entries(changes).forEach(([key, { newValue }]) => {
        if (STORAGE_KEYS.includes(key)) { state[key] = newValue; changed = true; }
      });
    } catch (e) {
      // Chrome context invalidated — stop all future API calls
      if (e && e.message && e.message.includes('invalidated')) _destroyed = true;
      return;
    }
    if (!changed) return;
    // Close the drawer when mini mode is deactivated via the popup
    try { if ('dfm_dev_mode' in changes && !state.dfm_dev_mode) closeDrawer(); } catch (_) {}
    // DOM operations: errors here are transient — don't permanently brick the listener
    try { applyStyles(); } catch (_) {}
    try { if ('dfm_dev_mode' in changes) updateToggleStates(); } catch (_) {}
  });

  _observer.observe(document.body, { childList: true, subtree: true });

  // Detect true extension context death via port disconnect.
  // IMPORTANT: In MV3, the service worker also sleeps after ~30s of inactivity,
  // which disconnects the port — but the content script context is still alive.
  // We must NOT set _destroyed on a sleep disconnect, only on true invalidation.
  // chrome.runtime.id is accessible as long as the context is alive; it throws
  // (or is undefined) only when the context is truly gone.
  try {
    const _port = chrome.runtime.connect({ name: 'keepalive' });
    _port.onDisconnect.addListener(() => {
      let contextDead = false;
      try { contextDead = !chrome.runtime.id; }
      catch (_) { contextDead = true; }
      if (contextDead) {
        _destroyed = true;
        clearTimeout(_domTimer);
        try { _observer.disconnect(); } catch (_) {}
      }
      // If context is still alive (service worker just slept), do nothing —
      // storage listeners and DOM access remain fully functional.
    });
  } catch (_) { _destroyed = true; }

}

// ── Wait for Discord SPA to mount ────────────────────────────────

function waitForDiscord() {
  if (document.body) init();
  else setTimeout(waitForDiscord, 100);
}

waitForDiscord();
