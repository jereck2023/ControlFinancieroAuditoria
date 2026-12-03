import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NavigationEnd, Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom, take } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { routes } from '../../app.routes';
import { Session } from '../../core/auth/session';
import { testToken } from '../../core/auth/testing/jwt-fixture';
import { alertFixture } from '../../features/alerts/testing/alert-fixture';
import { stubDialogMethods } from '../ui/dialog-test-support';

const roleClaim = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const allRoles = ['Administrador', 'PersonalArea', 'JefeArea', 'Auditor'];
const records = Array.from({ length: 25 }, (_, i) => ({
  registroFinancieroId: 100 + i,
  descripcion: 'Operación de prueba ' + i,
  tipoOperacion: 'Ingreso',
  fechaOperacion: '2026-11-01',
  monto: 2,
  areaId: 2,
  nombreArea: 'Área de prueba',
  usuarioId: 7,
  nombreUsuario: 'Usuario',
  rowVersion: 'AAAAAAAB',
}));
const documents = Array.from({ length: 25 }, (_, i) => ({
  documentoFinancieroId: i + 1,
  nombreArchivo: 'Documento prueba ' + i,
  areaId: 2,
  nombreArea: 'Área de prueba',
  usuarioId: 7,
  nombreUsuario: 'Usuario',
  fechaImportacion: '2026-11-01T10:00:00Z',
  totalRegistros: 25,
  hashArchivo: 'prueba',
}));
const areas = Array.from({ length: 25 }, (_, i) => ({
  areaId: i + 1,
  nombre: 'Área prueba ' + i,
  activo: true,
}));
const users = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  userName: 'persona' + i,
  nombreCompleto: 'Persona prueba ' + i,
  areaId: 2,
  nombreArea: 'Área prueba 1',
  activo: true,
  roles: ['PersonalArea'],
  debeCambiarPassword: false,
}));

