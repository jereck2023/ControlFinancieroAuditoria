import type { ActivityDetailResponse } from './responses/activity-responses';

const labels: Readonly<Record<string, string>> = {
  Reporte: 'Reporte',
  Desde: 'Fecha desde',
  Hasta: 'Fecha hasta',
  Tipo: 'Tipo de operación',
  Área: 'Área consultada',
  Documento: 'Documento financiero',
  Agrupación: 'Agrupación',
  Página: 'Página consultada',
  Tamaño: 'Resultados por página',
  Total: 'Total de operaciones',
  Grupos: 'Total de grupos',
  Ingresos: 'Cantidad de ingresos',
  Egresos: 'Cantidad de egresos',
  'Grupos exportados': 'Grupos exportados',
  'Operaciones exportadas': 'Operaciones exportadas',
};
const groupLabels: Readonly<Record<string, string>> = {
  Ninguna: 'Sin agrupación',
  Area: 'Por área',
  Documento: 'Por documento financiero',
};

export function reportActivityFields(activity: ActivityDetailResponse) {
  const { tipoActividad, detalle, areaId, nombreArea, documentoFinancieroId, nombreDocumento } =
    activity;
  if (
    (tipoActividad !== 'GeneracionReporteFinanciero' &&
      tipoActividad !== 'ExportacionReporteFinanciero') ||
    !detalle?.startsWith('Reporte: ')
  ) {
    return null;
  }

  const fields: { label: string; value: string }[] = [];
  for (const part of detalle.trim().replace(/\.$/, '').split('. ')) {
    const match = /^([^:]+): (.+)$/.exec(part);
    if (!match || !Object.hasOwn(labels, match[1])) return null;
    const [, key, raw] = match;
    let value = raw;
    if (key === 'Desde' || key === 'Hasta') {
      value = raw.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
    } else if (key === 'Agrupación' && Object.hasOwn(groupLabels, raw)) {
      value = groupLabels[raw];
    } else if (key === 'Área') {
      if (raw === 'Todas') value = 'Todas las áreas';
      else if (nombreArea && raw === String(areaId)) value = nombreArea;
      else if (/^\d+$/.test(raw)) value = 'Área ' + raw;
    } else if (key === 'Documento') {
      if (raw === 'Todos') value = 'Todos los documentos';
      else if (nombreDocumento && raw === String(documentoFinancieroId)) value = nombreDocumento;
      else if (/^\d+$/.test(raw)) value = 'Documento ' + raw;
    }
    fields.push({ label: labels[key], value });
  }
  return fields;
}
