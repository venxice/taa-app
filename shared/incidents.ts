// ============================================================
// SHARED: Incident type classifications (Frontend + Backend)
// ============================================================

/** Fixed classification list used by the resident report form and the HOA list. */
export const INCIDENT_TYPES = [
  'Theft',
  'Noise disturbance',
  'Fire',
  'Vandalism',
  'Physical assault',
  'Gambling',
  'Illegal parking',
  'Garbage / illegal dumping',
  'Street lighting',
  'Water interruption',
  'Road damage',
  'Other',
] as const;

export type IncidentType = (typeof INCIDENT_TYPES)[number];

export function isIncidentType(value: unknown): value is IncidentType {
  return typeof value === 'string' && (INCIDENT_TYPES as readonly string[]).includes(value);
}
