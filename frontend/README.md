# Frontend de CFA

Interfaz del Sistema Web de Control Financiero y Auditoría. Permite gestionar áreas y usuarios, consultar registros y documentos financieros, importar y exportar archivos Excel, generar reportes y consultar las alertas generadas por el backend.

## Requisitos

- Node.js 22.23.3 y npm 10.9.9.
- Angular y Angular CLI 22, TypeScript 6.0.x y Bootstrap 5.3.x, instalados mediante las dependencias locales.
- API de CFA en ejecución. Consulte la [guía de instalación](../docs/despliegue/README.md) para preparar el backend y la base de datos.

## Desarrollo local

Desde PowerShell, en la carpeta `frontend`:

```powershell
npm.cmd ci
npm.cmd start
```

Abra <http://localhost:4200>. Las solicitudes a `/api` se envían a `https://localhost:7202` mediante `proxy.conf.json`. Este proxy usa `secure: false` para aceptar el certificado autofirmado del backend local y mantiene la conexión HTTPS. Use esa excepción solo con el destino local. Si cambia el proxy, reinicie el servidor de desarrollo.

## Compilación y pruebas

```powershell
npm.cmd run build
npm.cmd test
```

La compilación de producción queda en `dist/cfa/browser`. Sirva esa carpeta desde un servidor web. Configure el mismo origen HTTPS para Angular y `/api`, y use `index.html` como respaldo para las rutas de Angular. Excluya `/api` de ese respaldo y encamínelo al backend. El proxy de desarrollo no forma parte de la publicación.

Las pruebas automatizadas ejecutan Vitest sin modo de observación y simulan HTTP cuando corresponde. Los resultados de integración con la API y SQL Server se consultan en el [índice de documentación](docs/README.md).

## Funciones principales

- **Sesión:** inicio y cierre de sesión, recuperación al recargar y cambio de contraseña. Los permisos se evalúan por operación y el servidor aplica las restricciones de cada cuenta.
- **Áreas y usuarios:** Administrador gestiona áreas, cuentas y roles. Auditor puede consultar el directorio de áreas. JefeArea puede consultar las cuentas, los roles y el estado de los usuarios de su propia área activa.
- **Documentos y registros:** consulta, filtros, paginación y formularios individuales. El servidor controla las modificaciones concurrentes mediante `RowVersion`. La importación permite revisar las filas y sus errores antes de confirmar el mismo archivo.
- **Historial y bitácora:** consultas de solo lectura con filtros y paginación. El historial presenta los valores anteriores y nuevos. La bitácora muestra la actividad, su resultado y las referencias disponibles.
- **Reportes:** resumen y detalle por período, operación, área y documento dentro del alcance autorizado. El Excel incluye los resultados filtrados, no solo la página visible. La diferencia del reporte corresponde a ingresos menos egresos.
- **Alertas:** consulta, revisión y cierre justificado. Auditor tiene alcance global. JefeArea accede a las alertas financieras de su área activa y queda fuera del alcance de alertas por intentos fallidos reiterados. El backend ejecuta la detección automática mediante reglas.

## Sesión y alcance

El JWT se conserva en `sessionStorage` y su vencimiento se toma de `exp`. Cerrar sesión elimina el token de la pestaña actual. Una copia del token conserva su vigencia hasta que venza o el servidor la invalide. CFA no renueva el token automáticamente.

Las consultas, los permisos de cuentas con varios roles y las medidas de seguridad del frontend se explican en [Arquitectura del frontend](docs/architecture.md). Para los resultados de validación y sus anexos, consulte la [documentación técnica](docs/README.md).
