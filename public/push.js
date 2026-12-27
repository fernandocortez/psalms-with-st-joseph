(function () {
  const panel = document.getElementById('push-panel');
  if (!panel) return;

  const statusEl = document.getElementById('push-status');
  const iosGuideEl = document.getElementById('ios-install-guide');
  const enableBtn = document.getElementById('btn-enable-push');
  const disableBtn = document.getElementById('btn-disable-push');
  const testBtn = document.getElementById('btn-test-push');
  const tzInput = document.getElementById('timezone-input');

  const vapidPublicKey = panel.dataset.vapidPublicKey || '';
  const deviceTz = panel.dataset.deviceTimezone || 'UTC';
  const msgUnsupported = panel.dataset.msgUnsupported || '';
  const msgBlocked = panel.dataset.msgBlocked || '';
  const msgDisabled = panel.dataset.msgDisabled || '';
  const msgEnabled = panel.dataset.msgEnabled || '';

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const output = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) {
      output[i] = raw.charCodeAt(i);
    }
    return output;
  }

  function isIosDevice() {
    return (
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
  }

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  async function syncDetectedTimezone() {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!detected || deviceTz !== 'UTC' || detected === 'UTC') return;

      const res = await fetch('/api/device/timezone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ timezone: detected }),
      });

      if (res.ok && tzInput) {
        tzInput.value = detected;
      }
    } catch {
      // Ignore timezone sync errors; user can still set it manually.
    }
  }

  function showEnabledState() {
    statusEl.textContent = msgEnabled;
    enableBtn.hidden = true;
    disableBtn.hidden = false;
    testBtn.hidden = false;
  }

  function showDisabledState() {
    statusEl.textContent = msgDisabled;
    enableBtn.hidden = false;
    disableBtn.hidden = true;
    testBtn.hidden = true;
  }

  async function init() {
    await syncDetectedTimezone();

    if (isIosDevice() && !isStandaloneMode()) {
      statusEl.textContent = '';
      iosGuideEl.hidden = false;
      return;
    }

    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      statusEl.textContent = msgUnsupported;
      return;
    }

    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;

    if (Notification.permission === 'denied') {
      statusEl.textContent = msgBlocked;
      return;
    }

    const existingSub = await registration.pushManager.getSubscription();
    if (existingSub) {
      // Re-link original device cookie if browser cookies were cleared.
      const syncRes = await fetch('/api/push/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(existingSub.toJSON()),
      });
      if (syncRes.ok) {
        const data = await syncRes.json();
        if (data.relinked) {
          window.location.reload();
          return;
        }
      }
      showEnabledState();
    } else {
      showDisabledState();
    }

    enableBtn.addEventListener('click', async () => {
      if (!vapidPublicKey) {
        statusEl.textContent = 'Missing VAPID_PUBLIC_KEY on server.';
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        statusEl.textContent = permission === 'denied' ? msgBlocked : msgDisabled;
        return;
      }

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const payload = sub.toJSON();
      payload.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        showEnabledState();
      }
    });

    disableBtn.addEventListener('click', async () => {
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
      }
      await fetch('/api/push/subscribe', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      showDisabledState();
    });
  }

  init().catch((err) => {
    statusEl.textContent = String(err);
  });
})();
