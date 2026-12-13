import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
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

  it('shows no header before the first navigation ends', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-header')).toBeNull();
  });
});
