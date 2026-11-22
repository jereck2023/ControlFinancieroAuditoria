import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Session, SessionEnd } from '../../core/auth/session';
import { testToken } from '../../core/auth/testing/jwt-fixture';
import { QueryMemory } from './query-memory';

describe('Aislamiento de los criterios de consulta', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    sessionStorage.clear();
  });

  it.each<SessionEnd>(['logout', 'expired', 'unauthorized', 'password-changed', 'access-changed'])(
    'borra los criterios al terminar por %s e impide que un componente anterior los reponga',
    (reason) => {
      const session = TestBed.inject(Session);
      session.start(testToken());
      const memory = TestBed.inject(QueryMemory);
      const previous = memory.generation;
      memory.write('usuarios', { search: 'consulta anterior', page: 3 }, previous);
      session.end(reason);
      memory.write('usuarios', { search: 'destrucción tardía' }, previous);
      expect(memory.read('usuarios')).toBeUndefined();
      session.start(testToken());
      expect(memory.read('usuarios')).toBeUndefined();
      memory.write('usuarios', { search: 'sesión nueva' }, memory.generation);
      memory.write('usuarios', { search: 'sesión anterior' }, previous);
      expect(memory.read('usuarios')).toEqual({ search: 'sesión nueva' });
      expect(sessionStorage.length).toBe(1);
    },
  );

  it('separa ámbitos y evita mutar los criterios almacenados por referencia', () => {
    const memory = TestBed.inject(QueryMemory);
    const query = { pagina: 2, tamanoPagina: 50 };
    memory.write('historial', query, memory.generation);
    query.pagina = 1;
    const restored = memory.read<typeof query>('historial')!;
    expect(restored.pagina).toBe(2);
    restored.pagina = 3;
    expect(memory.read('historial')).toEqual({ pagina: 2, tamanoPagina: 50 });
    expect(memory.read('bitacora')).toBeUndefined();
    expect(memory.read('documentos/11/registros')).toBeUndefined();
  });
});
