/** Tiny event bridge: the hero route bar pre-fills the quote form further down the page. */
export type QuotePrefill = { pickup?: string; delivery?: string };

const EVENT = "nordstar:prefill";

export function sendPrefill(detail: QuotePrefill) {
  window.dispatchEvent(new CustomEvent<QuotePrefill>(EVENT, { detail }));
}

export function onPrefill(handler: (detail: QuotePrefill) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<QuotePrefill>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
