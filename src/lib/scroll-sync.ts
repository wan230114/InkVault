/**
 * Shared scroll synchronization lock for editor ↔ preview.
 *
 * Both MarkdownEditor and MarkdownPreview import this module-level flag
 * so they can coordinate and prevent infinite scroll loops.
 */

/** True while a scroll-sync pass is in flight */
let _isSyncing = false;

export function isSyncing(): boolean {
  return _isSyncing;
}

export function setSyncing(val: boolean): void {
  _isSyncing = val;
}

/**
 * Schedule `callback` on the next animation frame and then clear the sync lock.
 * This is the canonical way to reset the flag after programmatic scrolling.
 */
export function requestSyncFrame(callback: () => void): void {
  requestAnimationFrame(() => {
    callback();
    _isSyncing = false;
  });
}
