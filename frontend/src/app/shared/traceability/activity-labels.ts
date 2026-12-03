export const activityLabels: Readonly<Record<string, string>> = {
  LoginExitoso: 'Inicio de sesión correcto',
  LoginFallido: 'Intento fallido de inicio de sesión',
  CambioPassword: 'Cambio de contraseña',
  RestablecimientoPassword: 'Restablecimiento de contraseña',
  CreacionUsuario: 'Creación de usuario',
  ActualizacionUsuario: 'Actualización de usuario',
  CambioRoles: 'Cambio de roles',
  CambioEstadoUsuario: 'Cambio de estado de usuario',
  CreacionArea: 'Creación de área',
  ActualizacionArea: 'Actualización de área',
  ConsultaDocumentoFinanciero: 'Consulta de documento financiero',
  ConsultaListadoFinanciero: 'Consulta de registros financieros',
  ConsultaDetalleFinanciero: 'Consulta de un registro financiero',
  ImportacionExcel: 'Importación de Excel',
  ExportacionExcel: 'Exportación a Excel',
  GeneracionReporteFinanciero: 'Generación de reporte financiero',
  ExportacionReporteFinanciero: 'Exportación de reporte financiero',
  InicioRevisionAlerta: 'Inicio de revisión de alerta',
  CierreAlerta: 'Cierre de alerta',
};

export function activityLabel(type: string): string {
  return Object.hasOwn(activityLabels, type) ? activityLabels[type] : type;
}

export function activityTypeFilter(value: string): string {
  const term = value.trim();
  return Object.keys(activityLabels).find((type) => activityLabels[type] === term) ?? term;
}
