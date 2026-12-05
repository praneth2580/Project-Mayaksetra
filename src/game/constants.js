// Tuning values. Numbers marked (draft) in docs/ live here.
export const FIELD_RADIUS = 2;
export const AFG_MAX_HP = 4;
export const AFG_REBUILD_ACTIONS = 2; // Engineers count double
export const BUMP_DAMAGE = 1;

export const CORRUPTION_DRIFTED = 3;
export const CORRUPTION_HOLLOWED = 4;
export const MEDBAY_MISSIONS = { touched: 1, drifted: 3 };

export const ORE_VEIN_AMOUNT = 2;
export const FALLEN_REFUND_RATE = 0.5;

export const START_ORE = 6;
export const QUOTA_ACT1 = 12;
export const MISSIONS_PER_ACT = 10;
// Company sanctions build up slowly: a grace period, a tolerance, two warnings,
// then fuel cuts of 1, 2 and at most 3 turns. Each mission back on track removes a step.
export const QUOTA_GRACE_MISSIONS = 4; // deliveries are first judged at the end of this mission
export const QUOTA_TOLERANCE = 2; // being this many ore behind still counts as on track
export const SANCTION_FUEL_CUT = [0, 0, 0, 1, 2, 3]; // by strike: none, warning, final warning, then cuts

export const RESOLUTION_STEP_MS = 420;
