# Documentación técnica de CFA

## Instalación y arquitectura

- [Instalación del sistema](../../docs/despliegue/README.md)
- [Ejecución y compilación del frontend](../README.md)
- [Arquitectura del frontend](architecture.md)

## Módulos y validación

- [Conexión inicial con la API](integration.md) y [validación de los módulos 1 a 3](validation-modules-1-3.md).
- [Documentos, registros e importación Excel](module-4.md).
- [Historial de auditoría y bitácora de actividades](modules-5-6.md).
- [Reportes financieros](module-7.md).
- [Detección de anomalías](module-8.md) y [gestión de alertas](module-9.md).
- [Plan de validación integral](plan-validacion-integral.md) y [revisión técnica](revision-tecnica-final.md).
- [Validación de permisos, exportaciones, búsqueda por ID, auditoría y detección automática](validacion-final-cuatro-bloques.md).

Los informes por módulo documentan el alcance y las pruebas de cada entrega. Consulte también la [protección del último administrador activo y las operaciones simultáneas](validacion-o3-correccion.md) y la [verificación del límite de 10 000 operaciones al exportar el detalle financiero](validacion-o6.md).

## Anexos de pruebas

El repositorio incluye los informes y las confirmaciones manuales de [apertura de exportaciones en Microsoft Excel](evidencias-bloque-3/o10-confirmacion-manual.md) y [navegación del sistema en Chrome y Edge](evidencias-bloque-3/o10-chrome-edge-manual.md). Los identificadores de prueba corresponden a datos sintéticos. Las capturas, exportaciones y respuestas sin procesar se conservan como anexos locales, por lo que algunos enlaces históricos no están disponibles en un clon.

Los comandos de compilación y pruebas automatizadas no necesitan esos anexos. Los programas de `scripts/*.mjs` y `scripts/o3` corresponden a comprobaciones de integración con entornos y datos de prueba específicos. Algunos escriben en la base de datos. Ejecútelos solo en el entorno de pruebas autorizado y con los requisitos indicados en su informe.
