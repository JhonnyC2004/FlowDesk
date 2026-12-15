import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { FlowDeskStore } from './core/services/flowdesk-store';
import { ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';

/** Guard to validate project existence for /projects/:projectId routes */
function projectExistsGuard(route: ActivatedRouteSnapshot): boolean | UrlTree {
  const store = inject(FlowDeskStore);
  const router = inject(Router);

  const projectId = route.paramMap.get('projectId');
  if (!projectId) {
    return router.createUrlTree(['/projects']);
  }

  const project = store.projects().find((p) => p.id === projectId);
  if (!project) {
    return router.createUrlTree(['/projects']);
  }

  return true;
}

/** Guard to redirect /projects/:projectId to its kanban board */
function projectRedirectGuard(route: ActivatedRouteSnapshot): boolean | UrlTree {
  const store = inject(FlowDeskStore);
  const router = inject(Router);

  const projectId = route.paramMap.get('projectId');
  if (!projectId) {
    return router.createUrlTree(['/projects']);
  }

  const project = store.projects().find((p) => p.id === projectId);
  if (!project) {
    return router.createUrlTree(['/projects']);
  }

  return router.createUrlTree(['/projects', projectId, 'kanban']);
}

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },

  {
    path: 'projects',
    loadComponent: () => import('./features/projects/project-list.page').then((m) => m.ProjectListPage),
  },

  {
    path: 'projects/:projectId',
    loadComponent: () => import('./features/projects/project-list.page').then((m) => m.ProjectListPage),
    canActivate: [projectRedirectGuard],
  },

  {
    path: 'projects/:projectId/kanban',
    loadComponent: () => import('./features/kanban/kanban.page').then((m) => m.KanbanPage),
    canActivate: [projectExistsGuard],
  },

  {
    path: 'focus',
    loadComponent: () => import('./features/focus/focus.page').then((m) => m.FocusPage),
  },

  {
    path: 'focus/:taskId',
    loadComponent: () => import('./features/focus/focus.page').then((m) => m.FocusPage),
  },

  { path: '**', redirectTo: 'dashboard' },
];