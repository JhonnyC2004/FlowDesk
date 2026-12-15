import { Component, inject, signal, computed, effect, OnDestroy, HostListener, ViewChild, ElementRef } from '@angular/core';
import { RouterOutlet, RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import { FlowDeskStore, type PersistenceError } from './core/services/flowdesk-store';
import { PersistenceErrorBanner } from './shared/ui/persistence-error-banner';

// Media queries que coinciden exactamente con app.css
const MOBILE_QUERY = '(max-width: 767px)';
const TABLET_QUERY = '(min-width: 768px) and (max-width: 1023px)';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterModule, PersistenceErrorBanner],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  private store = inject(FlowDeskStore);
  private router = inject(Router);
  private breakpointObserver = inject(BreakpointObserver);
  private routerSub?: Subscription;

  @ViewChild('hamburger') hamburger?: ElementRef<HTMLButtonElement>;

  public readonly sidebarOpen = signal(false);
  protected readonly currentRoute = signal('');

  protected readonly persistenceError = this.store.persistenceError;

  public readonly isHandset = toSignal(
    this.breakpointObserver.observe([MOBILE_QUERY]).pipe(map((result) => result.matches)),
    { initialValue: false },
  );

  public readonly isTablet = toSignal(
    this.breakpointObserver.observe([TABLET_QUERY]).pipe(map((result) => result.matches)),
    { initialValue: false },
  );

  protected readonly navigationItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/projects', label: 'Proyectos', icon: 'folder' },
    { path: '/focus', label: 'Foco', icon: 'target' },
  ] as const;

  protected readonly headerHeight = 56;

  constructor() {
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentRoute.set(event.urlAfterRedirects);
        this.sidebarOpen.set(false);
      });
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  protected isActive(path: string): boolean {
    if (path === '/dashboard') {
      return this.currentRoute() === '/dashboard';
    }
    return this.currentRoute().startsWith(path);
  }

  protected getPageTitle(): string {
    const route = this.currentRoute();
    if (route === '/dashboard') return 'Dashboard';
    if (route.startsWith('/projects/') && route.endsWith('/kanban')) return 'Tablero Kanban';
    if (route === '/projects' || route.startsWith('/projects/')) return 'Proyectos';
    if (route === '/focus' || route.startsWith('/focus/')) return 'Foco';
    return 'FlowDesk';
  }

  protected hamburgerAriaLabel(): string {
    return this.sidebarOpen() ? 'Cerrar menú de navegación' : 'Abrir menú de navegación';
  }

  @HostListener('document:keydown.escape', ['$event'])
  protected onEscapeKey(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (this.sidebarOpen() && !keyboardEvent.defaultPrevented) {
      this.closeSidebar();
      this.hamburger?.nativeElement?.focus();
    }
  }
}