import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AUTH_GATEWAY } from '../../auth/auth-gateway';
import { FakeAuthGateway } from '../../auth/testing/fake-auth-gateway';
import { Header } from './header';

const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('Header', () => {
  let gateway: FakeAuthGateway;

  async function render() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AUTH_GATEWAY, useValue: gateway },
      ],
    });
    const fixture = TestBed.createComponent(Header);
    await settle();
    return fixture;
  }

  beforeEach(() => {
    gateway = new FakeAuthGateway();
  });

  it('without a session, only shows the logo', async () => {
    const fixture = await render();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const logo = element.querySelector('.logo')!;
    expect(logo.getAttribute('href')).toBe('/campanyes');
    expect(logo.getAttribute('aria-label')).toBe('De Daus i Aventures, inici');
    expect(element.querySelector('.perfil')).toBeNull();
  });

  it('shows the app logo as a decorative image inside the link', async () => {
    const fixture = await render();
    await fixture.whenStable();

    const img = (fixture.nativeElement as HTMLElement).querySelector<HTMLImageElement>('.logo img')!;
    expect(img.getAttribute('src')).toBe('marca/logo-dda-capcalera.png');
    expect(img.getAttribute('alt')).toBe('');
  });

  it('with a session, shows the name with the link to the profile', async () => {
    gateway.user = { uid: 'uid-1', email: 'miquel@example.com' };
    const fixture = await render();
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/me`)
      .flush({ id: 'uid-1', name: 'Miquel', avatarUrl: null, isAdmin: false });
    await settle();
    await fixture.whenStable();

    const link = (fixture.nativeElement as HTMLElement).querySelector('.perfil')!;
    expect(link.textContent?.trim()).toBe('Miquel');
    expect(link.getAttribute('href')).toBe('/perfil');
  });
});