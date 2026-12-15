import { TestBed } from '@angular/core/testing';
import { PersistenceErrorBanner } from './persistence-error-banner';
import type { PersistenceError } from '../../core/services/flowdesk-store';

describe('PersistenceErrorBanner', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PersistenceErrorBanner],
    }).compileComponents();
  });

  it('does not render when error is null', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    fixture.componentRef.setInput('error', null);
    fixture.detectChanges();
    const banner = fixture.nativeElement.querySelector('.banner');
    expect(banner).toBeFalsy();
  });

  it('renders banner when error is provided', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'corrupt' };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const banner = fixture.nativeElement.querySelector('.banner');
    expect(banner).toBeTruthy();
    expect(banner.getAttribute('role')).toBe('alert');
    expect(banner.getAttribute('aria-live')).toBe('assertive');
  });

  it('shows correct message for corrupt error', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'corrupt' };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const message = fixture.nativeElement.querySelector('.banner-message');
    expect(message.textContent).toContain('dañados');
    expect(message.textContent).toContain('estado vacío');
  });

  it('shows correct message for incompatible-version error', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'incompatible-version', foundVersion: 99 };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const message = fixture.nativeElement.querySelector('.banner-message');
    expect(message.textContent).toContain('incompatible');
    expect(message.textContent).toContain('v99');
  });

  it('shows correct message for unavailable error', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'unavailable' };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const message = fixture.nativeElement.querySelector('.banner-message');
    expect(message.textContent).toContain('almacenamiento local');
  });

  it('shows correct message for quota-exceeded error', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'quota-exceeded' };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const message = fixture.nativeElement.querySelector('.banner-message');
    expect(message.textContent).toContain('agotado');
  });

  it('shows correct message for invalid-data error', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'invalid-data', reason: 'invalid-reference' };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const message = fixture.nativeElement.querySelector('.banner-message');
    expect(message.textContent).toContain('inválidos');
    expect(message.textContent).toContain('invalid-reference');
  });

  it('does not render dismiss or retry buttons', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'corrupt' };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('.banner-btn');
    expect(buttons.length).toBe(0);
  });

  it('has banner icon with danger color', () => {
    const fixture = TestBed.createComponent(PersistenceErrorBanner);
    const error: PersistenceError = { kind: 'corrupt' };
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    const icon = fixture.nativeElement.querySelector('.banner-icon svg');
    expect(icon).toBeTruthy();
    expect(icon.getAttribute('stroke')).toBe('currentColor');
  });
});