// What the player has already been taught: whether they finished the training,
// and which one-time tips they've seen. Stored in the browser, apart from the save,
// so resetting a campaign doesn't repeat them.

const KEY = 'mayaksetra.tips.v1';

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return { trained: Boolean(v?.trained), seen: Array.isArray(v?.seen) ? v.seen : [] };
  } catch {
    return { trained: false, seen: [] };
  }
}

let current = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable: lasts for this visit */
  }
}

export const hasTrained = () => current.trained;
export const tipSeen = (id) => current.seen.includes(id);

export function markTrained() {
  current = { ...current, trained: true };
  save();
}

export function markTipSeen(id) {
  if (tipSeen(id)) return;
  current = { ...current, seen: [...current.seen, id] };
  save();
}

export function resetTips() {
  current = { ...current, seen: [] };
  save();
}
