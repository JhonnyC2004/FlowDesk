import { TestBed } from '@angular/core/testing';
import { PriorityBadge } from './priority-badge';
import type { Priority } from '../../core/models/enums';

describe('PriorityBadge', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PriorityBadge],
    }).compileComponents();
  });

  it('renders low priority with correct label and class', () => {
    const fixture = TestBed.createComponent(PriorityBadge);
    fixture.componentRef.setInput('priority', 'low');
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector('.badge');
    expect(badge).toBeTruthy();
    expect(badge.textContent?.trim()).toBe('Baja');
    expect(badge.classList.contains('low')).toBe(true);
  });

  it('renders medium priority with correct label and class', () => {
    const fixture = TestBed.createComponent(PriorityBadge);
    fixture.componentRef.setInput('priority', 'medium');
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector('.badge');
    expect(badge).toBeTruthy();
    expect(badge.textContent?.trim()).toBe('Media');
    expect(badge.classList.contains('medium')).toBe(true);
  });

  it('renders high priority with correct label and class', () => {
    const fixture = TestBed.createComponent(PriorityBadge);
    fixture.componentRef.setInput('priority', 'high');
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector('.badge');
    expect(badge).toBeTruthy();
    expect(badge.textContent?.trim()).toBe('Alta');
    expect(badge.classList.contains('high')).toBe(true);
  });

  it('defaults to low for invalid priority values', () => {
    const fixture = TestBed.createComponent(PriorityBadge);
    fixture.componentRef.setInput('priority', 'invalid' as Priority);
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector('.badge');
    expect(badge.textContent?.trim()).toBe('Baja');
    expect(badge.classList.contains('low')).toBe(true);
  });
});