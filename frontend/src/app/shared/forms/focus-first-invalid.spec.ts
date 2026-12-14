import { focusFirstInvalid } from './focus-first-invalid';

describe('focusFirstInvalid', () => {
  let root: HTMLElement;
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

  beforeEach(() => {
    root = document.createElement('div');
    document.body.appendChild(root);
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    root.remove();
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('scrolls to the first invalid control and focuses it', async () => {
    root.innerHTML = `
      <input formcontrolname="name" class="ng-valid" />
      <input formcontrolname="title" class="ng-invalid" />
      <input formcontrolname="date" class="ng-invalid" />`;
    const [, title] = root.querySelectorAll('input');

    focusFirstInvalid(root);
    await settle();

    expect(title.scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
    expect(document.activeElement).toBe(title);
  });

  it('focuses the input inside a custom field component', async () => {
    root.innerHTML = `<app-field formcontrolname="name" class="ng-invalid"><label>Nom <input /></label></app-field>`;

    focusFirstInvalid(root);
    await settle();

    expect(document.activeElement).toBe(root.querySelector('input'));
  });

  it('without an invalid control, goes to a field marked aria-invalid or to the error message', async () => {
    root.innerHTML = `<p>Text</p><p class="missatge error">L’hora de fi ha de ser posterior a la d’inici</p>`;

    focusFirstInvalid(root);
    await settle();

    expect(root.querySelector('.error')!.scrollIntoView).toHaveBeenCalled();
  });

  it('does nothing when there is nothing to fix', async () => {
    root.innerHTML = `<input formcontrolname="name" class="ng-valid" />`;

    focusFirstInvalid(root);
    await settle();

    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });
});
