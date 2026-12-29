import { Component, OnInit, ViewChild, ChangeDetectionStrategy, signal, computed } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonTabBar, IonTabButton, IonIcon, IonTab, IonTabs, IonButton, IonButtons, IonBackButton, IonCard, IonText, IonRippleEffect, IonFab, IonFabButton, IonSegment, IonSegmentButton, IonLabel, IonSearchbar, IonRefresher, IonRefresherContent, IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, albumsOutline, basketOutline, cardOutline, carOutline, eggOutline, libraryOutline, logoBitcoin, logoPaypal, peopleCircle, peopleOutline, personOutline, searchOutline, settingsOutline, starOutline, star, starHalf, waterOutline, refreshOutline, cubeOutline, checkmarkCircle, flashOutline, addOutline, pricetagOutline, radioOutline, snowOutline, flameOutline, constructOutline, chevronForwardOutline } from 'ionicons/icons';
import { AppRoutes } from 'src/constants/AppRoutes';
import { Assets } from 'src/constants/Assets';
import { ActivatedRoute, Router } from '@angular/router';
import { Account, GetAccountsQuerySchema, GetAccountsResponse, GetEnabledOrderTypesQuerySchema, GetEnabledPaymentMethodsQuerySchema, GetOrganizationQuerySchema, GetOrganizationResponse } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { Location } from '@angular/common';
import { OrganizationService } from '../organization.service';
import { create } from '@bufbuild/protobuf';
import { InfiniteScrollCustomEvent, RefresherCustomEvent } from '@ionic/core';
import { FuelType, GetVehiclesQuerySchema, GetVehiclesResponse, Vehicle } from 'src/app/shared/services/client/modules/logistic/api/logistic_pb';
import { GetOrganizationOrdersQuerySchema, GetOrganizationOrdersResponse } from 'src/app/shared/services/client/modules/order/api/order_pb';
import { OrderType } from 'src/app/shared/services/client/shared/api/order_type_pb';
import { PaymentMethod } from 'src/app/shared/services/client/shared/api/payment_method_pb';
import { TitleCasePipe } from '@angular/common';
// import { GetOrdersQuerySchema, GetOrdersResponse } from 'src/app/shared/services/client/modules/order/api/order_pb';

