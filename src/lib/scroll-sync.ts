/**
 * Scroll synchronization between editor ↔ preview.
 *
 * Design: instant proportional mapping + brief lock.
 *
 * When the user scrolls the editor, the preview jumps instantly to the
 * corresponding position (and vice-versa). A short lock (~50ms) prevents
 * the programmatic scroll event on the target from re-triggering a sync.
 *
 * No animation / lerp — animations create time windows where both panels
 * are moving simultaneously, causing irreconcilable feedback loops.
 */

let _locked = false;
let _timer: ReturnType<typeof setTimeout> | null = null;

/**
 * Whether a sync pass is currently in flight.
 * BOTH sides must check this before initiating a new sync.
 */
export function isSyncing(): boolean {
  return _locked;
}

/** @deprecated – kept for import compat, no-op */
export function setSyncing(_val: boolean): void {}

/** @deprecated – kept for import compat, always false */
export function isSyncSource(_direction: string): boolean {
  return false;
}

/**
 * Instantly scroll `targetEl` to match the proportional position of `sourceEl`.
 * Acquires a brief lock so the programmatic scroll on the target doesn't
 * trigger a reverse sync.
 */
export function syncScrollTo(
  sourceEl: HTMLElement,
  targetEl: HTMLElement
) {
  // Clear any pending unlock
  if (_timer !== null) {
    clearTimeout(_timer);
    _timer = null;
  }

  const sourceMax = sourceEl.scrollHeight - sourceEl.clientHeight;
  const targetMax = targetEl.scrollHeight - targetEl.clientHeight;

  if (sourceMax <= 0 || targetMax <= 0) return;

  const ratio = sourceEl.scrollTop / sourceMax;
  const targetTop = Math.round(ratio * targetMax);

  // Acquire lock BEFORE setting scrollTop so the scroll event
  // that fires synchronously (or in the next microtask) is suppressed.
  _locked = true;
  targetEl.scrollTo({ top: targetTop, behavior: "auto" });

  // Release lock after a short delay to absorb any deferred scroll events
  _timer = setTimeout(() => {
    _locked = false;
    _timer = null;
  }, 50);
}
