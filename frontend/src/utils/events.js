export const DATA_CHANGED_EVENT = 'reliefsync:data-changed';

/** Tell the app that data changed, so counters (sidebar badges, alerts) and cached lookup lists reload now. */
export function notifyDataChanged() {
  window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT));
}
