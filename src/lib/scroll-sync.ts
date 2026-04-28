/**
 * Shared scroll synchronization lock for editor ↔ preview.
 *
 * Both MarkdownEditor and MarkdownPreview import this module-level flag
 * so they can coordinate and prevent infinite scroll loops.
 *
 * Key design:
 * - A single `_isSyncing` boolean flag prevents feedback loops
 * - `_syncSource` tracks WHICH side initiated the sync, so only that
 *   direction's programmatic scroll is allowed through
 * - The lock stays held for the ENTIRE lerp animation + a cooldown period
 *   after completion, to prevent any residual scroll events from re-triggering
 */

/** True while a scroll-sync pass is in flight */
let _isSyncing = false;

/** Which side initiated the current sync (used for direction filtering) */
type SyncDirection = 'editor-to-preview' | 'preview-to-editor';
let _syncSource: SyncDirection | null = null;

/** Target scroll position for smooth lerp animation */
let _lerpTarget = 0;
let _lerpActive = false;
let _lerpElement: HTMLElement | null = null;
let _lerpRafId: number | null = null;
let _cooldownTimerId: ReturnType<typeof setTimeout> | null = null;

export function isSyncing(): boolean {
  return _isSyncing;
}

export function setSyncing(val: boolean): void {
  _isSyncing = val;
  if (!val) {
    _syncSource = null;
  }
}

/**
 * Returns true if the current sync was initiated by the given direction.
 * This is used to allow programmatic scrolls from the sync source while
 * blocking scrolls from the target side.
 */
export function isSyncSource(direction: SyncDirection): boolean {
  return _isSyncing && _syncSource === direction;
}

/**
 * Cancel any in-progress lerp animation and cooldown timer.
 */
function cancelLerp() {
  if (_lerpRafId !== null) {
    cancelAnimationFrame(_lerpRafId);
    _lerpRafId = null;
  }
  _lerpActive = false;
  if (_cooldownTimerId !== null) {
    clearTimeout(_cooldownTimerId);
    _cooldownTimerId = null;
  }
}

/**
 * Linearly interpolate an element's scrollTop toward the target.
 * The lock (_isSyncing) stays held until after a cooldown period
 * following animation completion.
 */
function lerpScroll() {
  if (!_lerpElement || !_lerpActive) return;

  const current = _lerpElement.scrollTop;
  const diff = _lerpTarget - current;

  // Snap to target when close enough
  if (Math.abs(diff) < 0.5) {
    _lerpElement.scrollTop = _lerpTarget;
    _lerpActive = false;
    _lerpRafId = null;

    // Keep the lock held for a cooldown period after animation completes.
    // This prevents any residual scroll events (browser momentum, layout shifts)
    // from re-triggering a sync loop.
    _cooldownTimerId = setTimeout(() => {
      _isSyncing = false;
      _syncSource = null;
      _cooldownTimerId = null;
    }, 150);

    return;
  }

  // Ease-out factor: lower = smoother but slower
  const factor = 0.2;
  _lerpElement.scrollTop = current + diff * factor;

  _lerpRafId = requestAnimationFrame(lerpScroll);
}

/**
 * Request a smooth scroll sync from source to target element.
 * Uses lerp animation instead of instant scroll for a much smoother experience.
 *
 * Always cancels any in-progress sync and starts fresh — this ensures
 * rapid scrolling on the source side isn't silently dropped.
 */
export function requestSmoothSync(
  sourceEl: HTMLElement,
  targetEl: HTMLElement,
  direction: 'editor-to-preview' | 'preview-to-editor'
) {
  // Always cancel previous animation and cooldown
  cancelLerp();
  _isSyncing = true;
  _syncSource = direction;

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

  // Safety timeout: release lock after 800ms regardless
  _cooldownTimerId = setTimeout(() => {
    cancelLerp();
    _isSyncing = false;
    _syncSource = null;
  }, 800);
}
