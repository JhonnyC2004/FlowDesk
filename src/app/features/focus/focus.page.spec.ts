import { TestBed } from '@angular/core/testing';
import { FocusPage } from './focus.page';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { ActivatedRoute } from '@angular/router';

describe('FocusPage', () => {
  const mockStore = {
    projects: () => [
      { id: 'p1', name: 'Test Project', description: '', technologies: [], createdAt: '' },
    ],
    tasks: () => [
      { id: 't1', title: 'Focus Task', description: 'Task for focus', priority: 'high', status: 'in-progress', projectId: 'p1' },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FocusPage],
      providers: [
        { provide: FlowDeskStore, useValue: mockStore },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map() } } },
      ],
    }).compileComponents();
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(FocusPage);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows task selector when no task selected', () => {
    const fixture = TestBed.createComponent(FocusPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Modo Foco');
    expect(compiled.textContent).toContain('Selecciona una tarea');
    expect(compiled.textContent).toContain('Focus Task');
  });

  it('shows timer placeholder when task is selected via route param', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [FocusPage],
      providers: [
        { provide: FlowDeskStore, useValue: mockStore },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['taskId', 't1']]) } } },
      ],
    });
    const fixture = TestBed.createComponent(FocusPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Focus Task');
    expect(compiled.textContent).toContain('25:00');
    // Timer controls should be disabled placeholders
    expect(compiled.textContent).toContain('Iniciar');
    expect(compiled.textContent).toContain('Reiniciar');
  });

  it('shows empty state when no tasks available', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [FocusPage],
      providers: [
        { provide: FlowDeskStore, useValue: { projects: () => [], tasks: () => [] } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map() } } },
      ],
    });
    const fixture = TestBed.createComponent(FocusPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Sin tareas disponibles');
  });

  it('renders timer controls as disabled', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [FocusPage],
      providers: [
        { provide: FlowDeskStore, useValue: mockStore },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['taskId', 't1']]) } } },
      ],
    });
    const fixture = TestBed.createComponent(FocusPage);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('.timer-controls button');
    expect(buttons.length).toBe(2);
    buttons.forEach((btn: HTMLButtonElement) => {
      expect(btn.disabled).toBe(true);
    });
  });

  it('does not have timer logic (no timer state in template)', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [FocusPage],
      providers: [
        { provide: FlowDeskStore, useValue: mockStore },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['taskId', 't1']]) } } },
      ],
    });
    const fixture = TestBed.createComponent(FocusPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    // Timer state elements (Pausar, Finalizar) should not be present
    expect(compiled.textContent).not.toContain('Pausar');
    expect(compiled.textContent).not.toContain('Finalizar');
  });
});