# Arquitectura del frontend

El frontend del Sistema Web de Control Financiero y Auditoría usa Angular 22, TypeScript estricto, formularios reactivos y Bootstrap 5.3.

## Organización del código

- `core/auth`: sesión, lectura de JWT y permisos por operación.
- `core/http`: interceptor de autenticación y manejo de errores de la API.
- `layout`: estructura común y navegación adaptable.
- `shared`: encabezados, mensajes, paginación, diálogos y validación de campos.
- `features`: páginas y servicios por módulo, con contratos en `models/requests` y `models/responses`.
- `styles`: identidad visual y estilos compartidos. El logotipo, Bootstrap y los demás recursos se sirven localmente.

Las páginas coordinan formularios, carga de datos y navegación. Los servicios realizan las solicitudes HTTP según los contratos del backend.

## Consultas y reportes

Áreas y usuarios reciben listas completas dentro del alcance autorizado. La búsqueda y paginación de 10 filas se aplican en el navegador. Para obtener el área que se va a editar, se usa el listado de `GET /api/areas`.

Historial, bitácora, alertas y reportes usan filtros y paginación del servidor. Al volver a un listado, el frontend recupera los criterios de la sesión y vuelve a consultar la API. Los criterios se borran al terminar la sesión.

Los reportes requieren un período y se generan a solicitud del usuario. El filtro de documento permite elegir uno específico o limitar la consulta a operaciones sin documento de origen. La consulta aplicada se conserva aparte del formulario. Los cambios en los campos se aplican al generar de nuevo. El Excel se obtiene de la API e incluye todos los resultados del filtro aplicado. Las consultas de reportes generan una entrada en la bitácora.

Para leer importes exactos, se requiere un navegador con soporte del argumento `context.source` del reviver de `JSON.parse`. El Excel generado por el servidor puede perder precisión con importes extremos. La exportación de detalle financiero admite hasta 10 000 operaciones.

## Detección y alertas

El backend evalúa las reglas de anomalías de forma periódica. La interfaz Angular ofrece Gestión de alertas. El endpoint de ejecución manual sigue disponible para Auditor y lo utilizan programas de validación. Consulte la [documentación de detección](module-8.md) y [gestión de alertas](module-9.md).

El detalle de una alerta se abre en un diálogo. Mientras se consulta una versión nueva, se conserva la justificación escrita para esa alerta y se bloquean las acciones. Ante un conflicto 409, el frontend vuelve a consultar la alerta y solicita otra confirmación. Si se deniega el acceso, retira los datos protegidos. Los enlaces al historial y a la bitácora requieren los permisos de esos módulos.

## Permisos administrativos

Administrador y Auditor pueden consultar el directorio de áreas. La gestión de áreas y la administración general de usuarios requieren Administrador, incluso en cuentas con otros roles. Los permisos financieros y de auditoría se evalúan por operación.

Auditor tiene alcance global en historial, bitácora, reportes y alertas. JefeArea consulta el historial y la bitácora de su área activa. La combinación Administrador y JefeArea sin Auditor carece de acceso al historial y a la bitácora, pero conserva el acceso a reportes y alertas financieras de su área activa.

JefeArea consulta las cuentas de su área activa en `/usuarios-mi-area`. El backend obtiene el área del usuario autenticado en `GET /api/usuarios/mi-area`. La respuesta incluye identificador, nombre de usuario, nombre completo, estado y roles. Una cuenta con Administrador y JefeArea conserva el listado administrativo general. Una cuenta con JefeArea y Auditor conserva la consulta propia y puede consultar el directorio de áreas. Consulte el [detalle de permisos](correcciones-permisos-bloque-1.md).

Una cuenta puede tener varios roles. Solo Administrador como rol exclusivo admite una cuenta sin área. Al crear o editar una cuenta, el área asignada debe estar activa. Si cambiar los roles requiere un área, primero se asigna mediante la operación de edición. El servidor protege al último administrador activo y decide ante cambios simultáneos.

## Sesión

Solo se almacena el JWT en `sessionStorage`, bajo `cfa.access-token`. Angular reconstruye la identidad y los roles al recargar. La API comprueba la firma, la vigencia y los permisos de cada solicitud protegida.

El frontend usa el vencimiento `exp` que emite el servidor. Lo comprueba al iniciar, navegar, volver a la pestaña, enviar solicitudes autenticadas y al vencer el temporizador. La configuración local usa 30 minutos y recargar la página no prolonga el plazo. Un reloj del cliente desajustado puede adelantar el cierre local.

Cerrar sesión borra el JWT de la pestaña actual. Una copia conserva su vigencia hasta el vencimiento o hasta que el servidor la invalide, por ejemplo, por desactivación de la cuenta o cambio de `SecurityStamp`. El navegador puede copiar la sesión al duplicar una pestaña o recuperarla al restaurarla. CFA no cuenta con renovación de tokens, recuperación por correo, endpoint `/me` ni cierre global.

Un 401 de una petición autenticada cierra la sesión correspondiente. Un 401 al ingresar informa del problema de credenciales o bloqueo. Un 403 ordinario informa de la falta de permiso. Si el servidor exige cambiar la contraseña, el frontend dirige al formulario. Un error tardío de un token anterior no cierra una sesión nueva. Cambiar la contraseña propia o modificar datos de acceso que invalidan el sello requiere ingresar nuevamente.

## Seguridad y publicación

El JWT almacenado puede quedar expuesto si se ejecuta código malicioso en el mismo origen. Angular presenta datos y errores como texto, utiliza recursos locales y aplica al compilar una política de seguridad de contenido para scripts sin `unsafe-eval`. El interceptor adjunta el JWT solo al origen y la ruta de la API configurada.

En desarrollo, el proxy usa `secure: false` solo para el certificado autofirmado de `https://localhost:7202`. La excepción conserva HTTPS y se limita a ese destino local. En producción, sirva Angular y `/api` bajo el mismo origen HTTPS, encamine `/api` al backend y establezca el respaldo a `index.html` para las rutas de Angular. Configure las cabeceras de seguridad del servidor, incluida la política de contenido para estilos, conexiones y marcos, y `X-Content-Type-Options`. Consulte la [instalación del sistema](../../docs/despliegue/README.md).

## Dependencias

Las dependencias de ejecución son Angular, RxJS, tslib y Bootstrap. Se usan Vitest y jsdom para pruebas, y Prettier para formato. `package-lock.json` fija las versiones. La compilación inicial tiene un aviso a partir de 550 kB y un límite de 750 kB. Angular carga las pantallas bajo demanda.
