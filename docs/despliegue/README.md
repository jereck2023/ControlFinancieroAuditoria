# Instalación del sistema

Instrucciones para una instalación nueva del Sistema Web de Control Financiero y Auditoría (CFA).

## Archivos de instalación

- [ControlFinancieroDB.sql](sql/ControlFinancieroDB.sql): esquema y configuración inicial para SQL Server.
- [GenerarSqlCfa](herramientas/GenerarSqlCfa): herramienta opcional para volver a generar el script desde las migraciones.

## Estructura de la base de datos

El script incluye las 12 migraciones de EF Core SQL Server 9.0.20, hasta `20261111005207_AgregarGestionAlertas`. Crea 14 tablas de la aplicación e Identity, además de `__EFMigrationsHistory`. Incluye claves, índices, restricciones `CHECK`, columnas `RowVersion`, intercalación `Modern_Spanish_CI_AI` y dos triggers de protección del historial y la bitácora.

El script registra las migraciones aplicadas en `__EFMigrationsHistory` para evitar repetirlas. Utilícelo sobre una base nueva o con un historial de migraciones coherente con el esquema. No sirve para reparar objetos eliminados ni para restaurar datos de otra instalación.

SHA-256 del script: `EAEB9C540BF2B201145B1AF62828C7ADBE57AED745BEFC0D9E3F9AB83047A319`.

## Procedimiento de instalación

1. Prepare SQL Server 2022 y el runtime de .NET 9. Si va a compilar desde el repositorio, utilice el SDK de .NET 9 y las versiones de Node.js y npm indicadas en el [README del frontend](../../frontend/README.md).
2. Cree una base independiente para la instalación y compruebe el destino antes de ejecutar el SQL. El script no ejecuta `CREATE DATABASE` ni `USE`. La API tampoco crea ni migra el esquema al arrancar.
3. Ejecute el script en la base seleccionada con SSMS o `sqlcmd`. Use UTF-8 y una herramienta que reconozca los separadores `GO`. Desde la raíz del repositorio, con autenticación integrada:

   ```text
   sqlcmd -S <INSTANCIA> -d <BASE_NUEVA> -E -b -f 65001 -i docs/despliegue/sql/ControlFinancieroDB.sql
   ```

4. Configure la conexión y los valores del apartado siguiente antes de arrancar la API. El `appsettings.json` versionado apunta a `ControlFinancieroDB`. Sobrescriba ese destino con la base autorizada para esta instalación.
5. Para compilar el frontend, ejecute `npm ci` y `npm run build` desde `frontend`, con el archivo `package-lock.json` del repositorio. Publique la salida estática indicada en el [README del frontend](../../frontend/README.md). Sirva Angular y `/api` bajo el mismo origen HTTPS. Encamine `/api` al backend antes de aplicar el respaldo de navegación a `index.html`. La excepción de certificado del proxy se limita al desarrollo local.

## Configuración inicial

Proporcione los valores mediante secretos de desarrollo o mediante el mecanismo protegido del entorno. Mantenga las credenciales y claves fuera del repositorio.

- `ConnectionStrings:DefaultConnection`: conexión a la base preparada, con una identidad SQL autorizada.
- `Jwt:Key`, `Jwt:Issuer` y `Jwt:Audience`: clave de firma de al menos 32 bytes en UTF-8, emisor y audiencia.
- `Jwt:ExpirationMinutes`: duración positiva del token en minutos. CFA utiliza 30 minutos en la configuración acordada.
- `AdminInicial:Username` y `AdminInicial:Password`: credenciales del administrador inicial. La contraseña requiere al menos 12 caracteres, una mayúscula, una minúscula, un número y un símbolo.

Al arrancar, la API crea los roles faltantes (Administrador, PersonalArea, JefeArea y Auditor). Si el nombre configurado aún no existe, crea al administrador activo, sin área y con cambio obligatorio de contraseña. Las opciones de `AdminInicial` se requieren en cada arranque. Si la cuenta ya existe, conserva su contraseña, estado y rol.

Inicie sesión, complete el cambio de contraseña y cree las áreas y cuentas necesarias. El script no precarga usuarios, áreas ni operaciones financieras.

### Reglas de anomalías

Las tres reglas se instalan activas:

- `MODIFICACION_REITERADA`: umbral de 3 modificaciones en 30 minutos.
- `FUERA_DE_HORARIO`: horario de 08:00 a 18:00, de lunes a viernes.
- `LOGIN_FALLIDO_REITERADO`: umbral de 5 intentos en 15 minutos.

La fecha de última evaluación empieza en `NULL`. La API ejecuta la detección automática cada minuto mientras está en funcionamiento.

## Generación del script SQL

Desde la raíz del repositorio, con el SDK de .NET 9 y acceso a NuGet:

```text
dotnet restore docs/despliegue/herramientas/GenerarSqlCfa/GenerarSqlCfa.csproj
dotnet run --project docs/despliegue/herramientas/GenerarSqlCfa/GenerarSqlCfa.csproj --configuration Release --no-restore -- <RUTA_SQL_NUEVA>
```

Use una ruta de salida nueva. La herramienta genera el SQL idempotente y un manifiesto de comprobación sin iniciar la API ni aplicar migraciones. Pruebe cualquier script regenerado en una base nueva, incluida una segunda ejecución, antes de usarlo en el entorno de destino.
