import { Component, OnInit, ChangeDetectionStrategy, CUSTOM_ELEMENTS_SCHEMA, ViewChild, ElementRef, signal, viewChild, effect, computed, inject } from '@angular/core'

import { FormsModule } from '@angular/forms'
import { IonContent, IonHeader, IonTitle, IonToolbar, IonInput, IonGrid, IonRow, IonSelect, IonSelectOption, IonButtons, IonBackButton, IonButton, IonSpinner } from '@ionic/angular/standalone'
import { OrganizationService } from '../organization.service'
import { Currency } from 'src/app/shared/services/client/shared/api/currency_pb'
import { CountryCodeAlpha2, CountryCodeAlpha3 } from 'src/app/shared/services/client/shared/api/country_pb'
import * as countryCodes from 'country-codes-list'
import { AppRoutes } from 'src/constants/AppRoutes'
import { OrganizationCreateValidator } from './organization-create.validator'
import { create } from '@bufbuild/protobuf'
import { AddInstagramHandleCommandSchema, CreateOrganizationCommandSchema, SearchPlacesQuerySchema, SearchPlacesResponse, SearchPlacesResponse_PlacesResult, SearchPlacesResponseSchema } from 'src/app/shared/services/client/modules/organization/api/organization_pb'
import { ModalController, NavController, ToastController } from '@ionic/angular'
import { addIcons } from 'ionicons'
import { checkmarkCircle, chevronForward, copyOutline, logoGoogle, logoInstagram, openOutline } from 'ionicons/icons'
import { OrganizationCreateService } from './organization-create.service'
import { Timestamp } from '@bufbuild/protobuf/wkt'
import { ClipboardModule } from '@angular/cdk/clipboard'
import { StepItem, StepperComponent } from 'src/app/shared/components/stepper/stepper.component'
import { SwiperContainer } from 'swiper/element'
import { Assets } from 'src/constants/Assets'
import { isValidWebUrl } from 'src/utils/isValidWebUrl'
import { VerificationFailedModalComponent } from './verification-failed-modal/verification-failed-modal.component'
import { ConnectionErrorModalComponent } from 'src/app/shared/components/connection-error-modal/connection-error-modal.component'
import { Router } from '@angular/router'

