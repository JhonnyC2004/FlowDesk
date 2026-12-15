import { TestBed } from '@angular/core/testing';
import { ProjectListPage } from './project-list.page';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { provideRouter } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

describe('ProjectListPage', () => {
  const mockStore = {
    projects: () => [
      {
        id: 'p1',
        name: 'Test Project',
        description: 'Description',
        technologies: ['Angular', 'TypeScript'],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    tasks: () => [
      { id: 't1', projectId: 'p1', status: 'completed' },
      { id: 't2', projectId: 'p1', status: 'pending' },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectListPage],
      providers: [
        provideRouter([]),
        { provide: FlowDeskStore, useValue: mockStore },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map() } } },
      ],
    }).compileComponents();
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(ProjectListPage);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders project card with name and progress', () => {
    const fixture = TestBed.createComponent(ProjectListPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Test Project');
    expect(compiled.textContent).toContain('50%');
  });

  it('renders empty state when no projects', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ProjectListPage],
      providers: [
        provideRouter([]),
        { provide: FlowDeskStore, useValue: { projects: () => [], tasks: () => [] } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map() } } },
      ],
    });
    const fixture = TestBed.createComponent(ProjectListPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Sin proyectos');
  });

  it('does not render create project button', () => {
    const fixture = TestBed.createComponent(ProjectListPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    // The "Nuevo proyecto" button should not exist (moved to F5)
    expect(compiled.textContent).not.toContain('Nuevo proyecto');
  });

  it('renders edit and delete buttons as disabled', () => {
    const fixture = TestBed.createComponent(ProjectListPage);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('.project-card-actions button');
    expect(buttons.length).toBe(2);
    expect(buttons[0].disabled).toBe(true); // Editar
    expect(buttons[1].disabled).toBe(true); // Eliminar
  });

  it('renders Abrir tablero as a link', () => {
    const fixture = TestBed.createComponent(ProjectListPage);
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll('.project-card-actions a');
    expect(links.length).toBe(1);
    expect(links[0].textContent).toContain('Abrir tablero');
  });
});