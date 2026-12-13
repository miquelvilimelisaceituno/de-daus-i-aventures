import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App, SPLASH_FADE_MS } from './app';
import { AUTH_GATEWAY } from './auth/auth-gateway';
import { FakeAuthGateway } from './auth/testing/fake-auth-gateway';

@Component({ template: '' })
class EmptyPage {}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      // La capçalera fa servir l'AuthService: cal el gateway fals i l'HttpClient de proves.
      providers: [
        provideRouter([
          { path: 'pagina', component: EmptyPage },
          { path: 'protegida', component: EmptyPage, canActivate: [() => inject(Router).parseUrl('/pagina')] },
          { path: 'tancada', component: EmptyPage, canActivate: [() => false] },
          { path: 'entrada', component: EmptyPage, data: { capcalera: false } },
          { path: 'pare', children: [{ path: 'fill', component: EmptyPage, data: { capcalera: false } }] },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AUTH_GATEWAY, useValue: new FakeAuthGateway() },
      ],
    }).compileComponents();
  });

  async function renderAt(url: string) {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the header on a normal page', async () => {
    const element = await renderAt('/pagina');

    expect(element.querySelector('app-header')).not.toBeNull();
  });

  it('hides the header on a route with capcalera: false', async () => {
    const element = await renderAt('/entrada');

    expect(element.querySelector('app-header')).toBeNull();
  });

  it('reads the flag from the deepest child route', async () => {
    const element = await renderAt('/pare/fill');

    expect(element.querySelector('app-header')).toBeNull();
  });

  describe('welcome screen (D64)', () => {
    let splash: HTMLElement;

    beforeEach(() => {
      splash = document.createElement('div');
      splash.id = 'benvinguda';
      document.body.append(splash);
    });

    afterEach(() => splash.remove());

    it('stays until the first navigation ends', () => {
      TestBed.createComponent(App);

      expect(splash.classList.contains('tancada')).toBe(false);
      expect(splash.isConnected).toBe(true);
    });

    it('fades out after the first navigation and is then removed', async () => {
      await renderAt('/pagina');

      expect(splash.classList.contains('tancada')).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, SPLASH_FADE_MS + 50));
      expect(splash.isConnected).toBe(false);
    });

    it('waits for the page a guard redirects to', async () => {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl('/protegida');
      await fixture.whenStable();

      expect(TestBed.inject(Router).url).toBe('/pagina');
      expect(splash.classList.contains('tancada')).toBe(true);
    });

    it('goes away when a guard blocks the first navigation', async () => {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl('/tancada');
      await fixture.whenStable();

      expect(splash.classList.contains('tancada')).toBe(true);
    });

    it('also goes away when the first navigation fails', async () => {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl('/no-existeix').catch(() => undefined);
      await fixture.whenStable();

      expect(splash.classList.contains('tancada')).toBe(true);
    });
  });

  it('shows no header before the first navigation ends', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-header')).toBeNull();
  });
});
