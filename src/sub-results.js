/**
 * Valid statuses for a sub-result.
 * Only reportable statuses are included — unchanged/skipped operations
 * do not push sub-results.
 * @readonly
 * @enum {string}
 */
export const SubResultStatus = Object.freeze({
  CHANGED: 'changed',
  PENDING: 'pending',
  WARNING: 'warning'
});

/**
 * Derive a sub-result status from a sync helper's reported syncStatus.
 * `pr-up-to-date` means an open sync PR already has the latest content — nothing
 * was actioned this run, so it's reported as PENDING (just needs merging) rather
 * than CHANGED. All other non-'unchanged' sync statuses represent real actions
 * (commits pushed, PRs created/updated, stale PRs closed) and remain CHANGED.
 * @param {string|undefined} syncStatus - Sync helper status (e.g. 'pr-up-to-date', 'created')
 * @returns {string} SubResultStatus.PENDING or SubResultStatus.CHANGED
 */
export function statusForSync(syncStatus) {
  return syncStatus === 'pr-up-to-date' ? SubResultStatus.PENDING : SubResultStatus.CHANGED;
}

/**
 * Create a normalized sub-result for a single feature operation.
 * @param {string} kind - Feature identifier (e.g., 'settings', 'topics', 'code-scanning')
 * @param {string} status - One of SubResultStatus values
 * @param {string} message - Human-readable detail for logging
 * @param {{ syncStatus?: string, prNumber?: number, prUrl?: string }} [extra] - Optional sync metadata
 * @returns {{ kind: string, status: string, message: string, syncStatus?: string, prNumber?: number, prUrl?: string }}
 */
export function createSubResult(kind, status, message, extra) {
  const sub = { kind, status, message };
  if (extra?.syncStatus) sub.syncStatus = extra.syncStatus;
  if (extra?.prNumber) sub.prNumber = extra.prNumber;
  if (extra?.prUrl) sub.prUrl = extra.prUrl;
  return sub;
}
