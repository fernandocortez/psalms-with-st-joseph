// Minimal enhancement: registers the service worker and manages the push
// subscription. Everything else is server-rendered HTML + htmx.
(function () {
  const status = document.getElementById("push-status");
  const btn = document.getElementById("push-toggle");
  if (!btn) return;
  const t = (k) => btn.dataset[k] || "";
  const say = (k) => { if (status) status.textContent = t(k); };

  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!supported) {
    btn.disabled = true;
    const isIos = /iphone|ipad/i.test(navigator.userAgent);
    say(isIos ? "msgIos" : "msgUnsupported");
    return;
  }

  const b64uToBytes = (s) => {
    const p = "=".repeat((4 - (s.length % 4)) % 4);
    const raw = atob((s + p).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  };

  async function current() {
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    return { reg, sub: await reg.pushManager.getSubscription() };
  }

  async function refresh() {
    const { sub } = await current();
    btn.textContent = sub ? t("labelOff") : t("labelOn");
    btn.dataset.on = sub ? "1" : "";
    say(sub ? "msgOn" : "msgOff");
  }

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    try {
      const { reg, sub } = await current();
      if (sub) {
        await fetch("/api/unsubscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      } else {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") { say("msgDenied"); return; }
        const s = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64uToBytes(btn.dataset.key),
        });
        await fetch("/api/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ subscription: s.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
        });
      }
      await refresh();
    } catch (e) {
      say("msgError");
    } finally {
      btn.disabled = false;
    }
  });

  refresh();
})();