@Component({
  selector: 'app-organization',
  templateUrl: './organization.page.html',
  styleUrls: ['./organization.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [TitleCasePipe, IonContent, IonHeader, IonTitle, IonToolbar, FormsModule, IonTabBar, IonTabButton, IonIcon, IonTab, IonTabs, IonButton, IonButtons, IonBackButton, IonCard, IonText, IonRippleEffect, IonFab, IonFabButton, IonSegment, IonSegmentButton, IonLabel, IonSearchbar, IonRefresher, IonRefresherContent, IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent]
})
export class OrganizationPage implements OnInit {

  @ViewChild('myTabs', { static: false }) tabs!: IonTabs;
  activeTabName?: "Accounts" | "Vehicles" | "Categories" | "Payment" | "Orders" = 'Accounts';
  readonly coconutImage: string = Assets.Images.coconut
  readonly cinderBlockImage: string = Assets.Images.cinderBlock
  readonly charcoalImage: string = Assets.Images.charcoal
  readonly honeyImage: string = Assets.Images.honey
  readonly cesspoolImage: string = Assets.Images.cesspool
  readonly dashboardPage: string = AppRoutes.Dashboard()
  readonly PaymentMethod = PaymentMethod
  readonly storefrontIcon: string =  Assets.Images.storefront
  isSearchOn: boolean = false
  

  limit = BigInt(100)
  offsetId = BigInt(0)
  filterText: string = ""
  organization =  signal<GetOrganizationResponse | null>(null)
  accounts: GetAccountsResponse | undefined
  isFetchingAccounts: boolean = false
  vehicles: GetVehiclesResponse | undefined
  isFetchingVehicles: boolean = false
  orders: GetOrganizationOrdersResponse | undefined
  isFetchingOrders: boolean = false
  OrderType = OrderType
  paymentMethods = computed<PaymentMethodCard[]>(() => [
    {
      id: PaymentMethod.PAYPAL,
      title: 'PayPal',
      subtitle: 'Accept cards & PayPal accounts',
      icon: 'logo-paypal',
      theme: PaymentMethod.PAYPAL,
      configured: this.organizationService.enabledPaymentMethods().has(PaymentMethod.PAYPAL),
      url: AppRoutes.PaymentMethodEditPaypal(this.organization()?.id?.toString() ?? null)
    },
    {
      id: PaymentMethod.BITCOIN_LIGHTNING,
      title: 'Bitcoin (Lightning)',
      subtitle: 'Instant, low-fee BTC payments',
      icon: 'flash-outline',
      theme: PaymentMethod.BITCOIN_LIGHTNING,
      configured: this.organizationService.enabledPaymentMethods().has(PaymentMethod.BITCOIN_LIGHTNING),
      url: AppRoutes.PaymentMethodEditBitcoinLightning(this.organization()?.id?.toString() ?? null)
    },
    {
      id: PaymentMethod.BITCOIN,
      title: 'Bitcoin',
      subtitle: 'On-chain BTC wallet payments',
      icon: 'logo-bitcoin',
      theme: PaymentMethod.BITCOIN,
      configured: this.organizationService.enabledPaymentMethods().has(PaymentMethod.BITCOIN),
      url: AppRoutes.PaymentMethodEditBitcoin(this.organization()?.id?.toString() ?? null)
    },
  ])

  constructor(private location: Location, private router: Router, private route: ActivatedRoute, private organizationService: OrganizationService) {
    addIcons({starOutline, chevronForwardOutline, constructOutline, flameOutline, snowOutline, addOutline, radioOutline, pricetagOutline, star, starHalf, cubeOutline, flashOutline, settingsOutline, basketOutline, carOutline, checkmarkCircle, peopleOutline, libraryOutline, personOutline, add, albumsOutline, waterOutline, eggOutline, cardOutline, logoPaypal, logoBitcoin, searchOutline, refreshOutline })
  }

  async ngOnInit() {
    try{
      const organizationId = this.route.snapshot.paramMap.get('organizationId')
      const requestBody = create(GetOrganizationQuerySchema, {
        organizationId: BigInt(organizationId),
      })
      this.organization.set(await this.organizationService.getOrganization(requestBody))
      this.refreshAccounts()
    }
    catch(err){
      // TODO: Display error if organization not found or connection error
    }
  }

  async ngAfterViewInit(){
    
  }

  async refresh(){
    this.refreshAccounts()
    // TODO: 
  }

  async refreshAccounts(){
    try{
      if(this.accounts === undefined){
        this.isFetchingAccounts = true
      }
      this.accounts = await this.organizationService.getAccounts(
        create(
            GetAccountsQuerySchema, {
            organizationId: this.organization().id,
            pagination: {
              limit: this.limit,
              filterText: this.isSearchOn ? this.filterText : "",
              offsetId: BigInt((this.accounts?.accounts[this.accounts?.accounts.length - 1]?.accountId) ?? 0)
            }
          }
        )
      )
    }
    catch(err){
      // TODO: Show toast about error
    }
    finally{
      this.isFetchingAccounts = false
    }
  }

  async refreshVehicles(){
    try{
      if(this.vehicles === undefined){
        this.isFetchingVehicles = true
      }
      this.vehicles = await this.organizationService.getVehicles(
        create(
            GetVehiclesQuerySchema, {
            organizationId: this.organization().id,
            pagination: {
              limit: BigInt(100),
              filterText: this.isSearchOn ? this.filterText : "",
              offsetId: BigInt((this.vehicles?.vehicles[this.vehicles?.vehicles.length - 1]?.vehicleId) ?? 0)
            }
          }
        )
      )
    }
    catch(err){
      // TODO: Show toast about error
    }
    finally{
      this.isFetchingVehicles = false
    }
  }

  async refreshOrderTypes(){
    const getEnabledOrderTypesResponse = await this.organizationService.getEnabledOrderTypes(
      create(GetEnabledOrderTypesQuerySchema, {
        organizationId: BigInt(this.organization().id)
      })
    )

    this.enabledOrderTypes.set(new Set(getEnabledOrderTypesResponse.orderTypes))
  }

  async refreshPaymentMethods(){
    // const enabledPaymentMethods = await this.organizationService.getEnabledPaymentMethods(
    //   create(GetEnabledPaymentMethodsQuerySchema, {
    //     organizationId: BigInt(this.organization().id)
    //   })
    // )
    // this.enabledPaymentMethods.set(new Set(enabledPaymentMethods.paymentMethods))
    await this.organizationService.refreshPaymentMethods(BigInt(this.organization().id))
  }

  async refreshOrders(){
    try{
      if(this.orders === undefined){
        this.isFetchingOrders = true
      }
      this.orders = await this.organizationService.getOrders(
        create(
            GetOrganizationOrdersQuerySchema, {
            organizationId: this.organization().id,
            pagination: {
              limit: this.limit,
              filterText: this.isSearchOn ? this.filterText : "",
              offsetId: BigInt((this.orders?.orders[this.orders?.orders.length - 1]?.orderId) ?? 0)
            },
          }
        )
      )
    }
    catch(err){
      // TODO: Show toast about error
    }
    finally{
      this.isFetchingOrders = false
    }
  }

  async handleRefresherRefresh(event: RefresherCustomEvent){
    await this.refreshAccounts() // TODO: REfresh active tab contents only
    event.target.complete()
  }

  setCurrentTab(event: any){
    this.activeTabName = event.target.value
  }

  // goToSettings(){
  //   this.router.navigateByUrl(AppRoutes.OrganizationSettings(this.organization().id.toString()))
  // }

  goToAddVehiclePage(){
    this.router.navigateByUrl(AppRoutes.VehiclesCreate(this.organization().id.toString())),
    {
      state: {
        organization: this.organization
      }
    }
  }

  goToEditVehiclePage(vehicle: Vehicle){
    this.router.navigateByUrl(`${AppRoutes.VehiclesEdit(this.organization().id.toString(), vehicle.vehicleId)}`, 
    {
      state: {
        organizationId: this.organization().id, // TODO: Set organization id correctlu
        // organization: this.organization,
        vehicle,
      }
    })
  }

  goToEditMPaymentMethodPaypalPage(){
    this.router.navigateByUrl(AppRoutes.PaymentMethodEditPaypal(this.organization().id.toString()),
    {
      state: {
        selectedPaymentMethod: PaymentMethod.PAYPAL
      }
    })
  }

  getOrganization(){
    return this.organization
  }

  goToOrderDetailsPage(orderId: string){
    // this.router.navigateByUrl(`${AppRoutes.Order(vehicleId)}`)
  }

  isHalfRating(rating: bigint, num: number): boolean{
    const ratingValue = Number(rating) - num
    return ratingValue > 0 && ratingValue < 1
  }

  createAccount(){
    this.router.navigateByUrl(
      AppRoutes.OrganizationCreateAccount(this.organization().id.toString())
    )
  }

  editAccount(account: Account){
    this.router.navigateByUrl(
      AppRoutes.OrganizationEditAccount(this.organization().id.toString(), account.accountId), {
        state: account
      }
    )
  }

  onIonInfinite(event: InfiniteScrollCustomEvent) {
    if(this.activeTabName === "Accounts"){
      this.refreshAccounts()
    } else
    if(this.activeTabName === "Orders"){
      this.refreshOrders()
    } else 
    if(this.activeTabName === "Vehicles"){
      this.refreshVehicles()
    }

    setTimeout(() => {
      event.target.complete();
    }, 500);
  }

  navigateToAddEdit(orderType: OrderType){
    this.router.navigateByUrl(AppRoutes.OrganizationAddEditOrderType(this.organization().id.toString()).replace(":organizationId", this.organization().id.toString()), {
      state: { orderType }
    })
  }

  onSelectPaymentMethod(method: PaymentMethodCard): void {
    this.router.navigateByUrl(method.url,     {
      state: {
        selectedPaymentMethod: method.id,
        isEnabled: method.configured
      }
    })
  }

  openAddDiscountModal(){

  }

  navigateToAddEditDiscountCodePage(){
    this.router.navigateByUrl(AppRoutes.AddEditDiscountCode(this.organization()?.id?.toString() ?? null))
  }

  navigateToAddEditInstagramPage(){
    this.router.navigateByUrl(AppRoutes.AddEditInstagram(this.organization()?.id?.toString() ?? null))
  }

  navigateToGoLivePage(){
    this.router.navigateByUrl(AppRoutes.GoLive(this.organization()?.id?.toString() ?? null), {
      state: {
        organization: this.organization()
      }
    })
  }


  enabledOrderTypes = signal<Set<OrderType>>(new Set())

  readonly orderTypeCards = computed<{
    type: OrderType;
    name: string;
    isConfigured: boolean;
    theme: 'amber' | 'blue' | 'slate' | 'emerald' | 'orange' | 'gold';
    ionIcon?: string;
  }[]>(() => {
    const enabled = this.enabledOrderTypes();

    return [
      {
        type: OrderType.VEHICLE_RENTAL,
        name: 'Vehicle Rental',
        isConfigured: enabled.has(OrderType.VEHICLE_RENTAL),
        theme: 'blue',
        ionIcon: carOutline,
      },
      {
        type: OrderType.FREIGHT,
        name: 'Freight',
        isConfigured: enabled.has(OrderType.FREIGHT),
        theme: 'amber',
        ionIcon: cubeOutline,
      },
      {
        type: OrderType.WATER_PURIFIED,
        name: 'Water (Potable)',
        isConfigured: enabled.has(OrderType.WATER_PURIFIED),
        theme: 'blue',
        ionIcon: waterOutline,
      },
      {
        type: OrderType.WATER_UNPURIFIED,
        name: 'Water (Non-potable)',
        isConfigured: enabled.has(OrderType.WATER_UNPURIFIED),
        theme: 'slate',
        ionIcon: waterOutline,
      },
      {
        type: OrderType.ICE,
        name: 'Ice',
        isConfigured: enabled.has(OrderType.ICE),
        theme: 'blue',
        ionIcon: snowOutline,
      },
      {
        type: OrderType.BLOCK,
        name: 'Blocks',
        isConfigured: enabled.has(OrderType.BLOCK),
        theme: 'slate',
      },
      {
        type: OrderType.COCONUT,
        name: 'Coconuts',
        isConfigured: enabled.has(OrderType.COCONUT),
        theme: 'emerald',
      },
      {
        type: OrderType.EGG,
        name: 'Eggs',
        isConfigured: enabled.has(OrderType.EGG),
        theme: 'amber',
      },
      {
        type: OrderType.CHARCOAL,
        name: 'Charcoal',
        isConfigured: enabled.has(OrderType.CHARCOAL),
        theme: 'orange',
        ionIcon: flameOutline,
      },
      {
        type: OrderType.COOKING_GAS,
        name: 'Cooking Gas',
        isConfigured: enabled.has(OrderType.COOKING_GAS),
        theme: 'orange',
      },
      {
        type: OrderType.HONEY,
        name: 'Honey',
        isConfigured: enabled.has(OrderType.HONEY),
        theme: 'gold',
      },
      {
        type: OrderType.CESSPOOL,
        name: 'Cesspool',
        isConfigured: enabled.has(OrderType.CESSPOOL),
        theme: 'slate',
      },
      {
        type: OrderType.CONSTRUCTION,
        name: 'Construction',
        isConfigured: enabled.has(OrderType.CONSTRUCTION),
        theme: 'amber',
        ionIcon: constructOutline,
      },
    ]
  })

  getFuelType(val: any){
    return FuelType[parseInt(val)] ?? null
  }
}


interface PaymentMethodCard {
  id: PaymentMethod
  title: string
  subtitle: string
  icon: string
  theme: PaymentMethod
  configured: boolean
  url: string
}