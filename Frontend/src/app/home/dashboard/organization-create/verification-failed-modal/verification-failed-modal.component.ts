import { Component, inject } from '@angular/core';
import {
  IonButton,
  IonIcon,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline, closeOutline, refreshOutline } from 'ionicons/icons';

@Component({
  selector: 'app-verification-failed-modal',
  standalone: true,
  imports: [IonButton, IonIcon],
  template: `
    <div class="dialog-card">
      <button
        type="button"
        class="top-close-btn"
        (click)="dismiss('cancel')"
        aria-label="Close popup"
      >
        <ion-icon name="close-outline"></ion-icon>
      </button>

      <div class="icon-badge">
        <ion-icon name="alert-circle-outline" aria-hidden="true"></ion-icon>
      </div>

      <h2 class="dialog-title">Website Not Verified Yet</h2>

      <p class="dialog-message">
        Verification failed because the verification URL was not found on your
        Google Business Profile, or Google has not yet published your recent
        changes.
      </p>

      <div class="tip-banner">
        Updates on Google Business Profile usually take
        <strong>5–15 minutes</strong> to go live after saving.
      </div>

      <div class="dialog-actions">
        <ion-button
          expand="block"
          class="retry-button"
          (click)="dismiss('retry')"
        >
          <ion-icon slot="start" name="refresh-outline"></ion-icon>
          <span>Check Again</span>
        </ion-button>

        <ion-button
          expand="block"
          fill="clear"
          class="cancel-button"
          (click)="dismiss('cancel')"
        >
          Dismiss
        </ion-button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      padding: 20px;
    }

    .dialog-card {
      position: relative;
      width: 100%;
      max-width: 360px;
      background: var(--ion-background-color, #ffffff);
      border-radius: 16px;
      padding: 28px 22px 20px;
      text-align: center;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.15),
                  0 8px 10px -6px rgba(0, 0, 0, 0.1);
    }

    .top-close-btn {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: var(--ion-color-medium, #6b7280);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;

      ion-icon {
        font-size: 22px;
      }

      &:active {
        background: var(--ion-color-light, #f3f4f6);
      }
    }

    .icon-badge {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: rgba(239, 68, 68, 0.1);
      color: var(--ion-color-danger, #ef4444);
      display: inline-flex;
      align-items: center;
      justify-content: center;

      ion-icon {
        font-size: 30px;
      }
    }

    .dialog-title {
      margin: 0;
      padding: 16px 0 8px;
      font-size: 19px;
      font-weight: 700;
      color: var(--ion-text-color, #111827);
      line-height: 1.3;
    }

    .dialog-message {
      margin: 0;
      padding: 0 0 16px;
      font-size: 14px;
      color: var(--ion-color-medium-shade, #4b5563);
      line-height: 1.5;
    }

    .tip-banner {
      background: var(--ion-color-light, #f8fafc);
      border: 1px solid var(--ion-color-step-200, #e2e8f0);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 13px;
      color: var(--ion-color-medium-shade, #475569);
      line-height: 1.4;

      strong {
        color: var(--ion-text-color, #1e293b);
        font-weight: 600;
      }
    }

    .dialog-actions {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 20px 0 0;
    }

    .retry-button {
      margin: 0;
      --border-radius: 10px;
      --padding-top: 13px;
      --padding-bottom: 13px;
      font-size: 14.5px;
      font-weight: 600;
      text-transform: none;
      letter-spacing: 0;
    }

    .cancel-button {
      margin: 0;
      --color: var(--ion-color-medium-shade, #6b7280);
      font-size: 14px;
      font-weight: 500;
      text-transform: none;
      letter-spacing: 0;
    }
  `]
})
export class VerificationFailedModalComponent {
  private modalCtrl = inject(ModalController);

  constructor() {
    addIcons({ alertCircleOutline, refreshOutline, closeOutline });
  }

  dismiss(role: 'retry' | 'cancel'): void {
    this.modalCtrl.dismiss(null, role);
  }
}
