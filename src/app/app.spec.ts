import { TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, ActivatedRouteSnapshot, ParamMap } from '@angular/router';
import { App } from './app';
import { FlowDeskStore } from './core/services/flowdesk-store';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { of, Observable } from 'rxjs';

// Mock BreakpointObserver que permite configurar el resultado por query
class MockBreakpointObserver implements Partial<BreakpointObserver> {
  private matchMap = new Map<string, boolean>();

  reset() {
    this.matchMap.clear();
  }

  setMatch(query: string, matches: boolean) {
    this.matchMap.set(query, matches);
  }

  setMobile(matches: boolean) {
    this.setMatch('(max-width: 767px)', matches);
  }

  setTablet(matches: boolean) {
    this.setMatch('(min-width: 768px) and (max-width: 1023px)', matches);
  }

  observe(queries: string | string[]): Observable<BreakpointState> {
    const queryArray = Array.isArray(queries) ? queries : [queries];
    // Buscar la primera query que tengamos configurada
    for (const q of queryArray) {
      if (this.matchMap.has(q)) {
        const matches = this.matchMap.get(q)!;
        return of({ matches, breakpoints: { [q]: matches } });
      }
    }
    // Fallback: verificar si es mobile o tablet por patrón
    for (const q of queryArray) {
      if (q.includes('max-width: 767px')) {
        const matches = this.matchMap.get('(max-width: 767px)') ?? false;
        return of({ matches, breakpoints: { [q]: matches } });
      }
      if (q.includes('min-width: 768px') && q.includes('max-width: 1023px')) {
        const matches = this.matchMap.get('(min-width: 768px) and (max-width: 1023px)') ?? false;
        return of({ matches, breakpoints: { [q]: matches } });
      }
    }
    return of({ matches: false, breakpoints: {} });
  }
}

// Mock ActivatedRoute - usar type assertions para evitar errores de tipos complejos
function createMockActivatedRoute(): unknown {
  const paramMap = {
    has: () => false,
    get: () => null,
    getAll: () => [],
    keys: [],
  };
  const snapshot = {
    paramMap,
    url: [],
    params: {},
    queryParams: {},
    fragment: null,
    data: {},
    outlet: 'primary',
    component: null,
    routeConfig: null,
    root: { paramMap, url: [], params: {}, queryParams: {}, fragment: null, data: {}, outlet: 'primary', component: null, routeConfig: null },
    parent: null,
    firstChild: null,
    children: [],
    pathFromRoot: [],
    title: undefined,
  };
  return {
    snapshot,
    params: of({}),
    queryParams: of({}),
    fragment: of(null),
    data: of({}),
    outlet: 'primary',
    component: null,
    routeConfig: null,
    root: snapshot,
    parent: null,
    firstChild: null,
    children: [],
    pathFromRoot: [],
    paramMap: of(paramMap),
    queryParamMap: of(paramMap),
    toString() { return '/'; }
  };
}

