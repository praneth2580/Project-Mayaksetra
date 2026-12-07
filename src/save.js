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

// Per-tab storage: it survives a reload but not closing the tab, so a reload drops
// the player back where they were while a fresh launch still opens on the title.
const RESUME_KEY = 'mayaksetra.resume';
const TRAINING_KEY = 'mayaksetra.training.v1';

function tabGet(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

function tabSet(key, value) {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: a reload just goes back to the title */
  }
}

// Where a reload should go: 'game' (continue the campaign), 'training', or null (the title).
export const resumePoint = () => tabGet(RESUME_KEY);
export const setResumePoint = (point) => tabSet(RESUME_KEY, point);

// The training in progress, { state, step, then }. It never touches the campaign save.
export const loadTraining = () => tabGet(TRAINING_KEY);
export const saveTraining = (training) => tabSet(TRAINING_KEY, training);

// Endless mode: the run (roster, ore, wave) and the screen it is on, kept apart from the campaign.
const ENDLESS_KEY = 'mayaksetra.endless.v1';
const ENDLESS_SESSION_KEY = 'mayaksetra.endless.session.v1';

function localGet(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function localSet(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export const loadEndless = () => localGet(ENDLESS_KEY);
export const saveEndless = (run) => localSet(ENDLESS_KEY, run);
export const hasEndlessRun = () => Boolean(loadEndless());
export const loadEndlessSession = () => localGet(ENDLESS_SESSION_KEY);
export const saveEndlessSession = (session) => localSet(ENDLESS_SESSION_KEY, session);
