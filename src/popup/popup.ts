const enabledCheckbox = document.getElementById('enabled') as HTMLInputElement;
const autoReadCheckbox = document.getElementById('auto-read') as HTMLInputElement;
const statusDot = document.getElementById('status-dot')!;
const statusText = document.getElementById('status-text')!;

// Load saved settings
chrome.storage.local.get(['enabled', 'autoRead'], (data) => {
  enabledCheckbox.checked = data.enabled !== false; // default true
  autoReadCheckbox.checked = data.autoRead === true; // default false
});

// Save settings on change
enabledCheckbox.addEventListener('change', () => {
  chrome.storage.local.set({ enabled: enabledCheckbox.checked });
  if (enabledCheckbox.checked) {
    chrome.runtime.sendMessage({ type: 'START_LISTENING' });
  } else {
    chrome.runtime.sendMessage({ type: 'STOP_LISTENING' });
  }
});

autoReadCheckbox.addEventListener('change', () => {
  chrome.storage.local.set({ autoRead: autoReadCheckbox.checked });
});

// Check if WhatsApp tab is open
chrome.tabs.query({ url: 'https://web.whatsapp.com/*' }, (tabs) => {
  if (tabs.length > 0) {
    statusDot.className = 'status-dot active';
    statusText.textContent = 'WhatsApp Web connected';
  } else {
    statusDot.className = 'status-dot inactive';
    statusText.textContent = 'Open web.whatsapp.com to start';
  }
});
