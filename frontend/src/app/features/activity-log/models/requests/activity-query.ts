import {
  TraceQueryBase,
  TraceFiltersValue,
  baseTraceQuery,
} from '../../../../shared/traceability/trace-query';
import { activityTypeFilter } from '../../../../shared/traceability/activity-labels';
export interface ActivityQuery extends TraceQueryBase {
  tipoActividad?: string;
}
export function activityQuery(value: TraceFiltersValue): ActivityQuery {
  const tipo = activityTypeFilter(value.tipoActividad);
  return { ...baseTraceQuery(value), ...(tipo ? { tipoActividad: tipo } : {}) };
}
