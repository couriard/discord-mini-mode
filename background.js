/**
 * Discord Focus Mode - background.js (service worker)
 * On install/update: inject content script into any already-open Discord tabs
 * so the user doesn't need to manually refresh.
 */

// Accept keepalive ports from content scripts.
// When the extension reloads the port disconnects, letting the content script
// set _destroyed=true and tear down its observers before any callbacks fire.
chrome.runtime.onConnect.addListener(() => {});

// Show a farewell page when the user uninstalls the extension
chrome.runtime.setUninstallURL('https://chrome-extensions-dun.vercel.app/');

// Inject into existing Discord tabs when extension installs or updates
chrome.runtime.onInstalled.addListener((details) => {
  injectIntoDiscordTabs();

  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  } else if (details.reason === 'update') {
    chrome.tabs.create({ url: chrome.runtime.getURL('changelog.html') });
  }
});
chrome.runtime.onStartup.addListener(injectIntoDiscordTabs);

function injectIntoDiscordTabs() {
  chrome.tabs.query({ url: '*://discord.com/*' }, (tabs) => {
    tabs.forEach((tab) => {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      }).catch(() => {
        // Tab may not be injectable (e.g. discordapp.com login page) — ignore
      });

      chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['styles.css'],
      }).catch(() => {});
    });
  });
}
