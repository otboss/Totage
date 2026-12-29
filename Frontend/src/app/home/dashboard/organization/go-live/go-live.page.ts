import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRippleEffect,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
  ToggleCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cardOutline,
  carOutline,
  checkmarkCircleOutline,
  chevronForwardOutline,
  gridOutline,
  radioOutline,
} from 'ionicons/icons';
import { GetVehicleQuerySchema, GetVehicleResponse, GetVehiclesQuerySchema, GetVehiclesResponse, Vehicle } from 'src/app/shared/services/client/modules/logistic/api/logistic_pb';
import { GetEnabledOrderTypesQuerySchema, GetEnabledPaymentMethodsQuerySchema, GetEnabledPaymentMethodsResponse, GetOrganizationResponse, ToggleIsLiveCommandSchema } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { OrganizationService } from '../../organization.service';
import { create } from '@bufbuild/protobuf';
import { PaymentMethod } from 'src/app/shared/services/client/shared/api/payment_method_pb';
import { OrderType } from 'src/app/shared/services/client/shared/api/order_type_pb';

export type GoLiveState = 'incomplete' | 'live' | 'paused';

@Component({
  selector: 'app-go-live',
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonIcon,
    IonToggle,
    IonRippleEffect,
  ],
  templateUrl: './go-live.page.html',
  styleUrls: ['./go-live.page.scss'],
})
export class GoLivePage {
  private router = inject(Router);
  private toastCtrl = inject(ToastController);
  private organizationService = inject(OrganizationService)

  // Replace these signals with data fetched from your organization service/API
  vehicleCount = signal<number>(0)
  hasPaypalSetup = signal<boolean>(false)
  orderTypeCount = signal<number>(0)

  // Tracks whether the organization is actively accepting orders
  isAcceptingOrders = signal<boolean>(false)
  isUpdatingToggle = signal<boolean>(false)
  organization: GetOrganizationResponse | null

  isLoading = signal<boolean>(true)

  // Requirement checks
  hasVehicle = computed(() => this.vehicleCount() > 0);
  hasOrderType = computed(() => this.orderTypeCount() > 0);

  completedCount = computed(() => {
    let count = 0;
    if (this.hasVehicle()) count++;
    if (this.hasPaypalSetup()) count++;
    if (this.hasOrderType()) count++;
    return count;
  });

  allRequirementsMet = computed(() => this.completedCount() === 3);

  // Derives the exact UI state ('incomplete' | 'live' | 'paused')
  pageState = computed<GoLiveState>(() => {
    if (!this.allRequirementsMet()) {
      return 'incomplete';
    }
    return this.isAcceptingOrders() ? 'live' : 'paused';
  });

  // Dynamic header content per state
  heroContent = computed(() => {
    switch (this.pageState()) {
      case 'live':
        return {
          title: 'Your Organization is Live',
          subtitle:
            'You are currently visible to customers and receiving new orders. Toggle off anytime to pause incoming orders.',
        };
      case 'paused':
        return {
          title: 'Orders are Paused',
          subtitle:
            'All setup requirements are complete, but your organization is currently offline. Toggle on whenever you are ready to receive orders.',
        };
      default:
        return {
          title: 'Ready to Go Live?',
          subtitle:
            'Complete the requirements below before your organization can start receiving orders.',
        };
    }
  });

  // Dynamic checklist item status labels
  vehicleSubtitle = computed(() => {
    const count = this.vehicleCount();
    if (count === 0) return 'Not configured';
    return count === 1 ? '1 vehicle added' : `${count} vehicles added`;
  });

  paypalSubtitle = computed(() =>
    this.hasPaypalSetup() ? 'PayPal connected' : 'Not configured'
  );

  categorySubtitle = computed(() => {
    const count = this.orderTypeCount();
    if (count === 0) return 'Not configured';
    return count === 1 ? '1 category configured' : `${count} categories configured`;
  });

  constructor() {
    addIcons({
      radioOutline,
      checkmarkCircleOutline,
      carOutline,
      cardOutline,
      gridOutline,
      chevronForwardOutline,
    });
  }

  async ngOnInit(){
    this.organization = <GetOrganizationResponse>history.state?.organization ?? null
    try{
      await Promise.all([
        new Promise<void>(async (resolve, reject) => {
          try{
            const getVehiclesResponse = await this.organizationService.getVehicles(
              create(GetVehiclesQuerySchema, {
                organizationId: this.organization.id,
                pagination: {
                  limit: BigInt(1)
                }
              })
            )
            this.vehicleCount.set(getVehiclesResponse.vehicles.length)
            resolve()
          }
          catch(err) {
            reject(err)
          }
        }),
        new Promise<void>(async (resolve, reject) => {
          try{
            const getEnabledPaymentMethodResponse = await this.organizationService.getEnabledPaymentMethods(
              create(GetEnabledPaymentMethodsQuerySchema, {
                organizationId: this.organization.id
              })
            )
            this.hasPaypalSetup.set(getEnabledPaymentMethodResponse.paymentMethods.includes(PaymentMethod.PAYPAL))
            resolve();
          }
          catch(err) {
            reject(err)
          }
        }),
        new Promise<void>(async (resolve, reject) => {
          try{
            const getEnabledOrderTypesResponse = await this.organizationService.getEnabledOrderTypes(
              create(GetEnabledOrderTypesQuerySchema, {
                organizationId: this.organization.id
              })
            )
            this.orderTypeCount.set(getEnabledOrderTypesResponse.orderTypes.length)

            resolve();
          }
          catch(err) {
            reject(err)
          }
        })
      ])
    }
    catch(err){
      // TODO: Handl error
    }
    finally{
      this.isLoading.set(false);
    }
  }

  async onToggleOrders(event: ToggleCustomEvent) {
    const nextValue = event.detail.checked;

    if (!this.allRequirementsMet()) {
      this.isAcceptingOrders.set(false);
      event.target.checked = false;
      return;
    }

    const previousValue = this.isAcceptingOrders();
    this.isAcceptingOrders.set(nextValue);
    this.isUpdatingToggle.set(true);

    try {
      const response = await this.organizationService.toggleIsLive(
        create(ToggleIsLiveCommandSchema, {
          organizationId: this.organization.id
        })
      )

    const dbIsLive = Boolean(response.isLive)

    this.isAcceptingOrders.set(dbIsLive)
    event.target.checked = dbIsLive

     const toast = await this.toastCtrl.create({
        message:
          dbIsLive !== nextValue
            ? dbIsLive
              ? 'Orders remain live based on your current organization status'
              : 'Orders remain paused based on your current organization status'
            : dbIsLive
              ? 'Your organization is now live and accepting orders'
              : 'Incoming orders have been paused',
        duration: dbIsLive !== nextValue ? 3000 : 2000,
        color: dbIsLive !== nextValue ? 'warning' : undefined,
        position: 'bottom',
      });
      await toast.present();
    } catch {
      // Revert toggle on API failure
      this.isAcceptingOrders.set(previousValue);
      event.target.checked = previousValue;

      const toast = await this.toastCtrl.create({
        message: 'Failed to update order status. Please try again.',
        duration: 2500,
        color: 'danger',
      });
      await toast.present();
    } finally {
      this.isUpdatingToggle.set(false);
    }
  }

  navigateTo(route: string) {
    this.router.navigateByUrl(route);
  }
}
