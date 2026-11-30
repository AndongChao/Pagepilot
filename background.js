// PagePilot — background service worker
// Responsibilities:
//  1. Proxy calls to the Anthropic Messages API (avoids page CSP restrictions,
//     keeps the key out of page-accessible contexts).
//  2. Expose chrome.storage.session to content scripts (used to survive navigations).
//  3. Toolbar button toggles the floating panel.

// Let content scripts use session storage (for resuming tasks across page loads).
if (chrome.storage.session && chrome.storage.session.setAccessLevel) {
  chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });
}

const API_URL = 'https://api.anthropic.com/v1/messages';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'anthropic_call') {
    handleAnthropicCall(msg.body)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message ? err.message : err) }));
    return true; // async response
  }

  if (msg.type === 'open_options') {
    chrome.runtime.openOptionsPage();
    return false;
  }

  if (msg.type === 'get_tab_id') {
    sendResponse({ tabId: sender.tab ? sender.tab.id : null });
    return false;
  }
});

async function handleAnthropicCall(body) {
  const { apiKey, model, maxTokens } = await chrome.storage.sync.get({
    apiKey: '',
    model: 'claude-sonnet-4-6',
    maxTokens: 2000,
  });

  if (!apiKey) {
    throw new Error('No API key set. Open the PagePilot options page and paste your Anthropic API key.');
  }

  const payload = {
    model,
    max_tokens: Number(maxTokens) || 2000,
    ...body, // { system, messages, tools, tool_choice }
  };

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      // Required because requests from an extension context carry an Origin
      // header, which the API treats as a browser request.
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    const detail = data && data.error && data.error.message ? data.error.message : `HTTP ${res.status}`;
    throw new Error(detail);
  }
  return data;
}

// Toolbar button -> toggle the panel on the active tab.
chrome.action.onClicked.addListener((tab) => {
  if (tab && tab.id != null) {
    chrome.tabs.sendMessage(tab.id, { type: 'toggle_panel' }).catch(() => {
      /* content script not present on this page (e.g. chrome:// URLs) */
    });
  }
});
