/**
 * Shared scroll synchronization lock for editor ↔ preview.
 *
 * Both MarkdownEditor and MarkdownPreview import this module-level flag
 * so they can coordinate and prevent infinite scroll loops.
 */

/** True while a scroll-sync pass is in flight */
let _isSyncing = false;

/** Target scroll position for smooth lerp animation */
let _lerpTarget = 0;
let _lerpActive = false;
let _lerpElement: HTMLElement | null = null;
let _lerpRafId: number | null = null;
let _safetyTimeoutId: ReturnType<typeof setTimeout> | null = null;

export function isSyncing(): boolean {
  return _isSyncing;
}

export function setSyncing(val: boolean): void {
  _isSyncing = val;
}

/**
 * Cancel any in-progress lerp animation and safety timeout.
 */
function cancelLerp() {
  if (_lerpRafId !== null) {
    cancelAnimationFrame(_lerpRafId);
    _lerpRafId = null;
  }
  _lerpActive = false;
  if (_safetyTimeoutId !== null) {
    clearTimeout(_safetyTimeoutId);
    _safetyTimeoutId = null;
  }
}

/**
 * Smoothly animate an element's scrollTop to a target using linear interpolation.
 * This prevents jumpy scroll behavior.
 */
function lerpScroll() {
  if (!_lerpElement || !_lerpActive) return;

  const current = _lerpElement.scrollTop;
  const diff = _lerpTarget - current;

  // If close enough or difference is negligible, snap to target
  if (Math.abs(diff) < 1) {
    _lerpElement.scrollTop = _lerpTarget;
    _lerpActive = false;
    // Release sync lock after animation completes
    _safetyTimeoutId = setTimeout(() => { _isSyncing = false; }, 30);
    return;
  }

  // Ease-out interpolation factor (0.15 gives smooth deceleration)
  const factor = 0.15;
  _lerpElement.scrollTop = current + diff * factor;

  _lerpRafId = requestAnimationFrame(lerpScroll);
}

/**
 * Request a smooth scroll sync from source to target element.
 * Uses lerp animation instead of instant scroll for a much smoother experience.
 *
 * Always cancels any in-progress sync and starts fresh — this ensures
 * rapid scrolling on the editor side isn't silently dropped.
 */
export function requestSmoothSync(
  sourceEl: HTMLElement,
  targetEl: HTMLElement,
  _direction: 'editor-to-preview' | 'preview-to-editor'
) {
  // Always cancel previous animation and safety timeout
  cancelLerp();
  setSyncing(true);

  // Calculate scroll percentage from source
  const maxScrollSource = sourceEl.scrollHeight - sourceEl.clientHeight;
  const scrollPercent = maxScrollSource > 0
    ? sourceEl.scrollTop / maxScrollSource
    : 0;

  const maxScrollTarget = targetEl.scrollHeight - targetEl.clientHeight;
  const targetScroll = scrollPercent * maxScrollTarget;

  // Clamp to valid range
  _lerpTarget = Math.max(0, Math.min(targetScroll, maxScrollTarget));
  _lerpElement = targetEl;
  _lerpActive = true;

  // Start animation
  _lerpRafId = requestAnimationFrame(lerpScroll);

  // Safety timeout: release lock after 500ms regardless
  _safetyTimeoutId = setTimeout(() => {
    cancelLerp();
    _isSyncing = false;
  }, 500);
}

/**
 * Schedule `callback` and then clear the sync lock after a safe delay.
 *
 * Uses setTimeout instead of requestAnimationFrame to ensure the flag
 * stays true until AFTER the browser fires the programmatic scroll event
 * on the target element. rAF fires too early — before the async scroll
 * event handler runs — which causes the feedback loop.
 *
 * @deprecated Use requestSmoothSync for better scrolling experience
 */
export function requestSyncFrame(callback: () => void): void {
  setTimeout(() => {
    callback();
    _isSyncing = false;
  }, 60);
}
