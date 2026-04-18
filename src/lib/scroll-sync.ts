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
 * Schedule `callback` and then clear the sync lock after a safe delay.
 *
 * Uses setTimeout instead of requestAnimationFrame to ensure the flag
 * stays true until AFTER the browser fires the programmatic scroll event
 * on the target element. rAF fires too early — before the async scroll
 * event handler runs — which causes the feedback loop.
 */
export function requestSyncFrame(callback: () => void): void {
  setTimeout(() => {
    callback();
    _isSyncing = false;
  }, 60);
}
