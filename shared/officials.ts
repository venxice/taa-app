// ============================================================
// SHARED: HOA official positions (Frontend + Backend)
// ============================================================

/** Available HOA positions. These are the only assignable roles and vacant slots stay visible. */
export const OFFICIAL_POSITIONS = [
  'President',
  'Vice President',
  'Secretary',
  'Treasurer',
  'Auditor',
  'Director',
  'Sitio Chairman',
] as const;

export type OfficialPosition = (typeof OFFICIAL_POSITIONS)[number];

/** Backward-compatible alias used by older imports. */
export const CORE_POSITIONS = OFFICIAL_POSITIONS;

/** Years offered in the officials directory filter. */
export const OFFICIAL_YEARS = [2026, 2025, 2024, 2023] as const;
