import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { ActivityPage } from './activity-page';
import { stubDialogMethods } from '../../../shared/ui/dialog-test-support';
import { Session } from '../../../core/auth/session';

describe('Activity consultation UI (mocked HTTP)', () => {
  let restoreDialog: () => void;
  beforeEach(() => {
    restoreDialog = stubDialogMethods();
  });
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [ActivityPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    TestBed.resetTestingModule();
    restoreDialog();
  });
  const row = {
    bitacoraActividadId: 4,
    fechaHora: '2026-11-11T10:00:00',
    tipoActividad: 'LoginFallido',
    resultado: 'Fallido',
    usuarioId: null,
    nombreUsuario: 'Usuario QA',
    areaId: null,
    nombreArea: null,
    documentoFinancieroId: null,
    nombreDocumento: null,
    registroFinancieroId: null,
  };
  it('handles missing references and nullable detail without inventing filters or links', async () => {
    const fixture = TestBed.createComponent(ActivityPage);
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne((item) => item.url === '/api/bitacora-actividades')
      .flush({ pagina: 1, tamanoPagina: 20, totalRegistros: 1, totalPaginas: 1, registros: [row] });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Sin referencia');
    expect(element.querySelector('#trace-record')).toBeNull();
    expect(element.querySelector('a[href^="/documentos/"]')).toBeNull();
    element.querySelector<HTMLButtonElement>('[aria-label="Ver actividad 4"]')?.click();
    http
      .expectOne('/api/bitacora-actividades/4')
      .flush({ ...row, direccionIp: null, detalle: null });
    await fixture.whenStable();
    expect(element.textContent).toContain('No registrada');
    expect(element.textContent).toContain('Sin detalle adicional registrado.');
    expect(element.querySelector('dialog')?.open).toBe(true);
    expect(element.querySelector('#activity-detail')).toBeNull();
    expect(element.querySelector('pre, details')).toBeNull();
    [...element.querySelectorAll<HTMLButtonElement>('dialog button')]
      .find((button) => button.textContent?.trim() === 'Cerrar')
      ?.click();
    await fixture.whenStable();
    expect(element.querySelector('dialog')).toBeNull();
    expect(element.querySelector('tbody')?.textContent).toContain('Usuario QA');
    http.expectNone((item) => item.url === '/api/bitacora-actividades');
  });
  it('clears old rows and detail after a forbidden refresh', async () => {
    const fixture = TestBed.createComponent(ActivityPage);
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne((item) => item.url === '/api/bitacora-actividades')
      .flush({ pagina: 1, tamanoPagina: 20, totalRegistros: 1, totalPaginas: 1, registros: [row] });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    [...element.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.trim() === 'Actualizar consulta')
      ?.click();
    http
      .expectOne((item) => item.url === '/api/bitacora-actividades')
      .flush({}, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();
    expect(element.textContent).toContain('No tiene permiso');
    expect(element.querySelector('table')).toBeNull();
    expect(element.textContent).not.toContain('Usuario QA');
  });
  it('filters by area and descriptive activity and presents the report detail as fields', async () => {
    TestBed.overrideProvider(Session, { useValue: { identity: () => ({ roles: ['Auditor'] }) } });
    const fixture = TestBed.createComponent(ActivityPage);
    const http = TestBed.inject(HttpTestingController);
    const report = { ...row, tipoActividad: 'GeneracionReporteFinanciero', areaId: 2, nombreArea: 'QA' };
    const page = { pagina: 1, tamanoPagina: 20, totalRegistros: 1, totalPaginas: 1, registros: [report] };
    http.expectOne((req) => req.url === '/api/bitacora-actividades').flush(page);
    await fixture.whenStable();
    http.expectOne('/api/areas').flush([{ areaId: 2, nombre: 'QA', activo: true }]);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const area = el.querySelector<HTMLSelectElement>('#trace-area')!;
    area.selectedIndex = 1;
    area.dispatchEvent(new Event('change', { bubbles: true }));
    const input = el.querySelector<HTMLInputElement>('#trace-activity')!;
    input.value = 'Generación de reporte financiero';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    http
      .expectOne((req) =>
        req.url === '/api/bitacora-actividades' &&
        req.params.get('areaId') === '2' &&
        req.params.get('tipoActividad') === 'GeneracionReporteFinanciero',
      )
      .flush(page);
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('[aria-label="Ver actividad 4"]')!.click();
    http.expectOne('/api/bitacora-actividades/4').flush({
      ...report,
      direccionIp: null,
      detalle: 'Reporte: Resumen Financiero. Desde: 2026-11-01. Hasta: 2026-11-30. Tipo: Todos. Área: 2. Documento: Todos. Agrupación: Area. Grupos: 1. Ingresos: 8. Egresos: 7.',
    });
    await fixture.whenStable();
    const detail = el.querySelector('dialog')?.textContent;
    expect(detail).toContain('Generación de reporte financiero');
    expect(detail).toContain('01/11/2026');
    expect(detail).toContain('Por área');
    expect(detail).toContain('Cantidad de egresos');
    expect(detail).not.toContain('GeneracionReporteFinanciero');
  });
});