@Component({
  providers: [ModalController],
  selector: 'app-organization-create',
  templateUrl: './organization-create.page.html',
  styleUrls: ['./organization-create.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, FormsModule, IonInput, IonSpinner, IonGrid, IonRow, IonSelect, IonSelectOption, IonButtons, IonBackButton, IonButton, ClipboardModule, StepperComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class OrganizationCreatePage implements OnInit {
  // @ViewChild('swiper', { static: false }) swiperRef!: ElementRef
  readonly dashboardPage: string = AppRoutes.Dashboard()
  readonly storefrontIcon: string =  Assets.Images.storefront

  updateForm: typeof this.validator.updateForm = (x, y) => this.validator.updateForm(x, y) 
  formErrors = this.validator.formErrors
  showFieldErrors = this.validator.showFieldErrors
  instagramVerificationCode: string | null = null
  instagramVerificationEndTime: Timestamp | null = null
  instagramVerificationSecondsRemaining = signal<number>(0)
  instagramHandle: string = ""
  swiperRef = viewChild<ElementRef<SwiperContainer>>('swiper')
  currentStep = signal(0)

  searchPlacesQuery = signal<string>('')
  private lastsearchPlacesFetchedQuery = ''
  searchPlacesResult: SearchPlacesResponse | null = null
  isSearchingPlaces: boolean = false
  selectedPlace: SearchPlacesResponse_PlacesResult | null
  isFetchingPlaceVerificationCode: boolean = false
  errorFetchingPlaceVerificationCode: boolean = false
  placeVerificationCode: string | null
  placeWebsite = signal("")
  placeVerificationUrlCopied = signal(false)
  isWebsiteValid = computed(() => isValidWebUrl(this.placeWebsite()))
  placeVerificationCooldownTimer = signal(0)
  isVerifyingPlace = false

  createdOrganizationId: bigint | null

  steps: StepItem[] = [
    { label: 'Search' },
    { label: 'Verify' },
    { label: 'Link Instagram' },
    { label: 'Done' },
  ]

  constructor(
    private organizationService: OrganizationService,
    private validator: OrganizationCreateValidator,
    private navCtrl: NavController,
    private organizationCreateService: OrganizationCreateService,
    private toastController: ToastController,
    private modalCtrl: ModalController,
    private router: Router
  ) {
    addIcons({
      copyOutline,
      chevronForward,
      checkmarkCircle,
      logoGoogle,
      logoInstagram,
      openOutline
    })

    effect(() => {
      const current = this.searchPlacesQuery().trim()

      if(current == ""){
        this.searchPlacesResult = null
      }

      if (current === this.lastsearchPlacesFetchedQuery) {
        return
      }

      this.lastsearchPlacesFetchedQuery = current
      this.getPlacesSearchResult(current)
    })
  }

  ngOnInit() {
    this.organizationCreateService.addInstagram(
      create(AddInstagramHandleCommandSchema, {
        instagramHandle: null,
      })
    ).then(res => {
      this.instagramVerificationCode = res.verificationCode
      this.instagramVerificationEndTime = res.verificationEndTime
      this.instagramVerificationSecondsRemaining.set(
        Math.floor(((this.Number(res.verificationEndTime.seconds) * 1000 + Math.floor((res.verificationEndTime.nanos ?? 0) / 1_000_000)) - Date.now()) / 1000)
      )
      const igTimer = setInterval(() => {
        this.instagramVerificationSecondsRemaining.update(s => {
        if (s <= 1) {
          clearInterval(igTimer)
          return 0
        }
        return s - 1
        })
        
      }, 1000)
    })
  }

  validateInstagramHandle(handle: string){
    return /^(?!\.)(?!.*\.$)(?!.*\.\.)[a-zA-Z0-9._]{1,30}$/.test(handle)
  }

  Number(val: any){
    return Number(val)
  }
  
  goToPreviousSlide(){
    const swiperEl = this.swiperRef().nativeElement
    if (swiperEl && swiperEl.swiper) {
      swiperEl.swiper.slidePrev()
    }
  }

  goToNextSlide(isSectionValid: boolean){
    if(!isSectionValid){
      return
    }
    const swiperEl = this.swiperRef().nativeElement
    if (swiperEl && swiperEl.swiper) {
      swiperEl.swiper.slideNext()
    }
  }

  async getPlacesSearchResult(query: string){
    try{
      this.isSearchingPlaces = true
      this.searchPlacesResult = await this.organizationCreateService.searchPlaces(
        create(SearchPlacesQuerySchema, {
          searchQuery: query
        })
      )
    }
    catch(err){

    }
    finally{
      this.isSearchingPlaces = false
    }
  }

  onSearchInput(event: CustomEvent) {
    this.searchPlacesQuery.set(event.detail.value || '')
  }

  onSlideChange(event: Event): void {
    const customEvent = event as CustomEvent
    const swiperInstance = customEvent.detail?.[0]
    if (swiperInstance) {
      this.currentStep.set(swiperInstance.activeIndex)
    }
  }

  getCurrentIndex(): number {
    return this.swiperRef()?.nativeElement?.swiper?.activeIndex ?? 0
  }

  // 3. Programmatically move Swiper when clicking a step or "Next" button
  goToSlide(index: number): void {
    this.swiperRef()?.nativeElement?.swiper?.slideTo(index)
    this.currentStep.set(index)
  }

  async onCopiedToClipboard(){
      const toast = await this.toastController.create({
        message: "Copied to clipboard",
        duration: 2500,
        position: "bottom",
      })
      await toast.present()
  }

  selectPlace(place: SearchPlacesResponse_PlacesResult){
    this.selectedPlace = place
    this.placeWebsite.set(this.selectedPlace.websiteUrl)
    this.getPlaceVerificationToken().then(verificationCode => {
      this.placeVerificationCode = verificationCode
    })
    this.goToNextSlide(true)
  }

  async verifyPlace(googlePlaceId: string){
    this.isVerifyingPlace = true
    try{
      const verificationResult = await this.organizationService.createOrganization(
        create(CreateOrganizationCommandSchema, {
          googlePlaceId,
        })
      )
      if(verificationResult.organizationId == null){
        this.showVerificationFailedPopup()
      }
      this.createdOrganizationId = verificationResult.organizationId
      this.goToNextSlide(true)
    }
    catch(err) {
      this.showConnectionError()
    }
    finally {
      this.isVerifyingPlace = false
    }
  }

  async showVerificationFailedPopup(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: VerificationFailedModalComponent,
      cssClass: 'centered-dialog-modal',
    });

    await modal.present();

    const { role } = await modal.onWillDismiss();
    if (role === 'retry') {
      this.verifyPlace(this.selectedPlace.id)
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

  skipInstagramVerification(){
    this.instagramHandle = ""
    this.goToNextSlide(true)
  }

  async viewOrganizationProfile(){
    this.navCtrl.navigateBack(AppRoutes.Dashboard())
    await new Promise((resolve) => setTimeout(resolve, 100))
    this.router.navigateByUrl(AppRoutes.Organization(this.createdOrganizationId.toString()))
  }

  goToDashboard(){
    this.navCtrl.navigateBack(AppRoutes.Dashboard())
  }

  generatePlaceVerificationUrl = (): string => {
    if(this.placeWebsite() == ""){
      return ""
    }
    const trimmed = this.placeWebsite().trim()
    const normalizedUrl = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
      ? trimmed
      : `https://${trimmed}`

    const parsed = new URL(normalizedUrl)
    parsed.searchParams.set("verification-code", this.placeVerificationCode)

    const result = parsed.toString()
    const hadTrailingSlash = trimmed.split('?')[0].endsWith('/')

    return parsed.pathname === '/' && !hadTrailingSlash
      ? result.replace('/?', '?')
      : result
  }

  async getPlaceVerificationToken(
    /**
     * Optional parameter that when provided carries out the place verification process
     */
    googlePlaceId?: string
  ): Promise<string | null> {
    this.placeVerificationCode = null
    this.isFetchingPlaceVerificationCode = true
    this.errorFetchingPlaceVerificationCode = false
    try{
      var response = await this.organizationService.createOrganization(
        create(CreateOrganizationCommandSchema, { 
          googlePlaceId
        })
      )
      this.placeVerificationCode = response.verificationCode
      return response.verificationCode
    }
    catch(err){
      this.errorFetchingPlaceVerificationCode = true
    }
    finally {
      this.isFetchingPlaceVerificationCode = false
    }
    return null;
  }



    async copyPlaceVerificationUrl(): Promise<void> {
      try {
        await navigator.clipboard.writeText(this.generatePlaceVerificationUrl())
        this.placeVerificationUrlCopied.set(true)
        setTimeout(() => this.placeVerificationUrlCopied.set(false), 2000)
      } catch (err) {
        console.error('Failed to copy URL:', err)
      }
    }



    extractInstagramUsername(input: string): string {
      const RESERVED_HANDLES = new Set([
        'p',
        'reel',
        'reels',
        'stories',
        'explore',
        'accounts',
        'direct',
        'tv',
        'channel',
        'about',
        'developer',
        'legal',
        'privacy',
        'terms',
      ])

      const trimmed = input.trim()
      if (!trimmed) {
        return ''
      }

      let candidate = ''

      // 1. Check if input looks like an Instagram URL or domain
      if (/^(https?:\/\/)?(www\.)?(instagram\.com|instagr\.am)\//i.test(trimmed)) {
        try {
          const normalizedUrl = /^https?:\/\//i.test(trimmed)
            ? trimmed
            : `https://${trimmed}`

          const parsed = new URL(normalizedUrl)
          const segments = parsed.pathname.split('/').filter(Boolean)

          if (segments.length === 0) {
            return ''
          }

          candidate = segments[0]
        } catch {
          return ''
        }
      } else {
        // 2. Treat as a plain handle (strip a single leading '@' if present)
        candidate = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed
      }

      const normalizedCandidate = candidate.toLowerCase()

      // 3. Reject reserved Instagram routes/names for both URLs and plain handles
      if (RESERVED_HANDLES.has(normalizedCandidate)) {
        return ''
      }

      // 4. Validate against Instagram username rules
      const isValidInstagramHandle =
        /^(?!.*\.\.)(?!.*\.$)[a-zA-Z0-9_][a-zA-Z0-9._]{0,29}$/.test(normalizedCandidate)

      return isValidInstagramHandle ? normalizedCandidate : ''
    }


}
