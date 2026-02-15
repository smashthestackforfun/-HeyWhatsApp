const btn = document.getElementById('grant-btn');
const statusEl = document.getElementById('status')!;

btn?.addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());

    statusEl.textContent = 'Microphone access granted! You can close this tab.';
    statusEl.className = 'status success';

    chrome.runtime.sendMessage({ type: 'MIC_PERMISSION_GRANTED' });

    setTimeout(() => window.close(), 2000);
  } catch {
    statusEl.textContent = 'Permission denied. Please allow microphone access and try again.';
    statusEl.className = 'status error';
  }
});
