import { Component, inject, input } from '@angular/core';
import {
  IonButton,
  IonIcon,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cloudOfflineOutline,
  closeOutline,
  refreshOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-connection-error-modal',
  standalone: true,
  imports: [IonButton, IonIcon],
  providers: [ModalController],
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
        <ion-icon name="cloud-offline-outline" aria-hidden="true"></ion-icon>
      </div>

      <h2 class="dialog-title">{{ title() }}</h2>

      <p class="dialog-message">{{ message() }}</p>

      <div class="dialog-actions">
        <ion-button
          expand="block"
          class="retry-button"
          (click)="dismiss('retry')"
        >
          <ion-icon slot="start" name="refresh-outline"></ion-icon>
          <span>{{ retryText() }}</span>
        </ion-button>

        <ion-button
          expand="block"
          fill="clear"
          class="cancel-button"
          (click)="dismiss('cancel')"
        >
          {{ dismissText() }}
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
      background: rgba(245, 158, 11, 0.14);
      color: var(--ion-color-warning-shade, #d97706);
      display: inline-flex;
      align-items: center;
      justify-content: center;

      ion-icon {
        font-size: 28px;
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
      padding: 0 0 20px;
      font-size: 14px;
      color: var(--ion-color-medium-shade, #4b5563);
      line-height: 1.5;
    }

    .dialog-actions {
      display: flex;
      flex-direction: column;
      gap: 6px;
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
export class ConnectionErrorModalComponent {
  private modalCtrl = inject(ModalController);

  title = input<string>('No Internet Connection');
  message = input<string>(
    'Unable to reach the server. Please check your Wi-Fi or mobile data connection and try again.'
  );
  retryText = input<string>('Try Again');
  dismissText = input<string>('Dismiss');

  constructor() {
    addIcons({ cloudOfflineOutline, refreshOutline, closeOutline });
  }

  dismiss(role: 'retry' | 'cancel'): void {
    this.modalCtrl.dismiss(null, role);
  }
}
