import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as L from 'leaflet';
import { MapImageLoader } from '../map-image.service';
import { MapPin, PinPicker } from './pin-picker';

@Component({
  imports: [PinPicker],
  template: `<app-pin-picker
    imageUrl="https://exemple.cat/mapa.jpg"
    name="Yrrossa"
    [pin]="pin()"
    [editable]="editable()"
    (picked)="picked.set($event)"
  />`,
})
class Host {
  readonly pin = signal<MapPin | null>(null);
  readonly editable = signal(true);
  readonly picked = signal<MapPin | null>(null);
}

describe('PinPicker', () => {
  const SIZE = { width: 1200, height: 600 };

  async function render() {
    TestBed.configureTestingModule({
      providers: [{ provide: MapImageLoader, useValue: { size: () => Promise.resolve(SIZE) } }],
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    await fixture.whenStable();
    const picker = fixture.debugElement.children[0].componentInstance as PinPicker;
    return { fixture, host: fixture.componentInstance, picker, page: fixture.nativeElement as HTMLElement };
  }

  it('without a pin, shows only the map', async () => {
    const { page } = await render();

    expect(page.querySelector('.leaflet-container')).not.toBeNull();
    expect(page.querySelector('.pin')).toBeNull();
  });

  it('shows the pin it receives', async () => {
    const { fixture, host, page } = await render();

    host.pin.set({ mapX: 41.5, mapY: 52 });
    await fixture.whenStable();

    expect(page.querySelectorAll('.pin')).toHaveLength(1);
  });

  it('editable: clicking emits the position in percent', async () => {
    const { host, picker } = await render();

    picker.clicked(L.latLng(450, 600), SIZE);

    expect(host.picked()).toEqual({ mapX: 50, mapY: 25 });
  });

  it('not editable: clicking does nothing', async () => {
    const { fixture, host, picker } = await render();
    host.editable.set(false);
    await fixture.whenStable();

    picker.clicked(L.latLng(450, 600), SIZE);

    expect(host.picked()).toBeNull();
  });

  it('describes what the map is for', async () => {
    const { fixture, host, page } = await render();
    expect(page.querySelector('.minimapa')?.getAttribute('aria-label')).toBe('Mapa per situar Yrrossa: clica on és');

    host.editable.set(false);
    await fixture.whenStable();
    expect(page.querySelector('.minimapa')?.getAttribute('aria-label')).toBe('Yrrossa al mapa');
  });
});