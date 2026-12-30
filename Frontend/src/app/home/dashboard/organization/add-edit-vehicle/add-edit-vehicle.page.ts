import { Component, OnInit, ChangeDetectionStrategy, CUSTOM_ELEMENTS_SCHEMA, ViewChild, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton, IonGrid, IonRow, IonInput, IonButton, IonToggle, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonCheckbox, IonModal, IonIcon, NavController, ToastController, IonRouterOutlet, IonCard, AlertController, IonRange, IonDatetime, IonLabel, IonPicker, IonPickerColumn, IonPickerColumnOption } from '@ionic/angular/standalone';
import { AppRoutes } from 'src/constants/AppRoutes';
import { CreateRentalVehicleCommandSchema, CreateTruckCommandSchema, CreateVehicleCommandSchema, CreateVehicleResponse, CreateVehicleResponseSchema, DeleteVehicleCommandSchema, FuelType, GetJobTimeslotsQuerySchema, GetRentalVehicleQuerySchema, GetTruckQuerySchema, GetVehicleQuerySchema, RentalVehicle, SetJobTimeslotCommandSchema, TogglePublicityRentalVehicleCommandSchema, TogglePublicityTruckTruckCommandSchema, UpdateVehicleDriverCommandSchema, Vehicle } from 'src/app/shared/services/client/modules/logistic/api/logistic_pb';
import { AddEditRentalVehicleValidator, AddEditTruckValidator, AddEditVehicleValidator, SetJobTimeslotValidator } from './add-edit-vehicle.validator';
import { create } from '@bufbuild/protobuf';
import { ActivatedRoute, Router } from '@angular/router';
import { AddEditVehicleService } from './add-edit-vehicle.service';
import { Truck, TruckCreate_BedSizeSchema } from 'src/app/shared/services/client/shared/api/truck_pb';
import { Account, GetDriversQuerySchema } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { add, closeCircleOutline, personOutline, trashBinOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';
import { FreightTruckProperty } from 'src/app/shared/services/client/shared/api/freight_truck_class_pb';
import { toTitleCase } from 'src/utils/toTitleCase';
import { GetEnrollmentQuerySchema, SetEnrollmentCommandSchema } from 'src/app/shared/services/client/modules/order/api/order_pb';
import { OrderType } from 'src/app/shared/services/client/shared/api/order_type_pb';
import { JobTimeslot, JobTimeslotSchema } from 'src/app/shared/services/client/shared/api/job_timeslot_pb';
import { OrderTypeCards } from 'src/models/OrderTypeCards';
import { Weekdays } from 'src/app/shared/services/client/shared/api/weekdays_pb';

@Component({
  selector: 'app-add-edit-vehicle',
  templateUrl: './add-edit-vehicle.page.html',
  styleUrls: ['./add-edit-vehicle.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IonPicker, IonPickerColumn, IonPickerColumnOption, IonDatetime, IonLabel, IonContent, IonHeader, IonTitle, IonToolbar, FormsModule, IonButtons, IonBackButton, IonGrid, IonRow, IonInput, IonButton, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, IonCheckbox, IonToggle, IonModal, IonIcon, IonCard, IonRange],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class AddEditVehiclePage implements OnInit {
  readonly noticePeriodValues: number[] = [1, 2, 4, 6, 12, 24]
  readonly dashboardPage: string = AppRoutes.Dashboard()
  updateVehicleForm: typeof this.validatorVehicle.updateForm = (x, y) => this.validatorVehicle.updateForm(x, y)
  updateTruckForm: typeof this.validatorTruck.updateForm = (x, y) => this.validatorTruck.updateForm(x, y)
  updateRentalVehicleForm: typeof this.validatorRentalVehicle.updateForm = (x, y) => this.validatorRentalVehicle.updateForm(x, y)

  updateJobTimeslotForm<K extends keyof JobTimeslot & string>(
    index: number,
    field: K,
    event: Event,
    extraValue?: string
  ) {
    const input = (event?.target as HTMLInputElement) ?? null
    const value = input?.value ?? extraValue

    const path = `jobTimeslots.${index}.${field}` as any

    if (field === 'weekdays') {
      const weekdays = new Set(this.validatorJobTimeslot.formValues().jobTimeslots[index].weekdays)
      weekdays.delete(Number(extraValue) as Weekdays)
      if ((event as any).detail.checked) {
        weekdays.add(Number(extraValue) as Weekdays)
      }
      this.validatorJobTimeslot.updateForm(path, Array.from(weekdays))
      return
    }

    this.validatorJobTimeslot.updateForm(path, !isNaN(Number(value)) ? Number(value) : value)
  }

  @ViewChild('swiper', { static: false }) swiperRef!: ElementRef

  vehicle: Vehicle | null = null
  organizationId: bigint | null = null

  rentalVehicle: RentalVehicle | null = null
  truck: Truck | null = null
  drivers: Array<Account> | null = null
  FuelType = FuelType
  Weekdays = Weekdays
  FreightTruckProperty = FreightTruckProperty

  formErrorsVehicle = this.validatorVehicle.formErrors
  formErrorsTruck = this.validatorTruck.formErrors
  formErrorsRentalVehicle = this.validatorRentalVehicle.formErrors
  formErrorsJobTimeslot = this.validatorJobTimeslot.formErrors

  showFieldErrorsVehicle = this.validatorVehicle.showFieldErrors
  showFieldErrorsTruck = this.validatorTruck.showFieldErrors
  showFieldErrorsRentalVehicle = this.validatorRentalVehicle.showFieldErrors
  showFieldErrorsJobTimeslot = this.validatorJobTimeslot.showFieldErrors

  toTitleCase = toTitleCase
  selectedEnrollments: Partial<Record<OrderType, true>> = {}

  isSubmitAttempted: boolean = false
  isSubmitting: boolean = false
  isSelectDriverModalOpen: boolean = false
  vehicleCategory: "commercial" | "private" = "commercial"

  activeTimePicker: { index: number; type: 'start' | 'end' } | null = null
  isDateTimeReady: boolean = false

  compatibleEnrollment: Array<OrderType> | null = null

  OrderTypeCards = OrderTypeCards
  standardCommercialCards = Object.values(OrderTypeCards).filter(x => !(<Partial<Record<OrderType, true>>>{ [OrderType.EGG]: true, [OrderType.VEHICLE_RENTAL]: true, [OrderType.CESSPOOL]: true, [OrderType.CONSTRUCTION]: true })[x.orderType])

  readonly fuelTypeOptions = Object.keys(FuelType).filter(x => isNaN(parseInt(x))).slice(1)
  readonly truckPropertiesOptions = () => Object.keys(FreightTruckProperty).filter(x => isNaN(parseInt(x))).slice(1).filter(x =>
    !!this.validatorTruck.formValues().truck.bedSize.heightMm === [FreightTruckProperty[FreightTruckProperty.FREEZER], FreightTruckProperty[FreightTruckProperty.REFRIGERATED], FreightTruckProperty[FreightTruckProperty.STANDARD_BOX]].includes(x)
  )

  constructor(
    public validatorVehicle: AddEditVehicleValidator,
    public validatorTruck: AddEditTruckValidator,
    public validatorRentalVehicle: AddEditRentalVehicleValidator,
    public validatorJobTimeslot: SetJobTimeslotValidator,
    private addEditVehicleService: AddEditVehicleService,
    private router: Router,
    private route: ActivatedRoute,
    private navCtrl: NavController,
    private toastController: ToastController,
    private routerOutlet: IonRouterOutlet,
    private alertController: AlertController
  ) {
    addIcons({ trashBinOutline, add, closeCircleOutline, personOutline })
  }

  async ngOnInit() {
    try {
      this.vehicle = <Vehicle>history.state?.vehicle ?? null
      this.organizationId = <bigint>history.state?.organizationId ?? null
      const vehicleId = this.route.snapshot.paramMap.get('vehicleId')

      if (this.vehicle !== null) {
        this.addEditVehicleService.getEnrollment(
          create(GetEnrollmentQuerySchema, {
            vehicleId: this.vehicle.vehicleId
          })
        ).then(resp => {
          resp.orderTypes.forEach(orderType => {
            this.selectedEnrollments[orderType] = true
          })
        })
        this.addEditVehicleService.getJobTimeslots(
          create(GetJobTimeslotsQuerySchema, {
            vehicleId: this.vehicle.vehicleId
          })
        ).then(resp => {
          this.validatorJobTimeslot.updateForm("jobTimeslots", resp.jobTimeslot)
        })
      } else {
        this.validatorJobTimeslot.updateForm("jobTimeslots", [create(JobTimeslotSchema)])
      }

      this.isSubmitAttempted = false
      this.validatorVehicle.reset()
      this.validatorRentalVehicle.reset()
      this.validatorTruck.reset()
      this.validatorJobTimeslot.reset()
      this.validatorVehicle.updateForm('organizationId', BigInt(this.route.snapshot.paramMap.get('organizationId')))

      this.addEditVehicleService.getDrivers(
        create(GetDriversQuerySchema, {
          organizationId: BigInt(this.validatorVehicle.formValues().organizationId),
        })
      )
        .then(getDriversResponse => this.drivers = getDriversResponse.drivers)
        .catch(err => { /** TODO: Handle error */ })

      if (vehicleId !== null && this.vehicle === null) {
        const vehicleResponse = await this.addEditVehicleService.getVehicle(
          create(GetVehicleQuerySchema, {
            vehicleId: BigInt(vehicleId)
          })
        )
        this.vehicle = vehicleResponse.vehicle
      }

      if (this.vehicle === null) {
        return
      }
      this.updateVehicleForm('driverAccountId', this.vehicle.driverAccountId)
      this.updateVehicleForm('chassisNumber', this.vehicle.chassisNumber)
      this.updateVehicleForm('licensePlateNumber', this.vehicle.licensePlateNumber)
      this.updateVehicleForm('make', this.vehicle.make)
      this.updateVehicleForm('model', this.vehicle.model)
      this.updateVehicleForm('fuelType', this.vehicle.fuelType)
      this.updateVehicleForm('year', this.vehicle.year)
      this.updateVehicleForm('seatingCapacity', this.vehicle.seatingCapacity)
      this.updateVehicleForm('isManualTransmission', this.vehicle.isManualTransmission)

      if (this.validatorJobTimeslot.formValues().jobTimeslots.length === 0) {
        this.addJobTimeslot()
      }

      if (this.vehicle?.rentalVehicleId) {
        this.addEditVehicleService.getRentalVehicle(
          create(GetRentalVehicleQuerySchema, {
            vehicleId: BigInt(vehicleId)
          })
        )
          .then(rentalVehicleResponse => {
            this.rentalVehicle = rentalVehicleResponse.rentalVehicle ?? null

            this.validatorRentalVehicle.formValues()
            this.validatorRentalVehicle.updateForm('rentalVehicle', {
              ...this.validatorRentalVehicle.formValues().rentalVehicle,
              ...rentalVehicleResponse.rentalVehicle,
            })
          })
          .catch(err => { /** TODO: Handle error */ })
      }

      if (this.vehicle?.truckId) {
        this.addEditVehicleService.getTruck(
          create(GetTruckQuerySchema, {
            vehicleId: BigInt(vehicleId)
          })
        )
          .then(truckResponse => {
            this.truck = truckResponse.truck ?? null

            this.validatorTruck.updateForm('truck', {
              ...this.validatorTruck.formValues().truck,
              cost: this.truck.cost,
              freightPricePerKm: this.truck.freightPricePerKm,
              property: this.truck.property,
              isPublic: this.truck.isPublic,
              bedSize: {
                ...create(TruckCreate_BedSizeSchema),
                lengthMm: this.truck.bedSize.lengthMm,
                widthMm: this.truck.bedSize.widthMm,
                heightMm: this.truck.bedSize.heightMm
              }
            })
          })
          .catch(err => { /** TODO: Handle error */ })
      }
    }
    catch (err) {
      console.error(err)
    }
  }

  async onSubmit() {
    this.isSubmitting = true
    this.isSubmitAttempted = true
    try {
      if (!this.validatorVehicle.isValid()) {
        return
      }
      if (this.validatorRentalVehicle.formValues().rentalVehicle.isPublic && !this.validatorRentalVehicle.isValid()) {
        return
      }
      if (this.validatorTruck.formValues().truck.isPublic && !this.validatorTruck.isValid()) {
        return
      }
      if (!this.validatorJobTimeslot.isValid() && this.validatorJobTimeslot.formErrors().vehicleId === null) {
        return
      }
      for (const [index, timeslot] of this.validatorJobTimeslot.formValues().jobTimeslots.entries()) {
        if (timeslot.noticePeriodMs === 0) {
          this.updateJobTimeslotForm(index, 'noticePeriodMs', null, (3600000).toString())
        }
        for (const fieldError of Object.values(this.validatorJobTimeslot.formErrors().jobTimeslots[index])) {
          if (fieldError != null) {
            return
          }
        }
        if (((timeslot.endHH * 60 + timeslot.endMM) > (timeslot.startHH * 60 + timeslot.startMM)) === false) {
          const alert = await this.alertController.create({
            header: 'Error',
            message: 'Schedule end times must be strictly after their start times',
            buttons: ['OK'],
          })
          await alert.present()
          return
        }
      }

      const createVehicleResponse: CreateVehicleResponse = this.vehicle?.vehicleId != null ?
        create(CreateVehicleResponseSchema, {
          vehicleId: this.vehicle!.vehicleId
        }) :
        await this.addEditVehicleService.createVehicle(
          create(CreateVehicleCommandSchema, {
            ...this.validatorVehicle.formValues(),
            fuelType: this.validatorVehicle.formValues().fuelType,
          })
        )

      this.validatorJobTimeslot.updateForm('vehicleId', createVehicleResponse.vehicleId)

      if (this.vehicle !== null && this.vehicle?.driverAccountId !== this.validatorVehicle.formValues().driverAccountId) {
        this.addEditVehicleService.updateVehicleDriver(
          create(UpdateVehicleDriverCommandSchema, {
            vehicleId: this.vehicle.vehicleId
          })
        )
      }

      if (this.validatorTruck.formValues().truck.isPublic) {
        await this.addEditVehicleService.createTruck(
          create(CreateTruckCommandSchema, {
            vehicleId: createVehicleResponse.vehicleId,
            truck: this.validatorTruck.formValues().truck,
          })
        )
        this.addEditVehicleService.setEnrollment(
          create(SetEnrollmentCommandSchema, {
            vehicleId: createVehicleResponse.vehicleId,
            orderTypes: Object.keys(this.selectedEnrollments).map(x => parseInt(x)) as Array<OrderType>
          })
        )
      }

      await this.addEditVehicleService.toggleTruckPublicity(
        create(TogglePublicityTruckTruckCommandSchema, {
          vehicleId: createVehicleResponse.vehicleId,
          IsPublic: this.validatorTruck.formValues().truck.isPublic
        })
      )

      if (this.validatorRentalVehicle.formValues().rentalVehicle.isPublic) {
        await this.addEditVehicleService.createRentalVehicle(
          create(CreateRentalVehicleCommandSchema, {
            vehicleId: createVehicleResponse.vehicleId,
            rentalVehicle: this.validatorRentalVehicle.formValues().rentalVehicle,
          })
        )
      }

      await this.addEditVehicleService.toggleRentalVehiclePublicity(
        create(TogglePublicityRentalVehicleCommandSchema, {
          vehicleId: createVehicleResponse.vehicleId,
          IsPublic: this.validatorRentalVehicle.formValues().rentalVehicle.isPublic
        })
      )

      await this.addEditVehicleService.setJobTimeslots(
        create(SetJobTimeslotCommandSchema, this.validatorJobTimeslot.formValues())
      )

      if (this.routerOutlet && this.routerOutlet.canGoBack()) {
        this.navCtrl.pop()
      } else {
        this.navCtrl.navigateBack(AppRoutes.Dashboard())
      }

      const toast = await this.toastController.create({
        message: `Vehicle ${this.vehicle ? 'updated' : 'created'} successfully`,
        duration: 2500,
        position: "bottom",
      })
      await toast.present()
    }
    catch (err) {
      console.error(err)
      const toast = await this.toastController.create({
        message: 'Check internet conneection',
        duration: 2500,
        position: "bottom",
      })
      await toast.present()
    }
    finally {
      this.isSubmitting = false
    }
  }

  setVehicleCategory(category: any) {
    this.vehicleCategory = category.toString()
  }

  BigInt = (val: string) => {
    if (val === "") {
      return null
    }
    return BigInt(val)
  }

  parseInt(val: string) {
    if (val === "") {
      return null
    }
    return parseInt(val)
  }

  parseFloat(val: string) {
    if (val === "") {
      return null
    }
    return parseFloat(val)
  }

  getIsPrivateEnabled(): boolean {
    return this.validatorRentalVehicle.formValues().rentalVehicle?.isPublic ?? false
  }

  getIsCommercialEnabled(): boolean {
    return this.validatorTruck.formValues().truck?.isPublic ?? false
  }

  getCommercialProperty() {
    return this.validatorTruck.formValues().truck.property
  }

  toggleSelectDriverModal(isOpen: boolean) {
    this.isSelectDriverModalOpen = isOpen;
  }

  selectDriver(accountId: string) {
    this.updateVehicleForm('driverAccountId', (accountId ? BigInt(accountId) : 0n) as any)
    this.isSelectDriverModalOpen = false
  }

  getTruckHeight() {
    return this.validatorTruck.formValues().truck?.bedSize?.heightMm ?? 0
  }

  getDriverAccountId() {
    return this.validatorVehicle.formValues().driverAccountId ?? this.vehicle?.driverAccountId ?? ''
  }

  get selectedDriver(): Account | undefined {
    const currentDriverId = this.getDriverAccountId();
    return this.drivers?.find(d => d.accountId === currentDriverId);
  }

  getRentalVehicleDriverRequired(): boolean {
    return this.validatorRentalVehicle.formValues().rentalVehicle.isDriverMandatory
  }

  getFuelType(val: any) {
    return FuelType[parseInt(val)] ?? null
  }

  getFuelTypeNumberFromFuelName(val: string): number {
    return FuelType[val as any] as any
  }

  getTruckProperty(val: any) {
    return FreightTruckProperty[parseInt(val)] ?? null
  }

  getTruckPropertyFromPropertyName(val: string): number {
    return FreightTruckProperty[val as any] as any
  }

  goToNextSlide(isSectionValid: boolean) {
    if (!isSectionValid) {
      return
    }
    const swiperEl = this.swiperRef.nativeElement
    if (swiperEl && swiperEl.swiper) {
      swiperEl.swiper.slideNext()
      this.isSubmitAttempted = false
    }
  }

  goToPreviousSlide() {
    const swiperEl = this.swiperRef.nativeElement
    if (swiperEl && swiperEl.swiper) {
      swiperEl.swiper.slidePrev()
    }
  }

  isVehicleFormValid() {
    return this.validatorVehicle.isValid()
  }

  isCommercialFormValid() {
    return this.validatorTruck.isValid()
  }

  isPrivateVehicleFormValid() {
    return this.validatorRentalVehicle.isValid()
  }

  async deleteVehicle() {
    const alert = await this.alertController.create({
      header: 'Remove',
      message: 'Are you sure you want to remove this vehicle?',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          cssClass: 'secondary',
          handler: () => { }
        },
        {
          text: 'Ok',
          handler: () => {
            this.addEditVehicleService.deleteVehicle(
              create(DeleteVehicleCommandSchema, {
                vehicleId: this.vehicle.vehicleId,
                organizationId: this.organizationId,
              })
            ).then(async res => {
              if (this.routerOutlet && this.routerOutlet.canGoBack()) {
                this.navCtrl.pop()
              } else {
                this.navCtrl.navigateBack(AppRoutes.Dashboard())
              }
              const toast = await this.toastController.create({
                message: `Vehicle removed successfully`,
                duration: 2500,
                position: "bottom",
              })
              await toast.present()
            }).catch(async err => {
              const toast = await this.toastController.create({
                message: `Error while removing vehicle`,
                duration: 2500,
                position: "bottom",
              })
              await toast.present()
            })
          }
        }
      ]
    });

    await alert.present();
  }

  getJobTimeslots() {
    return this.validatorJobTimeslot.formValues().jobTimeslots
  }

  removeJobTimeslot(index: number) {
    const jobTimeslot = this.validatorJobTimeslot.formValues().jobTimeslots
    jobTimeslot.splice(index, 1)
    this.validatorJobTimeslot.updateForm("jobTimeslots", jobTimeslot)
  }

  addJobTimeslot() {
    const jobTimeslot = this.validatorJobTimeslot.formValues().jobTimeslots
    jobTimeslot.push(create(JobTimeslotSchema))
    this.validatorJobTimeslot.updateForm("jobTimeslots", jobTimeslot)
  }

  toggleEnrollmentSelection(orderType: OrderType) {
    if (this.selectedEnrollments[orderType]) {
      delete this.selectedEnrollments[orderType]
      return
    }
    this.selectedEnrollments[orderType] = true
  }

  getSelectedEnrollmentsLength(): number {
    return Object.keys(this.selectedEnrollments).length
  }

  getNoticePeriodIndex(noticePeriodMs: number): number {
    const hours = (noticePeriodMs || 0) / 3600000;
    let closestIndex = 0;
    let minDiff = Math.abs(this.noticePeriodValues[0] - hours);

    for (let i = 1; i < this.noticePeriodValues.length; i++) {
      const diff = Math.abs(this.noticePeriodValues[i] - hours);
      if (diff < minDiff) {
        minDiff = diff;
        closestIndex = i;
      }
    }

    return closestIndex;
  }

  formatTimeslotNoticePeriodPin = (index: number): string => {
    return `${this.noticePeriodValues[index]}hr`;
  };

  // formatTimeDisplay(hh: number | undefined, mm: number | undefined): string {
  //   const h = (hh ?? 0).toString().padStart(2, '0');
  //   const m = (mm ?? 0).toString().padStart(2, '0');
  //   return `${h}:${m}`;
  // }

  formatTimeToIso(hh: number | undefined, mm: number | undefined): string {
    return `2026-01-01T${this.formatTimeDisplay(hh, mm)}:00`;
  }

  getMinEndTime(timeslot: JobTimeslot): string {
    const startH = timeslot.startHH ?? 0;
    const startM = timeslot.startMM ?? 0;
    const totalMin = Math.min(startH * 60 + startM + 1, 23 * 60 + 59);
    const minH = Math.floor(totalMin / 60).toString().padStart(2, '0');
    const minM = (totalMin % 60).toString().padStart(2, '0');
    return `2026-01-01T${minH}:${minM}:00`;
  }

  onTimeslotTimeChange(index: number, type: 'start' | 'end', event: Event): void {
    const isoValue = (event as CustomEvent).detail?.value as string | undefined;
    if (!isoValue) return;

    const timePart = isoValue.includes('T') ? isoValue.split('T')[1] : isoValue;
    const [hhStr, mmStr] = timePart.split(':');
    const hh = parseInt(hhStr, 10);
    const mm = parseInt(mmStr, 10);

    if (isNaN(hh) || isNaN(mm)) return;

    if (type === 'start') {
      this.validatorJobTimeslot.updateForm(`jobTimeslots.${index}.startHH` as any, hh);
      this.validatorJobTimeslot.updateForm(`jobTimeslots.${index}.startMM` as any, mm);
    } else {
      this.validatorJobTimeslot.updateForm(`jobTimeslots.${index}.endHH` as any, hh);
      this.validatorJobTimeslot.updateForm(`jobTimeslots.${index}.endMM` as any, mm);
    }
  }

  isTimeslotTimeRangeInvalid(timeslot: JobTimeslot): boolean {
    const startMinutes = (timeslot.startHH ?? 0) * 60 + (timeslot.startMM ?? 0);
    const endMinutes = (timeslot.endHH ?? 0) * 60 + (timeslot.endMM ?? 0);
    return endMinutes <= startMinutes;
  }

  openTimePicker(index: number, type: 'start' | 'end') {
    this.activeTimePicker = { index, type };
  }

  closeTimePicker() {
    this.isDateTimeReady = false;
    this.activeTimePicker = null;
  }

  onTimeModalDidPresent() {
    requestAnimationFrame(() => {
      this.isDateTimeReady = true;
    });
  }

  readonly hours12List = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  readonly minutesList = Array.from({ length: 60 }, (_, i) => i);

  formatHour12Label(hh24: number): string {
    const period = hh24 >= 12 ? 'PM' : 'AM';
    const h12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
    return `${h12.toString().padStart(2, '0')} ${period}`;
  }

  formatTimeDisplay(hh: number | undefined, mm: number | undefined): string {
    const h24 = hh ?? 0;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = (h24 % 12 === 0 ? 12 : h24 % 12).toString().padStart(2, '0');
    const m = (mm ?? 0).toString().padStart(2, '0');
    return `${h12}:${m} ${period}`;
  }

  onPickerColumnChange(index: number, type: 'start' | 'end', part: 'HH' | 'MM', event: Event) {
    const val = Number((event as CustomEvent).detail?.value);
    if (isNaN(val)) return;
    const field = `${type}${part}` as keyof JobTimeslot & string;
    this.validatorJobTimeslot.updateForm(`jobTimeslots.${index}.${field}` as any, val);
  }

    onPicker12Change(
    index: number,
    type: 'start' | 'end',
    part: 'HH12' | 'MM' | 'MERIDIEM',
    event: Event
  ) {
    const rawVal = (event as CustomEvent).detail?.value;
    if (rawVal === undefined || rawVal === null) return;

    const slot = this.getJobTimeslots()[index];
    if (!slot) return;

    if (part === 'MM') {
      const mm = Number(rawVal);
      if (isNaN(mm)) return;
      this.validatorJobTimeslot.updateForm(`jobTimeslots.${index}.${type}MM` as any, mm);
      return;
    }

    const currentHH24 = type === 'start' ? (slot.startHH ?? 0) : (slot.endHH ?? 0);
    const nextHour12 = part === 'HH12' ? Number(rawVal) : this.getHour12(currentHH24);
    const nextMeridiem = part === 'MERIDIEM' ? (rawVal as 'AM' | 'PM') : this.getMeridiem(currentHH24);
    const nextHH24 = this.to24Hour(nextHour12, nextMeridiem);

    this.validatorJobTimeslot.updateForm(`jobTimeslots.${index}.${type}HH` as any, nextHH24);
  }


  getHour12(hh24: number | undefined): number {
    const h = hh24 ?? 0;
    return h % 12 === 0 ? 12 : h % 12;
  }

  getMeridiem(hh24: number | undefined): 'AM' | 'PM' {
    return (hh24 ?? 0) >= 12 ? 'PM' : 'AM';
  }

  to24Hour(hour12: number, meridiem: 'AM' | 'PM'): number {
    if (meridiem === 'AM') {
      return hour12 === 12 ? 0 : hour12;
    }
    return hour12 === 12 ? 12 : hour12 + 12;
  }


}
