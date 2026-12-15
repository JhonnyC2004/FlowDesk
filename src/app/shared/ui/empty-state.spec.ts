import { TestBed } from '@angular/core/testing';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyState],
    }).compileComponents();
  });

  it('renders title and description', () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'Sin proyectos');
    fixture.componentRef.setInput('description', 'Crea tu primer proyecto para empezar.');
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.querySelector('.empty-title')?.textContent?.trim()).toBe('Sin proyectos');
    expect(compiled.querySelector('.empty-description')?.textContent?.trim()).toBe('Crea tu primer proyecto para empezar.');
  });

  it('renders action button when actionLabel is provided', () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'Sin tareas');
    fixture.componentRef.setInput('description', 'No hay tareas en este proyecto.');
    fixture.componentRef.setInput('actionLabel', 'Crear tarea');
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.empty-action');
    expect(button).toBeTruthy();
    expect(button.textContent?.trim()).toBe('Crear tarea');
  });

  it('emits action when button is clicked', () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'Sin proyectos');
    fixture.componentRef.setInput('description', 'Descripción');
    fixture.componentRef.setInput('actionLabel', 'Acción');
    let emitted = false;
    fixture.componentInstance.action.subscribe(() => { emitted = true; });
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.empty-action');
    button.click();
    expect(emitted).toBe(true);
  });

  it('does not render action button when actionLabel is not provided', () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'Sin proyectos');
    fixture.componentRef.setInput('description', 'Descripción');
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.empty-action');
    expect(button).toBeFalsy();
  });

  it('renders icon when provided', () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'Sin proyectos');
    fixture.componentRef.setInput('description', 'Descripción');
    fixture.componentRef.setInput('icon', 'project');
    fixture.detectChanges();
    const icon = fixture.nativeElement.querySelector('.empty-icon svg');
    expect(icon).toBeTruthy();
  });

  it('does not render icon when icon is default', () => {
    const fixture = TestBed.createComponent(EmptyState);
    fixture.componentRef.setInput('title', 'Sin proyectos');
    fixture.componentRef.setInput('description', 'Descripción');
    fixture.detectChanges();
    const iconContainer = fixture.nativeElement.querySelector('.empty-icon');
    expect(iconContainer).toBeFalsy();
  });
});