describe('App', () => {
  const mockBreakpointObserver = new MockBreakpointObserver();

  beforeEach(() => {
    mockBreakpointObserver.reset();
  });

  async function configureTestingModule() {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: FlowDeskStore,
          useValue: {
            persistenceError: () => null,
            projects: () => [],
            tasks: () => [],
            dashboardStats: () => ({
              activeProjects: 0,
              completedProjects: 0,
              pendingTasks: 0,
              inProgressTasks: 0,
              completedTasks: 0,
              totalFocusSeconds: 0,
              progressByProject: {},
            }),
          },
        },
        { provide: BreakpointObserver, useValue: mockBreakpointObserver },
        { provide: ActivatedRoute, useValue: createMockActivatedRoute() },
      ],
    }).compileComponents();
  }

  beforeEach(async () => {
    await configureTestingModule();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renders FlowDesk brand in sidebar', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.sidebar-brand-text')?.textContent).toBe('FlowDesk');
  });

  it('renders navigation items in sidebar', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Dashboard');
    expect(compiled.textContent).toContain('Proyectos');
    expect(compiled.textContent).toContain('Foco');
  });

  it('shows the persistence banner when the store reports an error', () => {
    TestBed.overrideProvider(FlowDeskStore, {
      useValue: { persistenceError: () => ({ kind: 'corrupt' }) },
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-persistence-error-banner .banner')).toBeTruthy();
  });

  describe('F4-017: inert attribute on sidebar', () => {
    it('does not render inert attribute when sidebar is open on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.hasAttribute('inert')).toBe(false);
    });

    it('does not render inert attribute on desktop regardless of sidebar state', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(false);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.hasAttribute('inert')).toBe(false);
    });

    it('renders inert attribute when sidebar is closed on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.hasAttribute('inert')).toBe(true);
    });

    it('never renders inert="false" string value', () => {
      mockBreakpointObserver.setMobile(false);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.getAttribute('inert')).toBeNull();
    });
  });

  describe('F4-018: breakpoints match CSS media queries', () => {
    it('isHandset is true below 768px (mobile)', () => {
      mockBreakpointObserver.setMobile(true);
      mockBreakpointObserver.setTablet(false);
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const app = fixture.componentInstance;
      expect(app.isHandset()).toBe(true);
      expect(app.isTablet()).toBe(false);
    });

    it('isTablet is true between 768px and 1023px (tablet)', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(true);
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const app = fixture.componentInstance;
      expect(app.isHandset()).toBe(false);
      expect(app.isTablet()).toBe(true);
    });

    it('both isHandset and isTablet are false at 1024px and above (desktop)', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(false);
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const app = fixture.componentInstance;
      expect(app.isHandset()).toBe(false);
      expect(app.isTablet()).toBe(false);
    });

    it('sidebar is not collapsed on desktop', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(false);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.classList.contains('collapsed')).toBe(false);
    });

    it('sidebar is collapsed on tablet when closed', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.classList.contains('collapsed')).toBe(true);
    });

    it('sidebar is not collapsed on tablet when open', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.classList.contains('collapsed')).toBe(false);
    });

    it('sidebar is not collapsed on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      mockBreakpointObserver.setTablet(false);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.classList.contains('collapsed')).toBe(false);
    });
  });

  describe('F4-004: drawer accessibility', () => {
    it('aria-hidden is true when sidebar is closed on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.getAttribute('aria-hidden')).toBe('true');
    });

    it('aria-hidden is false when sidebar is open on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.getAttribute('aria-hidden')).toBe('false');
    });

    it('aria-hidden is false on desktop', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(false);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const sidebar = fixture.nativeElement.querySelector('#sidebar');
      expect(sidebar.getAttribute('aria-hidden')).toBe('false');
    });

    it('hamburger aria-expanded reflects sidebar state', () => {
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const hamburger = fixture.nativeElement.querySelector('.hamburger');
      expect(hamburger.getAttribute('aria-expanded')).toBe('true');

      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      expect(hamburger.getAttribute('aria-expanded')).toBe('false');
    });

    it('hamburger aria-label changes based on sidebar state', () => {
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const hamburger = fixture.nativeElement.querySelector('.hamburger');
      expect(hamburger.getAttribute('aria-label')).toBe('Cerrar menú de navegación');

      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      expect(hamburger.getAttribute('aria-label')).toBe('Abrir menú de navegación');
    });

    it('hamburger has aria-controls pointing to sidebar', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const hamburger = fixture.nativeElement.querySelector('.hamburger');
      expect(hamburger.getAttribute('aria-controls')).toBe('sidebar');
    });

    it('navigation links have tabindex -1 when sidebar is closed on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('.sidebar-link');
      links.forEach((link: HTMLAnchorElement) => {
        expect(link.getAttribute('tabindex')).toBe('-1');
      });
    });

    it('navigation links have tabindex 0 when sidebar is open on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const links = fixture.nativeElement.querySelectorAll('.sidebar-link');
      links.forEach((link: HTMLAnchorElement) => {
        expect(link.getAttribute('tabindex')).toBe('0');
      });
    });

    it('brand link has tabindex -1 when sidebar is closed on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const brandLink = fixture.nativeElement.querySelector('.sidebar-brand');
      expect(brandLink.getAttribute('tabindex')).toBe('-1');
    });

    it('brand link has tabindex 0 when sidebar is open on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const brandLink = fixture.nativeElement.querySelector('.sidebar-brand');
      expect(brandLink.getAttribute('tabindex')).toBe('0');
    });

    it('backdrop is present when sidebar is open on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const backdrop = fixture.nativeElement.querySelector('.sidebar-backdrop');
      expect(backdrop).toBeTruthy();
    });

    it('closes the sidebar when the backdrop is clicked', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const backdrop = fixture.nativeElement.querySelector('.sidebar-backdrop') as HTMLElement;
      backdrop.click();
      fixture.detectChanges();
      expect(fixture.componentInstance.sidebarOpen()).toBe(false);
    });

    it('backdrop is absent when sidebar is closed on mobile', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(false);
      fixture.detectChanges();
      const backdrop = fixture.nativeElement.querySelector('.sidebar-backdrop');
      expect(backdrop).toBeFalsy();
    });

    it('backdrop is absent on desktop', () => {
      mockBreakpointObserver.setMobile(false);
      mockBreakpointObserver.setTablet(false);
      const fixture = TestBed.createComponent(App);
      fixture.componentInstance.sidebarOpen.set(true);
      fixture.detectChanges();
      const backdrop = fixture.nativeElement.querySelector('.sidebar-backdrop');
      expect(backdrop).toBeFalsy();
    });

    it('Escape key closes sidebar and restores focus to hamburger', () => {
      mockBreakpointObserver.setMobile(true);
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      const hamburger = compiled.querySelector('.hamburger') as HTMLButtonElement;
      const sidebar = compiled.querySelector('#sidebar') as HTMLElement;
      hamburger.style.display = 'inline-flex';

      hamburger.click();
      fixture.detectChanges();
      expect(sidebar.classList.contains('open')).toBe(true);

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();
      expect(sidebar.classList.contains('open')).toBe(false);
      expect(document.activeElement).toBe(hamburger);
    });
  });
});