describe('Regreso a consultas con rutas reales y HTTP simulado', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let restoreDialog: () => void;
  const element = () => harness.routeNativeElement!;
  const stable = async () => {
    harness.detectChanges();
    await harness.fixture.whenStable();
  };
  function value(selector: string, text: string, event = 'input') {
    const control = element().querySelector<HTMLInputElement>(selector)!;
    expect(control, selector).toBeTruthy();
    control.value =
      control instanceof HTMLSelectElement
        ? ([...control.options].find(
            (option) =>
              option.value === text ||
              option.value.split(': ').at(-1) === text ||
              option.textContent?.trim() === text,
          )?.value ?? text)
        : text;
    control.dispatchEvent(new Event(event, { bubbles: true }));
  }
  async function click(text: string) {
    const button = [
      ...element().querySelectorAll<HTMLButtonElement | HTMLAnchorElement>('button, main a'),
    ].find((item) => item.textContent?.trim() === text)!;
    expect(button, text).toBeTruthy();
    button.click();
    await stable();
  }
  async function move(direction: 'back' | 'forward') {
    const done = firstValueFrom(
      TestBed.inject(Router).events.pipe(
        filter((e) => e instanceof NavigationEnd),
        take(1),
      ),
    );
    TestBed.inject(Location)[direction]();
    await done;
  }
  function listRecords(data = records) {
    http.expectOne('/api/registros-financieros').flush(JSON.stringify(data));
  }
  function detailRecord() {
    http.expectOne('/api/registros-financieros/110').flush(JSON.stringify(records[10]));
  }
  function submit() {
    element()
      .querySelector('main form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }
  async function filteredRecords() {
    await harness.navigateByUrl('/registros');
    listRecords();
    await stable();
    value('#record-search', 'Operación');
    value('#record-type-filter', 'Ingreso', 'change');
    value('#record-area-filter', '2', 'change');
    value('#record-from', '2026-11-01', 'change');
    value('#record-until', '2026-11-30', 'change');
    await stable();
    await click('Siguiente');
    expect(element().textContent).toContain('Página 2 de 3');
  }
  function expectRecordCriteria() {
    for (const [selector, expected] of [
      ['#record-search', 'Operación'],
      ['#record-type-filter', 'Ingreso'],
      ['#record-area-filter', '2'],
      ['#record-from', '2026-11-01'],
      ['#record-until', '2026-11-30'],
    ])
      expect(element().querySelector<HTMLInputElement>(selector)!.value, selector).toBe(expected);
    expect(element().textContent).toContain('Página 2 de 3');
  }
  beforeEach(async () => {
    restoreDialog = stubDialogMethods();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(Session).start(testToken({ [roleClaim]: allRoles }));
    harness = await RouterTestingHarness.create();
    TestBed.inject(Router).setUpLocationChangeListener();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
    sessionStorage.clear();
    restoreDialog();
  });

  it('Ver, regreso interno, retroceso y avance conservan filtros combinados y página', async () => {
    await filteredRecords();
    await click('Ver');
    detailRecord();
    await stable();
    await move('back');
    listRecords();
    await stable();
    expectRecordCriteria();
    await move('forward');
    detailRecord();
    await stable();
    await click('Volver a registros');
    listRecords();
    await stable();
    expectRecordCriteria();
  });

  it('Editar y cancelar, también con retroceso, conserva la consulta', async () => {
    await filteredRecords();
    await click('Editar');
    detailRecord();
    await stable();
    await click('Cancelar');
    listRecords();
    await stable();
    expectRecordCriteria();
    await click('Editar');
    detailRecord();
    await stable();
    await move('back');
    listRecords();
    await stable();
    expectRecordCriteria();
  });

  it('Guardar actualiza los resultados sin perder filtros; ajusta la última página si desaparece', async () => {
    await filteredRecords();
    await click('Editar');
    detailRecord();
    await stable();
    value('#description', 'Operación actualizada');
    submit();
    http
      .expectOne((r) => r.method === 'PUT' && r.url === '/api/registros-financieros/110')
      .flush({ registroId: 110, mensaje: 'Actualizado' });
    await stable();
    detailRecord();
    await stable();
    await click('Volver a registros');
    const updated = records.map((r) =>
      r.registroFinancieroId === 110 ? { ...r, descripcion: 'Operación actualizada' } : r,
    );
    listRecords(updated);
    await stable();
    expectRecordCriteria();
    expect(element().querySelector('tbody')?.textContent).toContain('Operación actualizada');
    await harness.navigateByUrl('/inicio');
    await harness.navigateByUrl('/registros');
    listRecords(updated.slice(0, 8));
    await stable();
    expect(element().textContent).toContain('Página 1 de 1');
    expect(element().querySelector<HTMLInputElement>('#record-search')!.value).toBe('Operación');
  });

  it('restaura ID aplicado por el servidor y permite limpiarlo expresamente', async () => {
    await harness.navigateByUrl('/registros');
    listRecords();
    await stable();
    value('#record-id-search', '110');
    await click('Buscar');
    http
      .expectOne('/api/registros-financieros?registroFinancieroId=110')
      .flush(JSON.stringify([records[10]]));
    await stable();
    await click('Ver');
    detailRecord();
    await stable();
    await click('Volver a registros');
    http
      .expectOne('/api/registros-financieros?registroFinancieroId=110')
      .flush(JSON.stringify([records[10]]));
    await stable();
    expect(element().querySelector<HTMLInputElement>('#record-id-search')!.value).toBe('110');
    expect(element().querySelectorAll('tbody tr').length).toBe(1);
    await click('Limpiar ID');
    listRecords();
    await stable();
    await harness.navigateByUrl('/inicio');
    await harness.navigateByUrl('/registros');
    listRecords();
    await stable();
    expect(element().querySelector<HTMLInputElement>('#record-id-search')!.value).toBe('');
    expect(element().textContent).toContain('25 resultados');
  });

  it('Documentos conserva consulta y tabla interna por documento al consultar registros y volver', async () => {
    await harness.navigateByUrl('/documentos');
    http.expectOne('/api/documentos-financieros').flush(documents);
    await stable();
    value('#document-search', 'prueba');
    value('#document-area', '2', 'change');
    await stable();
    await click('Siguiente');
    await click('Ver');
    http.expectOne('/api/documentos-financieros/11').flush(documents[10]);
    http.expectOne('/api/documentos-financieros/11/registros').flush(JSON.stringify(records));
    await stable();
    value('#record-search', 'Operación');
    await stable();
    await click('Siguiente');
    await click('Ver');
    detailRecord();
    await stable();
    await move('back');
    http.expectOne('/api/documentos-financieros/11').flush(documents[10]);
    http.expectOne('/api/documentos-financieros/11/registros').flush(JSON.stringify(records));
    await stable();
    expectRecordTablePage();
    await click('Volver a documentos');
    http.expectOne('/api/documentos-financieros').flush(documents);
    await stable();
    expect(element().querySelector<HTMLInputElement>('#document-search')!.value).toBe('prueba');
    expect(element().querySelector<HTMLSelectElement>('#document-area')!.value).toBe('2');
    expect(element().textContent).toContain('Página 2 de 3');
  });
  function expectRecordTablePage() {
    expect(element().querySelector<HTMLInputElement>('#record-search')!.value).toBe('Operación');
    expect(element().textContent).toContain('Página 2 de 3');
  }

  it.each([
    {
      path: '/areas',
      url: '/api/areas',
      search: '#area-search',
      state: '#area-state',
      data: areas,
      term: 'prueba',
    },
    {
      path: '/usuarios',
      url: '/api/usuarios',
      search: '#user-search',
      state: '#user-state',
      data: users,
      term: 'Persona',
    },
    {
      path: '/usuarios-mi-area',
      url: '/api/usuarios/mi-area',
      search: '#area-user-search',
      state: '#area-user-state',
      data: users,
      term: 'Persona',
    },
  ])(
    'recupera filtros y página de $path al salir y regresar por enlaces',
    async ({ path, url, search, state, data, term }) => {
      await harness.navigateByUrl(path);
      http.expectOne(url).flush(data);
      if (path === '/usuarios') http.expectOne('/api/areas').flush(areas);
      await stable();
      value(search, term);
      value(state, 'active', 'change');
      if (path === '/usuarios') value('#user-area', '2', 'change');
      await stable();
      await click('Siguiente');
      await harness.navigateByUrl('/inicio');
      await harness.navigateByUrl(path);
      http.expectOne(url).flush(data);
      if (path === '/usuarios') http.expectOne('/api/areas').flush(areas);
      await stable();
      expect(element().querySelector<HTMLInputElement>(search)!.value).toBe(term);
      expect(element().querySelector<HTMLSelectElement>(state)!.value).toBe('active');
      if (path === '/usuarios')
        expect(element().querySelector<HTMLSelectElement>('#user-area')!.value).toBe('2');
      expect(element().textContent).toContain('Página 2 de 3');
    },
  );

  it('una sesión nueva no recupera criterios de la anterior ni elude las rutas protegidas', async () => {
    await filteredRecords();
    const session = TestBed.inject(Session);
    session.end();
    await stable();
    session.start(testToken({ sub: '99', [roleClaim]: 'PersonalArea' }));
    await harness.navigateByUrl('/registros');
    listRecords();
    await stable();
    expect(element().querySelector<HTMLInputElement>('#record-search')!.value).toBe('');
    expect(element().textContent).toContain('Página 1 de 3');
    await harness.navigateByUrl('/areas');
    expect(TestBed.inject(Router).url).toBe('/acceso-denegado');
    http.expectNone('/api/areas');
  });

  it.each(['areas', 'usuarios'])(
    'Editar/guardar y alta/cancelar de %s mantienen los criterios anteriores',
    async (module) => {
      const isArea = module === 'areas';
      const url = '/api/' + module;
      const data = isArea ? areas : users;
      const search = isArea ? '#area-search' : '#user-search';
      const state = isArea ? '#area-state' : '#user-state';
      const term = isArea ? 'prueba' : 'Persona';
      function flushList() {
        http.expectOne(url).flush(data);
        if (!isArea) http.expectOne('/api/areas').flush(areas);
      }
      await harness.navigateByUrl('/' + module);
      flushList();
      await stable();
      value(search, term);
      value(state, 'active', 'change');
      await stable();
      await click('Siguiente');
      await click('Editar');
      if (isArea) http.expectOne('/api/areas').flush(areas);
      else {
        http.expectOne('/api/usuarios/11').flush(users[10]);
        http.expectOne('/api/areas').flush(areas);
      }
      await stable();
      value(
        isArea ? '#area-name' : '#full-name',
        isArea ? 'Área prueba actualizada' : 'Persona prueba actualizada',
      );
      submit();
      http
        .expectOne((r) => r.method === 'PUT' && r.url === url + '/11')
        .flush({ mensaje: 'Actualizado' });
      await stable();
      flushList();
      await stable();
      expect(element().querySelector<HTMLInputElement>(search)!.value).toBe(term);
      expect(element().textContent).toContain('Página 2 de 3');
      await harness.navigateByUrl('/' + module + (isArea ? '/nueva' : '/nuevo'));
      if (!isArea) http.expectOne('/api/areas').flush(areas);
      await stable();
      await click('Cancelar');
      flushList();
      await stable();
      expect(element().querySelector<HTMLInputElement>(search)!.value).toBe(term);
      expect(element().textContent).toContain('Página 2 de 3');
    },
  );

  it.each(['roles', 'password'])(
    'Usuarios conserva consulta al cancelar %s y al retroceder',
    async (action) => {
      function flushList() {
        http.expectOne('/api/usuarios').flush(users);
        http.expectOne('/api/areas').flush(areas);
      }
      await harness.navigateByUrl('/usuarios');
      flushList();
      await stable();
      value('#user-search', 'Persona');
      value('#user-state', 'active', 'change');
      value('#user-area', '2', 'change');
      await stable();
      await click('Siguiente');
      await harness.navigateByUrl('/usuarios/11/' + action);
      http.expectOne('/api/usuarios/11').flush(users[10]);
      await stable();
      await click('Cancelar');
      flushList();
      await stable();
      expect(element().querySelector<HTMLInputElement>('#user-search')!.value).toBe('Persona');
      expect(element().textContent).toContain('Página 2 de 3');
      await move('back');
      http.expectOne('/api/usuarios/11').flush(users[10]);
      await stable();
      await move('back');
      flushList();
      await stable();
      expect(element().querySelector<HTMLSelectElement>('#user-area')!.value).toBe('2');
      expect(element().textContent).toContain('Página 2 de 3');
    },
  );

  it.each(['roles', 'password'])(
    'Usuarios conserva consulta después de guardar %s',
    async (action) => {
      function flushList() {
        http.expectOne('/api/usuarios').flush(users);
        http.expectOne('/api/areas').flush(areas);
      }
      await harness.navigateByUrl('/usuarios');
      flushList();
      await stable();
      value('#user-search', 'Persona');
      value('#user-state', 'active', 'change');
      value('#user-area', '2', 'change');
      await stable();
      await click('Siguiente');
      await harness.navigateByUrl('/usuarios/11/' + action);
      http.expectOne('/api/usuarios/11').flush(users[10]);
      await stable();
      if (action === 'roles') await click('Guardar roles');
      else {
        // Ephemeral synthetic value, sent only to HttpTestingController, never to a server.
        const temporary = crypto.randomUUID() + 'aA1!';
        value('#reset-password', temporary);
        value('#reset-confirm', temporary);
        submit();
        await stable();
      }
      await click('Confirmar');
      http
        .expectOne(
          (r) =>
            r.method === 'PUT' &&
            r.url === '/api/usuarios/11/' + (action === 'roles' ? 'roles' : 'restablecer-password'),
        )
        .flush({ mensaje: 'Actualizado' });
      await stable();
      flushList();
      await stable();
      expect(element().querySelector<HTMLInputElement>('#user-search')!.value).toBe('Persona');
      expect(element().querySelector<HTMLSelectElement>('#user-area')!.value).toBe('2');
      expect(element().textContent).toContain('Página 2 de 3');
    },
  );

  it.each([
    {
      path: '/historial-auditoria',
      url: '/api/historial-auditoria',
      prefix: 'trace',
      rows: 'registros',
    },
    {
      path: '/bitacora-actividades',
      url: '/api/bitacora-actividades',
      prefix: 'trace',
      rows: 'registros',
    },
    { path: '/alertas', url: '/api/alertas', prefix: 'alert', rows: 'alertas' },
  ])(
    'recupera fechas, IDs, estado, tamaño y página en $path; Limpiar filtros sigue vigente',
    async ({ path, url, prefix, rows }) => {
      const loadAreas = async () => {
        await stable();
        http.expectOne('/api/areas').flush([{ areaId: 2, nombre: 'Área histórica', activo: false }]);
        await stable();
      };
      const row =
        rows === 'alertas'
          ? alertFixture()
          : {
              historialAuditoriaId: 1,
              bitacoraActividadId: 1,
              registroFinancieroId: 110,
              documentoFinancieroId: 11,
              nombreDocumento: 'Documento',
              areaId: 2,
              nombreArea: 'Área',
              usuarioId: 7,
              nombreUsuario: 'Usuario',
              fechaHora: '2026-11-01T10:00:00Z',
              tipoAccion: 'Modificacion',
              tipoActividad: 'ModificacionRegistro',
              resultado: 'Exitoso',
            };
      function response(page: number, size: number, last = 3) {
        return {
          pagina: page,
          tamanoPagina: size,
          totalRegistros: last * size,
          totalPaginas: last,
          [rows]: [row],
        };
      }
      await harness.navigateByUrl(path);
      http.expectOne((r) => r.url === url).flush(response(1, 20));
      await loadAreas();
      value('#' + prefix + '-user', '7');
      value('#' + prefix + '-area', '2', 'change');
      value('#' + prefix + '-from', '2026-11-01T00:00:00');
      value('#' + prefix + '-until', '2026-11-30T23:59:59');
      value('#' + prefix + '-size', '50', 'change');
      if (prefix === 'alert') {
        value('#alert-state', 'Pendiente', 'change');
        value('#alert-rule', 'Modificaciones reiteradas sobre un mismo campo', 'change');
      } else {
        value('#trace-document', '11');
        if (path === '/historial-auditoria') {
          value('#trace-record', '110');
          value('#trace-action', 'Modificacion', 'change');
        } else value('#trace-activity', 'ModificacionRegistro');
      }
      submit();
      const applied = http.expectOne((r) => r.url === url);
      const criteria = applied.request.params;
      expect(criteria.get('usuarioId')).toBe('7');
      expect(criteria.get('areaId')).toBe('2');
      expect(criteria.get('fechaDesde')).toBe('2026-11-01T05:00:00.0000000Z');
      expect(criteria.get('fechaHasta')).toBe('2026-12-01T04:59:59.9999999Z');
      expect(criteria.get('tamanoPagina')).toBe('50');
      if (prefix === 'alert') {
        expect(criteria.get('estado')).toBe('Pendiente');
        expect(criteria.get('reglaAnomaliaId')).toBe('1');
      }
      applied.flush(response(1, 50));
      await stable();
      await click('Siguiente');
      const next = http.expectOne((r) => r.url === url && r.params.get('pagina') === '2');
      if (prefix === 'alert') expect(next.request.params.get('reglaAnomaliaId')).toBe('1');
      next.flush(response(2, 50));
      await stable();
      await harness.navigateByUrl('/inicio');
      await harness.navigateByUrl(path);
      const restored = http.expectOne((r) => r.url === url);
      expect(
        restored.request.params
          .keys()
          .filter((key) => key !== 'pagina')
          .every((key) => restored.request.params.get(key) === criteria.get(key)),
      ).toBe(true);
      expect(restored.request.params.get('pagina')).toBe('2');
      if (prefix === 'alert') expect(restored.request.params.get('reglaAnomaliaId')).toBe('1');
      restored.flush(response(2, 50));
      await loadAreas();
      if (prefix === 'alert') {
        expect(
          element().querySelector<HTMLSelectElement>('#alert-rule')?.selectedOptions[0].text,
        ).toBe('Modificaciones reiteradas sobre un mismo campo');
      }
      expect(element().querySelector<HTMLSelectElement>('#' + prefix + '-area')?.selectedOptions[0]?.textContent?.trim()).toBe('Área histórica (inactiva)');
      expect(element().querySelector<HTMLInputElement>('#' + prefix + '-user')!.value).toBe('7');
      expect(element().querySelector<HTMLInputElement>('#' + prefix + '-from')!.value).toBe(
        '2026-11-01T00:00',
      );
      expect(
        element()
          .querySelector<HTMLSelectElement>('#' + prefix + '-size')!
          .selectedOptions[0].textContent?.trim(),
      ).toBe('50');
      expect(element().textContent).toContain('Página 2 de 3');
      // Re-fetch against a smaller, fresh result set; only the page changes.
      await harness.navigateByUrl('/inicio');
      await harness.navigateByUrl(path);
      http
        .expectOne((r) => r.url === url && r.params.get('pagina') === '2')
        .flush(response(2, 50, 1));
      await loadAreas();
      const adjusted = http.expectOne((r) => r.url === url && r.params.get('pagina') === '1');
      expect(adjusted.request.params.get('usuarioId')).toBe('7');
      adjusted.flush(response(1, 50, 1));
      await stable();
      await click('Limpiar filtros');
      const cleared = http.expectOne((r) => r.url === url);
      expect(cleared.request.params.get('usuarioId')).toBeNull();
      expect(cleared.request.params.get('areaId')).toBeNull();
      expect(cleared.request.params.get('fechaDesde')).toBeNull();
      expect(cleared.request.params.get('reglaAnomaliaId')).toBeNull();
      expect(cleared.request.params.get('pagina')).toBe('1');
      expect(cleared.request.params.get('tamanoPagina')).toBe('20');
      cleared.flush(response(1, 20));
      await stable();
      await harness.navigateByUrl('/inicio');
      await harness.navigateByUrl(path);
      const final = http.expectOne((r) => r.url === url);
      expect(final.request.params.get('usuarioId')).toBeNull();
      final.flush(response(1, 20));
      await loadAreas();
      expect(element().querySelector<HTMLInputElement>('#' + prefix + '-user')!.value).toBe('');
    },
  );

  it.each(['resumen', 'detalle'])(
    'Reportes %s conserva selección, filtros y paginación al regresar',
    async (kind) => {
      async function loadAreas() {
        http.expectOne('/api/areas').flush([{ areaId: 2, nombre: 'Área', activo: true }]);
        await stable();
      }
      function reportResponse(page: number, last = 3) {
        const totals = {
          cantidadIngresos: 1,
          cantidadEgresos: 0,
          totalIngresos: 2,
          totalEgresos: 0,
          diferencia: 2,
        };
        return JSON.stringify({
          pagina: page,
          tamanoPagina: 50,
          totalRegistros: last * 50,
          totalPaginas: last,
          filtrosAplicados: { fechaDesde: '2026-11-01', fechaHasta: '2026-11-30' },
          ...(kind === 'detalle'
            ? {
                registros: [
                  { ...records[10], documentoFinancieroId: 11, nombreDocumento: 'Documento' },
                ],
              }
            : {
                ...totals,
                agrupacion: 'Documento',
                totalGrupos: last * 50,
                grupos: [{ ...totals, grupoId: 11, nombreGrupo: 'Documento' }],
              }),
        });
      }
      await harness.navigateByUrl('/reportes-financieros');
      await loadAreas();
      value('#report-kind', kind, 'change');
      value('#report-from', '2026-11-01');
      value('#report-until', '2026-11-30');
      value('#report-operation', 'Ingreso', 'change');
      value('#report-area', '2', 'change');
      value('#report-document-mode', 'specific', 'change');
      await stable();
      value('#report-document', '11');
      if (kind === 'resumen') value('#report-group', 'Documento', 'change');
      value('#report-size', '50', 'change');
      submit();
      const request = http.expectOne((r) => r.url.endsWith('/reportes-financieros/' + kind));
      const params = request.request.params;
      expect(params.get('documentoFinancieroId')).toBe('11');
      request.flush(reportResponse(1));
      await stable();
      await click('Siguiente');
      http
        .expectOne((r) => r.url.endsWith('/' + kind) && r.params.get('pagina') === '2')
        .flush(reportResponse(2));
      await stable();
      await harness.navigateByUrl('/registros/110');
      detailRecord();
      await stable();
      await move('back');
      const restored = http.expectOne((r) => r.url.endsWith('/reportes-financieros/' + kind));
      expect(restored.request.params.get('pagina')).toBe('2');
      for (const key of params.keys().filter((key) => key !== 'pagina'))
        expect(restored.request.params.get(key)).toBe(params.get(key));
      restored.flush(reportResponse(2));
      await loadAreas();
      expect(element().querySelector<HTMLSelectElement>('#report-kind')!.value).toBe(kind);
      expect(element().querySelector<HTMLInputElement>('#report-document')!.value).toBe('11');
      expect(element().textContent).toContain('Página 2 de 3');
    },
  );
});
