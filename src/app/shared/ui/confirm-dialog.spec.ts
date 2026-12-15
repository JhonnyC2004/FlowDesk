import { TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
    }).compileComponents();
  });

  it('renders dialog when open is true', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar eliminación');
    fixture.componentRef.setInput('message', '¿Está seguro de que desea eliminar este proyecto?');
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('.dialog');
    expect(dialog).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.dialog-title')?.textContent?.trim()).toBe('Confirmar eliminación');
    expect(fixture.nativeElement.querySelector('.dialog-message')?.textContent?.trim()).toBe('¿Está seguro de que desea eliminar este proyecto?');
  });

  it('does not render dialog when open is false', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', false);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('.dialog');
    expect(dialog).toBeFalsy();
    const overlay = fixture.nativeElement.querySelector('.dialog-overlay');
    expect(overlay).toBeFalsy();
  });

  it('emits confirmed when confirm button is clicked', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    fixture.componentRef.setInput('confirmLabel', 'Sí, eliminar');
    let confirmed = false;
    fixture.componentInstance.confirmed.subscribe(() => { confirmed = true; });
    fixture.detectChanges();
    const confirmBtn = fixture.nativeElement.querySelector('.dialog-btn-confirm');
    confirmBtn.click();
    expect(confirmed).toBe(true);
  });

  it('emits cancelled when cancel button is clicked', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    fixture.componentRef.setInput('cancelLabel', 'Cancelar');
    let cancelled = false;
    fixture.componentInstance.cancelled.subscribe(() => { cancelled = true; });
    fixture.detectChanges();
    const cancelBtn = fixture.nativeElement.querySelector('.dialog-btn-cancel');
    cancelBtn.click();
    expect(cancelled).toBe(true);
  });

  it('emits cancelled when backdrop is clicked', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    let cancelled = false;
    fixture.componentInstance.cancelled.subscribe(() => { cancelled = true; });
    fixture.detectChanges();
    const overlay = fixture.nativeElement.querySelector('.dialog-overlay');
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(cancelled).toBe(true);
  });

  it('does not emit cancelled when dialog content is clicked', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    let cancelled = false;
    fixture.componentInstance.cancelled.subscribe(() => { cancelled = true; });
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('.dialog');
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(cancelled).toBe(false);
  });

  it('emits cancelled when Escape key is pressed', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    let cancelled = false;
    fixture.componentInstance.cancelled.subscribe(() => { cancelled = true; });
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(cancelled).toBe(true);
  });

  it('emits cancelled only once when Escape is pressed multiple times', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    let cancelCount = 0;
    fixture.componentInstance.cancelled.subscribe(() => { cancelCount++; });
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(cancelCount).toBe(1);
  });

  it('applies danger variant class by default', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    fixture.detectChanges();
    const confirmBtn = fixture.nativeElement.querySelector('.dialog-btn-confirm');
    expect(confirmBtn.classList.contains('danger')).toBe(true);
  });

  it('applies primary variant class when variant is primary', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    fixture.componentRef.setInput('variant', 'primary');
    fixture.detectChanges();
    const confirmBtn = fixture.nativeElement.querySelector('.dialog-btn-confirm');
    expect(confirmBtn.classList.contains('primary')).toBe(true);
    expect(confirmBtn.classList.contains('danger')).toBe(false);
  });

  it('has role dialog and aria-modal attributes', () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Confirmar');
    fixture.componentRef.setInput('message', 'Mensaje');
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('.dialog');
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('dialog-title');
  });
});