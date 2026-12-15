import { Component, ChangeDetectionStrategy, input, output, effect, inject, ElementRef, ViewChild, computed, HostListener } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkTrapFocus],
  template: `
    @if (open()) {
      <div class="dialog-overlay" (click)="onBackdropClick($event)" aria-hidden="true"></div>
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        [cdkTrapFocus]="true"
        [cdkTrapFocusAutoCapture]="true"
        #dialogEl
      >
        <header class="dialog-header">
          <h2 id="dialog-title" class="dialog-title">{{ title() }}</h2>
        </header>
        <div class="dialog-content">
          <p class="dialog-message">{{ message() }}</p>
        </div>
        <footer class="dialog-footer">
          <button
            type="button"
            class="dialog-btn dialog-btn-cancel"
            (click)="cancelled.emit()"
            #cancelBtn
          >
            {{ cancelLabel() }}
          </button>
          <button
            type="button"
            class="dialog-btn dialog-btn-confirm"
            [class]="confirmVariantClass()"
            (click)="confirmed.emit()"
          >
            {{ confirmLabel() }}
          </button>
        </footer>
      </div>
    }
  `,
  styles: [`
    .dialog-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(2px);
      z-index: calc(var(--z-modal) - 1);
      animation: fadeIn var(--transition-fast);
    }
    .dialog {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 100%;
      max-width: 480px;
      margin: var(--space-4);
      background: var(--color-surface-elevated);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-lg);
      z-index: var(--z-modal);
      animation: slideUp var(--transition-normal);
    }
    @media (max-width: 520px) {
      .dialog {
        max-width: calc(100vw - 2rem);
        margin: var(--space-4);
      }
    }
    .dialog-header {
      padding: var(--space-4) var(--space-6);
      border-bottom: 1px solid var(--color-border);
    }
    .dialog-title {
      margin: 0;
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
    }
    .dialog-content {
      padding: var(--space-4) var(--space-6);
    }
    .dialog-message {
      margin: 0;
      font-size: var(--font-size-base);
      color: var(--color-fg-muted);
      line-height: var(--line-height-relaxed);
    }
    .dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
      padding: var(--space-4) var(--space-6);
      border-top: 1px solid var(--color-border);
    }
    .dialog-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border: none;
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: background var(--transition-fast), box-shadow var(--transition-fast);
      min-width: 96px;
    }
    .dialog-btn-cancel {
      color: var(--color-fg);
      background: var(--color-surface-hover);
      border: 1px solid var(--color-border);
    }
    .dialog-btn-cancel:hover {
      background: var(--color-border);
    }
    .dialog-btn-confirm {
      color: var(--color-bg);
    }
    .dialog-btn-confirm.danger {
      background: var(--color-danger);
    }
    .dialog-btn-confirm.danger:hover {
      background: #dc2626;
    }
    .dialog-btn-confirm.primary {
      background: var(--color-accent);
    }
    .dialog-btn-confirm.primary:hover {
      background: var(--color-accent-hover);
    }
    .dialog-btn:focus-visible {
      box-shadow: var(--focus-ring);
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes slideUp {
      from {
        opacity: 0;
        transform: translate(-50%, -48%);
      }
      to {
        opacity: 1;
        transform: translate(-50%, -50%);
      }
    }
  `],
})
export class ConfirmDialog {
  private elementRef = inject(ElementRef);
  @ViewChild('dialogEl') dialogEl?: ElementRef<HTMLElement>;
  @ViewChild('cancelBtn') cancelBtn?: ElementRef<HTMLButtonElement>;

  open = input.required<boolean>();
  title = input.required<string>();
  message = input.required<string>();
  confirmLabel = input('Confirmar');
  cancelLabel = input('Cancelar');
  variant = input<'danger' | 'primary'>('danger');

  confirmed = output<void>();
  cancelled = output<void>();

  protected confirmVariantClass = computed(() => this.variant());

  private previouslyFocused: HTMLElement | null = null;
  private cancelledEmitted = false;

  constructor() {
    effect(() => {
      if (this.open()) {
        this.cancelledEmitted = false;
        this.previouslyFocused = document.activeElement as HTMLElement;
        setTimeout(() => this.cancelBtn?.nativeElement?.focus(), 0);
      } else if (this.previouslyFocused) {
        this.previouslyFocused.focus();
        this.previouslyFocused = null;
      }
    });
  }

  @HostListener('document:keydown.escape', ['$event'])
  protected onEscapeKey(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (this.open() && !this.cancelledEmitted) {
      this.cancelledEmitted = true;
      this.cancelled.emit();
    }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.cancelledEmitted) {
      this.cancelledEmitted = true;
      this.cancelled.emit();
    }
  }
}