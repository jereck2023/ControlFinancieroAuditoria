import type { AlertRowResponse } from './responses/alert-responses';

// Identificadores definidos en la migración AgregarReglasAnomaliasYAlertas.
export const alertRules = [
  { id: 1, name: 'Modificaciones reiteradas sobre un mismo campo' },
  { id: 2, name: 'Actividad fuera del horario institucional' },
  { id: 3, name: 'Contraseñas incorrectas reiteradas' },
] as const;

export function alertRuleName(
  rule: Pick<AlertRowResponse, 'reglaAnomaliaId' | 'nombreRegla'>,
): string {
  return alertRules.find(({ id }) => id === rule.reglaAnomaliaId)?.name ?? rule.nombreRegla;
}
