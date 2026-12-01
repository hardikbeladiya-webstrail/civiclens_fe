/** Default Phase 1 flags - replaced at runtime by GET /api/features */
export const PHASE_FLAGS = {
  1: ['auth', 'issues', 'media', 'notifications', 'geo', 'adminBasic'],
  2: ['ai', 'offline', 'multilingual'],
  3: ['admin', 'analytics', 'sla', 'ranking'],
  4: ['contractor', 'budget', 'escalation', 'gamification'],
};

export const ALL_FLAGS = [...new Set(Object.values(PHASE_FLAGS).flat())];

export function flagsForPhase(phase = 1) {
  const enabled = new Set();
  for (let p = 1; p <= phase; p += 1) {
    for (const flag of PHASE_FLAGS[p] || []) enabled.add(flag);
  }
  const flags = {};
  for (const flag of ALL_FLAGS) flags[flag] = enabled.has(flag);
  return flags;
}

export const DEFAULT_FEATURES = {
  phase: 1,
  flags: flagsForPhase(1),
  phaseFlags: PHASE_FLAGS,
};
