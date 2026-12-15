export const POSTHOG_KEY_ENV = 'NEXT_PUBLIC_POSTHOG_KEY';
export const POSTHOG_HOST_ENV = 'NEXT_PUBLIC_POSTHOG_HOST';

export const ANALYTICS_EVENTS = [
  'plan_started',
  'plan_completed',
  'part_swapped',
  'affiliate_click',
  'share',
] as const;

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

export type AnalyticsProperties = Record<string, string | number | boolean | null>;

export function analyticsConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);
}

function distinctId(): string {
  const storageKey = 'buildiq_anon_id';
  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem(storageKey, created);
    return created;
  } catch {
    return 'anonymous';
  }
}

/** No-op unless NEXT_PUBLIC_POSTHOG_KEY is set at build time. */
export function track(event: AnalyticsEvent, properties: AnalyticsProperties = {}): void {
  if (typeof window === 'undefined') return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;

  const host = (process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').replace(/\/$/, '');
  const body = JSON.stringify({
    api_key: key,
    event,
    distinct_id: distinctId(),
    properties: {
      ...properties,
      $lib: 'buildiq',
    },
  });

  void fetch(`${host}/capture/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {
    // Analytics must not break the planner.
  });
}
