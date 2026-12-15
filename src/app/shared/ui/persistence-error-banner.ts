import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import type { PersistenceError } from '../../core/services/flowdesk-store';

@Component({
  selector: 'app-persistence-error-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as err) {
      <div
        class="banner"
        role="alert"
        aria-live="assertive"
        [attr.aria-atomic]="true"
      >
        <div class="banner-content">
          <span class="banner-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </span>
          <p class="banner-message">{{ message() }}</p>
        </div>
      </div>
    }
  `,
  styles: [`
    .banner {
      position: fixed;
      top: var(--header-height);
      left: 0;
      right: 0;
      z-index: var(--z-banner);
      background: var(--color-danger-muted);
      border-bottom: 1px solid var(--color-danger);
      box-shadow: var(--shadow-md);
      animation: slideDown var(--transition-normal);
    }
    @media (max-width: 768px) {
      .banner {
        top: var(--header-height);
      }
    }
    .banner-content {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-6);
      max-width: 1200px;
      margin: 0 auto;
    }
    .banner-icon {
      flex-shrink: 0;
      color: var(--color-danger);
    }
    .banner-message {
      margin: 0;
      font-size: var(--font-size-sm);
      color: var(--color-fg);
      line-height: var(--line-height-normal);
      flex: 1;
    }
    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateY(-100%);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `],
})
export class PersistenceErrorBanner {
  error = input<PersistenceError | null>(null);

  protected message = computed(() => {
    const err = this.error();
    if (!err) return '';
    switch (err.kind) {
      case 'corrupt':
        return 'Los datos guardados están dañados. La aplicación ha iniciado con estado vacío. Sus datos no se han sobrescrito.';
      case 'incompatible-version':
        return `Versión de datos incompatible (v${err.foundVersion}). La aplicación ha iniciado con estado vacío.`;
      case 'unavailable':
        return 'No se puede acceder al almacenamiento local. Los cambios no se guardarán hasta que se restablezca el acceso.';
      case 'quota-exceeded':
        return 'Se ha agotado el espacio de almacenamiento. Los cambios recientes no se han guardado.';
      case 'invalid-data':
        return `Datos inválidos detectados (${err.reason}). La aplicación ha iniciado con estado vacío.`;
      default:
        return 'Error de persistencia desconocido.';
    }
  });
}