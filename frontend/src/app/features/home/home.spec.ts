import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Session } from '../../core/auth/session';
import { ROLES } from '../../core/auth/roles';
import { AppShell } from '../../layout/app-shell';
import { Home } from './home';

describe('Accesos de Inicio en el orden del menú', () => {
  afterEach(() => TestBed.resetTestingModule());

  const cases = Array.from({ length: (1 << ROLES.length) - 1 }, (_, index) => ({
    roles: ROLES.filter((_, bit) => ((index + 1) & (1 << bit)) !== 0),
  }));

  it.each(cases)('conserva orden, permisos y dos columnas para $roles', async ({ roles }) => {
    TestBed.configureTestingModule({
      imports: [Home, AppShell],
      providers: [
        provideRouter([]),
        {
          provide: Session,
          useValue: {
            identity: signal({
              roles,
              username: 'Usuario de prueba',
              mustChangePassword: false,
              expiresAt: Date.now() + 60000,
            }),
            end: vi.fn(),
          },
        },
      ],
    });
    const shell = TestBed.createComponent(AppShell);
    const home = TestBed.createComponent(Home);
    await shell.whenStable();
    await home.whenStable();
    const menu = shell.nativeElement as HTMLElement;
    const page = home.nativeElement as HTMLElement;
    const menuLinks = [...menu.querySelectorAll('nav a')]
      .map((link) => link.getAttribute('href'))
      .filter((href) => href !== '/inicio' && href !== '/importar-excel');
    const grid = page.querySelector('.row.g-4')!;
    const cards = [...grid.querySelectorAll('a')];

    expect(cards.map((link) => link.getAttribute('href'))).toEqual(menuLinks);
    expect(cards.length).toBeGreaterThan(0);
    expect(grid.children.length).toBe(cards.length);
    for (const card of cards) {
      expect(card.parentElement?.className).toBe('col-md-6');
      expect(card.className).toBe('panel panel-body d-block h-100 text-decoration-none');
      expect(card.querySelector('h2')?.textContent?.trim()).toBeTruthy();
      expect(card.querySelector('p.text-secondary.mb-0')?.textContent?.trim()).toBeTruthy();
    }
    expect(grid.querySelector('a[href="/inicio"]')).toBeNull();
    expect(grid.querySelector('a[href="/deteccion-anomalias"]')).toBeNull();
  });
});
