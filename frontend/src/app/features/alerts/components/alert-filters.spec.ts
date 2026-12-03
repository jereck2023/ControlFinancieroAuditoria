import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';
import { AlertFilters } from './alert-filters';
import { Session } from '../../../core/auth/session';
import { AlertQuery } from '../models/requests/alert-requests';
import { of } from 'rxjs';
import { AreasApi } from '../../areas/data-access/areas-api';

describe('Filtros de Alertas en hora de Perú', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('convierte ambos límites a UTC incluyendo todo el segundo final', async () => {
    TestBed.configureTestingModule({
      imports: [AlertFilters],
      providers: [
        { provide: Session, useValue: { identity: signal({ roles: ['Auditor'] }) } },
        {
          provide: AreasApi,
          useValue: { list: () => of([{ areaId: 5, nombre: 'Logística QA', activo: false }]) },
        },
      ],
    });
    const fixture = TestBed.createComponent(AlertFilters);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    let query: AlertQuery | undefined;
    fixture.componentInstance.apply.subscribe((v) => (query = v));
    const area = el.querySelector<HTMLSelectElement>('#alert-area')!;
    expect(area.options[1].textContent?.trim()).toBe('Logística QA (inactiva)');
    area.selectedIndex = 1;
    area.dispatchEvent(new Event('change', { bubbles: true }));
    const rule = el.querySelector<HTMLSelectElement>('#alert-rule')!;
    rule.selectedIndex = 2;
    rule.dispatchEvent(new Event('change', { bubbles: true }));
    for (const [id, value] of [
      ['alert-from', '2026-11-14T23:59:59'],
      ['alert-until', '2026-11-15T00:00'],
    ]) {
      const input = el.querySelector<HTMLInputElement>('#' + id)!;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    el.querySelector('form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    expect(query?.fechaDesde).toBe('2026-11-15T04:59:59.0000000Z');
    expect(query?.areaId).toBe(5);
    expect(query?.reglaAnomaliaId).toBe(2);
    expect(query?.fechaHasta).toBe('2026-11-15T05:00:00.9999999Z');
    expect(el.querySelector('label[for="alert-from"]')?.textContent).toBe('Desde');
    expect(el.querySelector('label[for="alert-until"]')?.textContent).toBe('Hasta');
    expect(el.textContent).not.toMatch(/Perú|UTC/);
  });
  it('permite filtrar por las tres reglas como JefeArea sin consultar el directorio', async () => {
    TestBed.configureTestingModule({
      imports: [AlertFilters],
      providers: [{ provide: Session, useValue: { identity: signal({ roles: ['JefeArea'] }) } }],
    });
    const fixture = TestBed.createComponent(AlertFilters);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#alert-area')).toBeNull();
    const rule = el.querySelector<HTMLSelectElement>('#alert-rule')!;
    expect(el.querySelector('label[for="alert-rule"]')?.textContent).toBe('Regla de detección');
    expect(rule.selectedIndex).toBe(0);
    expect(Array.from(rule.options, ({ text }) => text)).toEqual([
      'Todas las reglas',
      'Modificaciones reiteradas sobre un mismo campo',
      'Actividad fuera del horario institucional',
      'Contraseñas incorrectas reiteradas',
    ]);
    const queries: AlertQuery[] = [];
    fixture.componentInstance.apply.subscribe((query) => queries.push(query));
    for (const index of [1, 2, 3]) {
      rule.selectedIndex = index;
      rule.dispatchEvent(new Event('change', { bubbles: true }));
      el.querySelector('form')!.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
    }
    el.querySelector<HTMLButtonElement>('button[type="button"]')!.click();
    await fixture.whenStable();
    expect(queries.map((query) => query.reglaAnomaliaId)).toEqual([1, 2, 3, undefined]);
    expect(rule.selectedOptions[0].text).toBe('Todas las reglas');
  });
});
