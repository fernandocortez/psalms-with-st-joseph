import { buildPushPayload, type PushSubscription, type VapidKeys } from '@block65/webcrypto-web-push';

export interface NotificationPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

export interface SendPushResult {
  ok: boolean;
  status: number;
  gone: boolean;
  /** Temporary failure worth trying again. */
  retry: boolean;
  error?: string;
}

export async function sendWebPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: NotificationPayload,
  vapid: VapidKeys,
): Promise<SendPushResult> {
  if (!vapid.publicKey || !vapid.privateKey || !vapid.subject) {
    return { ok: false, status: 500, gone: false, retry: true, error: 'Missing VAPID configuration' };
  }

  const pushSub: PushSubscription = {
    endpoint: subscription.endpoint,
    expirationTime: null,
    keys: {
      p256dh: subscription.p256dh,
      auth: subscription.auth,
    },
  };

  let request: Awaited<ReturnType<typeof buildPushPayload>>;
  try {
    request = await buildPushPayload(
      {
        data: {
          title: payload.title,
          body: payload.body,
          url: payload.url,
          tag: payload.tag,
        },
        options: {
          ttl: 3600,
          urgency: 'normal',
          topic: payload.tag,
        },
      },
      pushSub,
      vapid,
    );
  } catch (err) {
    // Malformed subscription keys: trying again cannot help.
    return { ok: false, status: 0, gone: false, retry: false, error: errorMessage(err) };
  }

  try {
    const res = await fetch(subscription.endpoint, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal: AbortSignal.timeout(10_000),
    });

    const gone = res.status === 404 || res.status === 410;
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const retry = res.status === 429 || res.status >= 500;
      return { ok: false, status: res.status, gone, retry, error: text || res.statusText };
    }

    return { ok: true, status: res.status, gone: false, retry: false };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      gone: false,
      retry: true,
      error: errorMessage(err),
    };
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
