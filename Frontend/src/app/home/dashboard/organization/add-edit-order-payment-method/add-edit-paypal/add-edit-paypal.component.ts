import { Component, computed, OnInit, signal } from '@angular/core';
import { addIcons } from 'ionicons';
import {
  logoPaypal,
  openOutline,
  eyeOutline,
  eyeOffOutline,
  alertCircleOutline,
} from 'ionicons/icons';
import {
  IonBackButton,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonContent,
  IonCard,
  IonIcon,
  IonToggle,
  IonHeader,
  IonButton,
  IonInput,
  ModalController,
  NavController,
  ToastController,
} from '@ionic/angular/standalone';
import { AppRoutes } from 'src/constants/AppRoutes';
import { AddEditOrderPaymentMethodService } from '../add-edit-order-payment-method.service';
import { TogglePaypalSupportCommandSchema } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { create } from '@bufbuild/protobuf';
import { ActivatedRoute } from '@angular/router';
import { ConnectionErrorModalComponent } from 'src/app/shared/components/connection-error-modal/connection-error-modal.component';
import { OrganizationService } from '../../../organization.service';
import { ConfirmDisableModalComponent } from 'src/app/shared/components/confirm-disable-modal/confirm-disable-modal.component';

const PAYPAL_CREDENTIAL_REGEX = /^[A-Za-z0-9_-]{20,128}$/;

@Component({
  selector: 'app-add-edit-paypal',
  standalone: true,
  templateUrl: './add-edit-paypal.component.html',
  styleUrls: ['./add-edit-paypal.component.scss'],
  providers: [ModalController, ToastController],
  imports: [
    IonBackButton,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonContent,
    IonCard,
    IonIcon,
    IonToggle,
    IonHeader,
    IonButton,
    IonInput,
  ],
})
export class AddEditPaypalComponent implements OnInit {
  // Tracks the UI toggle state (includes soft-enabled state)
  isEnabled = signal<boolean>(false);
  // Tracks whether PayPal is actually enabled in the backend/DB
  isBackendEnabled = signal<boolean>(false);

  clientId = signal<string>('');
  clientSecret = signal<string>('');

  clientIdTouched = signal<boolean>(false);
  clientSecretTouched = signal<boolean>(false);

  showSecret = signal<boolean>(false);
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
    addIcons({
      logoPaypal,
      openOutline,
      eyeOutline,
      eyeOffOutline,
      alertCircleOutline,
    });
  }

  ngOnInit(): void {
    this.organizationId = this.route.snapshot.paramMap.get('organizationId');
    const initiallyEnabled = Boolean(history.state?.isEnabled);

    this.isEnabled.set(initiallyEnabled);
    this.isBackendEnabled.set(initiallyEnabled);
  }

  private async confirmDisablePayPal(): Promise<boolean> {
    const modal = await this.modalCtrl.create({
      component: ConfirmDisableModalComponent,
      cssClass: 'centered-dialog-modal',
      componentProps: {
        title: 'Disable PayPal Payments?',
        description:
          'Customers will no longer be able to pay with PayPal or cards at checkout, and your saved PayPal credentials will be removed.',
        confirmText: 'Yes, Disable PayPal',
      },
    });

    await modal.present();

    const { role } = await modal.onWillDismiss();
    return role === 'confirm';
  }

  isValidClientId(value: string): boolean {
    return PAYPAL_CREDENTIAL_REGEX.test(value.trim());
  }

  isValidClientSecret(value: string): boolean {
    return PAYPAL_CREDENTIAL_REGEX.test(value.trim());
  }

  clientIdError = computed<string | null>(() => {
    if (!this.isEnabled() || !this.clientIdTouched()) {
      return null;
    }
    const val = this.clientId().trim();
    if (!val) {
      return 'Client ID is required.';
    }
    if (!this.isValidClientId(val)) {
      return 'Invalid Client ID format. Must be at least 20 characters (letters, numbers, "-" or "_").';
    }
    return null;
  });

  clientSecretError = computed<string | null>(() => {
    if (!this.isEnabled() || !this.clientSecretTouched()) {
      return null;
    }
    const val = this.clientSecret().trim();
    if (!val) {
      return 'Client Secret is required.';
    }
    if (!this.isValidClientSecret(val)) {
      return 'Invalid Client Secret format. Must be at least 20 characters (letters, numbers, "-" or "_").';
    }
    return null;
  });

  isFormValid = computed<boolean>(() => {
    return (
      this.isEnabled() &&
      this.isValidClientId(this.clientId()) &&
      this.isValidClientSecret(this.clientSecret())
    );
  });

  async onToggleChange(event: CustomEvent): Promise<void> {
    const toggleEl = event.target as HTMLIonToggleElement | null;
    const checked = event.detail.checked;

    if (checked) {
      // Soft-enable locally so the user can enter credentials & submit
      this.isEnabled.set(true);
      return;
    }

    const confirmed = await this.confirmDisablePayPal();
    if (!confirmed) {
      // Snap the visual toggle switch back ON
      this.isEnabled.set(true);
      if (toggleEl) {
        toggleEl.checked = true;
      }
      return;
    }

    // Update local UI state
    this.isEnabled.set(false);
    this.clientIdTouched.set(false);
    this.clientSecretTouched.set(false);

    // If PayPal was never saved as enabled on the backend, stop here—no API call or toast needed
    if (!this.isBackendEnabled()) {
      return;
    }

    if (!this.organizationId || this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);
    try {
      await this.addEditOrderPaymentMethodService.togglePaypalSupport(
        create(TogglePaypalSupportCommandSchema, {
          organizationId: BigInt(this.organizationId),
          paypalRestSdkClientId: '',
          paypalRestSdkSecret: '',
        })
      )

      this.isBackendEnabled.set(false);
      this.organizationService.refreshPaymentMethods(BigInt(this.organizationId))
      this.clientId.set('');
      this.clientSecret.set('');
      

      const toast = await this.toastCtrl.create({
        message: 'PayPal payments disabled',
        duration: 2000,
        position: 'bottom',
      });
      await toast.present();
    } catch (err) {
      // Revert toggle back ON if the backend call fails
      this.isEnabled.set(true);
      await this.showConnectionError(() => {
        this.onToggleChange({ detail: { checked: false } } as CustomEvent);
      });
    } finally {
      this.isSubmitting.set(false);
    }
  }

  onClientIdInput(event: CustomEvent): void {
    this.clientId.set((event.detail.value ?? '').trim());
  }

  onClientSecretInput(event: CustomEvent): void {
    this.clientSecret.set((event.detail.value ?? '').trim());
  }

  toggleSecretVisibility(): void {
    this.showSecret.update((visible) => !visible);
  }

  async onSubmit(): Promise<void> {
    this.clientIdTouched.set(true);
    this.clientSecretTouched.set(true);

    if (!this.isFormValid() || this.isSubmitting() || !this.organizationId) {
      return;
    }

    this.isSubmitting.set(true);
    try {
      await this.addEditOrderPaymentMethodService.togglePaypalSupport(
        create(TogglePaypalSupportCommandSchema, {
          organizationId: BigInt(this.organizationId),
          paypalRestSdkClientId: this.clientId().trim(),
          paypalRestSdkSecret: this.clientSecret().trim(),
        })
      )

      this.isBackendEnabled.set(true)
      this.organizationService.refreshPaymentMethods(BigInt(this.organizationId))
      const toast = await this.toastCtrl.create({
        message: 'PayPal payments enabled',
        duration: 2000,
        position: 'bottom',
      });
      await toast.present();
    } catch (err) {
      await this.showConnectionError(() => this.onSubmit());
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
}
