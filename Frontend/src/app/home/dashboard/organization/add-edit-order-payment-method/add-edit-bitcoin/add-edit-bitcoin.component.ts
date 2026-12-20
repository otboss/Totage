import { Component, OnInit, signal } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToggle,
  IonToolbar,
  ModalController,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { keyOutline, logoBitcoin } from 'ionicons/icons';
import { AddEditOrderPaymentMethodService } from '../add-edit-order-payment-method.service';
import { ConnectionErrorModalComponent } from 'src/app/shared/components/connection-error-modal/connection-error-modal.component';
import { ToggleBitcoinLightningSupportCommandSchema, ToggleBitcoinSupportCommandSchema } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { create } from '@bufbuild/protobuf';
import { ActivatedRoute, Router } from '@angular/router';
import { OrganizationService } from '../../../organization.service';
import { ConfirmDisableModalComponent } from 'src/app/shared/components/confirm-disable-modal/confirm-disable-modal.component';

@Component({
  selector: 'app-add-edit-bitcoin',
  templateUrl: './add-edit-bitcoin.component.html',
  styleUrls: ['./add-edit-bitcoin.component.scss'],
  imports: [IonIcon, IonContent, IonToggle, IonCard],
})
export class AddEditBitcoinComponent  implements OnInit {

  isEnabled = signal<boolean>(false)
  isSaving = signal<boolean>(false)
  organizationId: string | null

  constructor(
    private toastCtrl: ToastController,
    private addEditOrderPaymentMethodService: AddEditOrderPaymentMethodService,
    private modalCtrl: ModalController,
    private route: ActivatedRoute,
    private router: Router,
    private organizationService: OrganizationService
  ) {
    addIcons({ logoBitcoin, keyOutline });
  }

  ngOnInit() {
    this.organizationId = this.route.snapshot.paramMap.get('organizationId')
    this.isEnabled.set(<boolean>history.state?.isEnabled ?? false)
  }

  private async confirmDisableBitcoin(): Promise<boolean> {
    const modal = await this.modalCtrl.create({
      component: ConfirmDisableModalComponent,
      cssClass: 'centered-dialog-modal',
      componentProps: {
        title: 'Disable Bitcoin Payments?',
        description:
          'Customers will no longer be able to pay with on-chain Bitcoin at checkout. Any private keys already sent to your email remain valid for accessing existing funds.',
        confirmText: 'Yes, Disable Bitcoin',
      },
    })

    await modal.present()

    const { role } = await modal.onWillDismiss()
    return role === 'confirm';
  }

  async onToggleChange(event: CustomEvent): Promise<void> {
    const toggleEl = event.target as HTMLIonToggleElement | null;
    const enabled = event.detail.checked;

  if (!enabled) {
    const confirmed = await this.confirmDisableBitcoin();
    if (!confirmed) {
      this.isEnabled.set(true);
      if (toggleEl) {
        toggleEl.checked = true;
      }
      return;
    }
  }
    const previousState = this.isEnabled();

    this.isEnabled.set(enabled);
    this.isSaving.set(true);

    try {
      if(this.organizationId == null){
        throw new Error()
      }

      await this.addEditOrderPaymentMethodService.toggleBitcoinSupport(
        create(
          ToggleBitcoinSupportCommandSchema,
          {
            organizationId: BigInt(this.organizationId)
          }
        )
      )
      this.organizationService.refreshPaymentMethods(BigInt(this.organizationId))

      await this.showToast(
        enabled ? 'Bitcoin payments enabled' : 'Bitcoin payments disabled'
      )
    } catch (err) {
      // Revert toggle if the API request fails
      this.isEnabled.set(previousState);
      await this.showToast('Failed to update Bitcoin settings', 'danger');
    } finally {
      this.isSaving.set(false);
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
