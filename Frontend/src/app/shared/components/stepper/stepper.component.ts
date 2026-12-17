import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmark } from 'ionicons/icons';

export interface StepItem {
  label: string;
}

const IONIC_COLORS = new Set([
  'primary',
  'secondary',
  'tertiary',
  'success',
  'warning',
  'danger',
  'light',
  'medium',
  'dark',
]);

@Component({
  selector: 'app-stepper',
  standalone: true,
  imports: [CommonModule, IonIcon],
  host: {
    '[style.--stepper-color]': 'resolvedColor()',
    '[style.--stepper-contrast]': 'resolvedContrastColor()',
  },
  template: `
    <div class="stepper-container" role="navigation" aria-label="Progress Steps">
      @for (step of steps(); track $index; let last = $last) {
        <div
          class="step-item"
          [class.active]="$index === currentStep()"
          [class.completed]="$index < currentStep()"
          [class.clickable]="allowStepClick() && $index <= currentStep()"
          (click)="onStepClick($index)"
        >
          <div class="step-circle">
            @if ($index < currentStep()) {
              <ion-icon name="checkmark"></ion-icon>
            } @else {
              <span>{{ $index + 1 }}</span>
            }
          </div>
          <span class="step-label">{{ step.label }}</span>
        </div>

        @if (!last) {
          <div
            class="step-connector"
            [class.completed]="$index < currentStep()"
          ></div>
        }
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      --stepper-color: var(--ion-color-primary, #3880ff);
      --stepper-contrast: var(--ion-color-primary-contrast, #ffffff);
    }

    .stepper-container {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 16px 20px;
      background: var(--ion-background-color, #ffffff);
      width: 100%;
    }

    .step-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      flex: 0 0 auto;
      min-width: 72px;
      user-select: none;

      &.clickable {
        cursor: pointer;
      }
    }

    .step-circle {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 600;
      border: 1.5px solid var(--ion-color-step-300, #cccccc);
      background: var(--ion-background-color, #ffffff);
      color: var(--ion-color-medium, #92949c);
      transition: all 0.25s ease;
      margin-bottom: 6px;
    }

    .step-label {
      font-size: 12px;
      font-weight: 500;
      color: var(--ion-color-medium, #92949c);
      line-height: 1.2;
      transition: color 0.25s ease;
    }

    /* Active State */
    .step-item.active {
      .step-circle {
        background: var(--stepper-color);
        border-color: var(--stepper-color);
        color: var(--stepper-contrast);
      }
      .step-label {
        color: var(--ion-text-color, #000000);
        font-weight: 700;
      }
    }

    /* Completed State */
    .step-item.completed {
      .step-circle {
        background: var(--stepper-color);
        border-color: var(--stepper-color);
        color: var(--stepper-contrast);
      }
      .step-label {
        color: var(--ion-text-color, #000000);
      }
    }

    /* Connecting Horizontal Line */
    .step-connector {
      flex: 1;
      height: 1.5px;
      background: var(--ion-color-step-300, #cccccc);
      margin: 15px 4px 0;
      transition: background 0.25s ease;

      &.completed {
        background: var(--stepper-color);
      }
    }
  `]
})
export class StepperComponent {
  steps = input.required<StepItem[]>();
  currentStep = input<number>(0);
  allowStepClick = input<boolean>(true);
  
  /** Accepts an Ionic theme token (e.g., 'primary') or any valid CSS color (e.g., '#1a73e8', 'var(--brand)') */
  color = input<string>('primary');
  
  /** Optional text/icon contrast color when using custom hex/CSS colors */
  contrastColor = input<string | undefined>(undefined);

  stepChange = output<number>();

  protected resolvedColor = computed(() => {
    const val = this.color().trim();
    if (IONIC_COLORS.has(val)) {
      return `var(--ion-color-${val})`;
    }
    return val;
  });

  protected resolvedContrastColor = computed(() => {
    if (this.contrastColor()) {
      return this.contrastColor()!;
    }
    const val = this.color().trim();
    if (IONIC_COLORS.has(val)) {
      return `var(--ion-color-${val}-contrast, #ffffff)`;
    }
    return '#ffffff';
  });

  constructor() {
    addIcons({ checkmark });
  }

  onStepClick(index: number): void {
    if (this.allowStepClick() && index <= this.currentStep()) {
      this.stepChange.emit(index);
    }
  }
}
