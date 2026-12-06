// Browser storage for the campaign and for a mission in progress. Kept apart
// from the game code so the title screen can check for a save without loading it.

const SAVE_KEY = 'mayaksetra.campaign.v1';
const SESSION_KEY = 'mayaksetra.session.v1';

export function saveCampaign(c) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(c));
  } catch {
    /* storage unavailable: the campaign just isn't saved */
  }
}

export function loadCampaign() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    // Fill in fields added since older saves were written.
    const c = { strikes: 0, afgUpgrades: [], seenEnemies: [], memorial: [], conversationsRead: [], act: 1, actStart: 0, ...JSON.parse(raw) };
    for (const rec of Object.values(c.roster)) rec.upgrades = rec.upgrades ?? [];
    c.stats = { kills: 0, skills: {}, ...c.stats };
    return c;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable */
  }
}
