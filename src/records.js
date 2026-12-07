// Records that outlast any one campaign: feats earned, finished campaigns, every
// template ever unlocked (Endless mode's roster) and the best Endless runs.
// Kept apart from the campaign save, so starting over or resetting never erases them.

const KEY = 'mayaksetra.records.v1';
const EMPTY = { feats: {}, campaigns: [], templates: [], endlessUnlocked: false, endlessBest: {} };

export function loadRecords() {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...EMPTY };
  }
}

export function updateRecords(fn) {
  const next = fn(loadRecords());
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: records last for this visit */
  }
  return next;
}

// Adds feats not earned before; returns the ids that are new.
export function earnFeats(ids) {
  const have = loadRecords().feats;
  const fresh = [...new Set(ids)].filter((id) => !have[id]);
  if (fresh.length) {
    const at = new Date().toISOString();
    updateRecords((r) => ({ ...r, feats: { ...r.feats, ...Object.fromEntries(fresh.map((id) => [id, at])) } }));
  }
  return fresh;
}

// Keeps the records in step with a campaign: its templates, and Endless unlocks once Act 1 is done.
export function syncCampaign(c) {
  if (!c || c.mode === 'endless') return;
  const r = loadRecords();
  const templates = [...new Set([...r.templates, ...Object.keys(c.roster)])];
  const unlocked = r.endlessUnlocked || (c.act ?? 1) > 1 || (c.act === 1 && c.actComplete);
  if (templates.length !== r.templates.length || unlocked !== r.endlessUnlocked) updateRecords((x) => ({ ...x, templates, endlessUnlocked: unlocked }));
}
