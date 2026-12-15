import { TestBed } from '@angular/core/testing';
import { KanbanPage } from './kanban.page';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { ActivatedRoute, Router } from '@angular/router';
import { vi } from 'vitest';

describe('KanbanPage', () => {
  const mockStore = {
    projects: () => [
      { id: 'p1', name: 'Test Project', description: '', technologies: [], createdAt: '' },
    ],
    tasks: () => [
      { id: 't1', title: 'Task 1', description: '', priority: 'high', status: 'pending', projectId: 'p1' },
      { id: 't2', title: 'Task 2', description: '', priority: 'medium', status: 'in-progress', projectId: 'p1' },
      { id: 't3', title: 'Task 3', description: '', priority: 'low', status: 'completed', projectId: 'p1' },
    ],
  };

  const createMockRouter = () => ({
    navigate: vi.fn().mockResolvedValue(true),
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KanbanPage],
      providers: [
        { provide: FlowDeskStore, useValue: mockStore },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['projectId', 'p1']]) } } },
        { provide: Router, useValue: createMockRouter() },
      ],
    }).compileComponents();
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(KanbanPage);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders three columns', () => {
    const fixture = TestBed.createComponent(KanbanPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Pendiente');
    expect(compiled.textContent).toContain('En progreso');
    expect(compiled.textContent).toContain('Completada');
  });

  it('renders tasks in correct columns', () => {
    const fixture = TestBed.createComponent(KanbanPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Task 1');
    expect(compiled.textContent).toContain('Task 2');
    expect(compiled.textContent).toContain('Task 3');
  });

  it('shows empty state for non-existent project', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [KanbanPage],
      providers: [
        { provide: FlowDeskStore, useValue: { projects: () => [], tasks: () => [] } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['projectId', 'missing']]) } } },
        { provide: Router, useValue: createMockRouter() },
      ],
    });
    const fixture = TestBed.createComponent(KanbanPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Proyecto no encontrado');
  });

  it('does not render create task button', () => {
    const fixture = TestBed.createComponent(KanbanPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).not.toContain('Nueva tarea');
  });

  it('renders edit and delete task buttons as disabled', () => {
    const fixture = TestBed.createComponent(KanbanPage);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('.task-footer button');
    expect(buttons.length).toBe(6); // 3 tasks * 2 buttons each
    buttons.forEach((btn: HTMLButtonElement) => {
      expect(btn.disabled).toBe(true);
    });
  });
});