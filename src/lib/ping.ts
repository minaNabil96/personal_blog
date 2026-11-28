/**
 * Keeps the browser's connection to this site warm.
 *
 * Browsers hold HTTP/2 connections open and reuse them for later navigations
 * and POSTs. When the network or the edge silently drops an idle connection,
 * Chrome keeps sending on it: GETs are retried transparently (costing 6-15s of
 * TCP retransmission), but a POST is not retried, so it either hangs or fails
 * with "Failed to fetch" - observed when saving a post whose data had already
 * been written.
 *
 * Requesting a cached static file through the same origin is cheap (it never
 * reaches a function) and forces Chrome to notice a dead connection before the
 * user needs it.
 */
export function ping(): Promise<void> {
  return fetch(`/ping.txt?t=${Date.now()}`, { cache: 'no-store', credentials: 'omit' })
    .then(() => undefined)
    .catch(() => undefined)
}
