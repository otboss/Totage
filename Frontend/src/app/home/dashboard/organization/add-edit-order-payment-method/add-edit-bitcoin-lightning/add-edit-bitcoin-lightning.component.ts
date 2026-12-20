import { Component, computed, OnInit, signal } from '@angular/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonTitle,
  IonToggle,
  IonToolbar,
  ModalController,
  NavController,
  ToastController,
} from '@ionic/angular/standalone';
import { ActivatedRoute } from '@angular/router';
import { addIcons } from 'ionicons';
import { alertCircleOutline, flashOutline } from 'ionicons/icons';
import { AppRoutes } from 'src/constants/AppRoutes';
import { AddEditOrderPaymentMethodService } from '../add-edit-order-payment-method.service';
import { ConnectionErrorModalComponent } from 'src/app/shared/components/connection-error-modal/connection-error-modal.component';
import { create } from '@bufbuild/protobuf';
import { ToggleBitcoinLightningSupportCommandSchema } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { OrganizationService } from '../../../organization.service';
import { ConfirmDisableModalComponent } from 'src/app/shared/components/confirm-disable-modal/confirm-disable-modal.component';

// LUD-16 Lightning Address format: user@domain.com
const LIGHTNING_ADDRESS_REGEX = /^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

@Component({
  selector: 'app-add-edit-bitcoin-lightning',
  standalone: true,
  templateUrl: './add-edit-bitcoin-lightning.component.html',
  styleUrls: ['./add-edit-bitcoin-lightning.component.scss'],
  providers: [ModalController, ToastController],
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonCard,
    IonIcon,
    IonToggle,
    IonInput,
    IonButton,
  ],
})
export class AddEditBitcoinLightningComponent implements OnInit {
  // Tracks UI toggle state (includes soft-enabled state)
  isEnabled = signal<boolean>(false);
  // Tracks whether Lightning is actually enabled on the backend/DB
  isBackendEnabled = signal<boolean>(false);

  lightningAddress = signal<string>('');
  addressTouched = signal<boolean>(false);
  isSubmitting = signal<boolean>(false);
  organizationId: string | null = null;

  readonly dashboardUrl: string = AppRoutes.Dashboard();

  constructor(
    private addEditOrderPaymentMethodService: AddEditOrderPaymentMethodService,
    private modalCtrl: ModalController,
    private toastCtrl: ToastController,
    private route: ActivatedRoute,
    private organizationService: OrganizationService
  ) {
    addIcons({ flashOutline, alertCircleOutline });
  }

  ngOnInit(): void {
    this.organizationId = this.route.snapshot.paramMap.get('organizationId');
    const initiallyEnabled = Boolean(history.state?.isEnabled);

    this.isEnabled.set(initiallyEnabled);
    this.isBackendEnabled.set(initiallyEnabled);
  }

  private async confirmDisableLightning(): Promise<boolean> {
    const modal = await this.modalCtrl.create({
      component: ConfirmDisableModalComponent,
      cssClass: 'centered-dialog-modal',
      componentProps: {
        title: 'Disable Lightning Payments?',
        description:
          'Customers will no longer be able to pay with Bitcoin Lightning at checkout, and your linked Lightning Address will be removed.',
        confirmText: 'Yes, Disable Lightning',
      },
    });

    await modal.present();

    const { role } = await modal.onWillDismiss();
    return role === 'confirm';
  }

  isValidLightningAddress(value: string): boolean {
    return LIGHTNING_ADDRESS_REGEX.test(value.trim().toLowerCase());
  }

  addressError = computed<string | null>(() => {
    if (!this.isEnabled() || !this.addressTouched()) {
      return null;
    }
    const val = this.lightningAddress().trim();
    if (!val) {
      return 'Lightning Address is required.';
    }
    if (!this.isValidLightningAddress(val)) {
      return 'Enter a valid Lightning Address (e.g., yourstore@blink.sv).';
    }
    return null;
  });

  // Save & Verify is ONLY enabled when Lightning is toggled ON AND the address passes validation
  isFormValid = computed<boolean>(() => {
    return (
      this.isEnabled() &&
      this.isValidLightningAddress(this.lightningAddress())
    );
  });

async onToggleChange(event: CustomEvent): Promise<void> {
  const toggleEl = event.target as HTMLIonToggleElement | null;
  const checked = event.detail.checked;

  if (checked) {
    // Soft-enable locally so the user can enter their Lightning Address & submit
    this.isEnabled.set(true);
    return;
  }

  // If Lightning was never saved as enabled on the backend, reset locally with no modal or API call
  if (!this.isBackendEnabled()) {
    this.isEnabled.set(false);
    this.addressTouched.set(false);
    return;
  }

  // Ask for confirmation before disabling a live backend integration
  const confirmed = await this.confirmDisableLightning();
  if (!confirmed) {
    this.isEnabled.set(true);
    if (toggleEl) {
      toggleEl.checked = true;
    }
    return;
  }

  // User confirmed: update local UI state and proceed with disabling on the backend
  this.isEnabled.set(false);
  this.addressTouched.set(false);

  if (!this.organizationId || this.isSubmitting()) {
    return;
  }

  this.isSubmitting.set(true);
  try {
    await this.addEditOrderPaymentMethodService.toggleBitcoinLightningSupport(
      create(ToggleBitcoinLightningSupportCommandSchema, {
        organizationId: BigInt(this.organizationId),
        lightningAddress: '', // Or this.lightningAddress() depending on your backend toggle logic
      })
    );

    this.organizationService.refreshPaymentMethods(BigInt(this.organizationId));
    this.isBackendEnabled.set(false);
    this.lightningAddress.set('');

    await this.showToast('Lightning payments disabled');
  } catch (err) {
    // Revert toggle back ON if the backend call fails
    this.isEnabled.set(true);
    if (toggleEl) {
      toggleEl.checked = true;
    }
    await this.showConnectionError(() => {
      this.onToggleChange({
        detail: { checked: false },
        target: toggleEl,
      } as unknown as CustomEvent);
    });
  } finally {
    this.isSubmitting.set(false);
  }
}

  onAddressInput(event: CustomEvent): void {
    this.lightningAddress.set((event.detail.value ?? '').trim().toLowerCase());
  }

  async onSaveAndVerify(): Promise<void> {
    this.addressTouched.set(true);

    if (!this.isFormValid() || this.isSubmitting() || !this.organizationId) {
      return;
    }

    this.isSubmitting.set(true);
    try {
      await this.addEditOrderPaymentMethodService.toggleBitcoinLightningSupport(
        create(
          ToggleBitcoinLightningSupportCommandSchema,
          {
            organizationId: BigInt(this.organizationId),
            lightningAddress: this.lightningAddress().trim().toLowerCase()
          }
        )
      )
      this.isBackendEnabled.set(true);
      await this.showToast('Lightning payments enabled');
    } catch (err) {
      await this.showConnectionError(() => this.onSaveAndVerify());
    } finally {
      this.isSubmitting.set(false);
    }
  }

  async showConnectionError(retryCallback?: () => void): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: ConnectionErrorModalComponent,
      cssClass: 'centered-dialog-modal',
    });

    await modal.present();

    const { role } = await modal.onWillDismiss();
    if (role === 'retry' && retryCallback) {
      retryCallback();
    }
  }

  private async showToast(
    message: string,
    color: 'dark' | 'danger' = 'dark'
  ): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'bottom',
      color,
    });
    await toast.present();
  }
}
