import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  atOutline,
  checkmarkOutline,
  copyOutline,
  informationCircleOutline,
  logoInstagram,
  openOutline,
} from 'ionicons/icons';
import { AddEditInstagramService } from './add-edit-instagram.service';
import { create } from '@bufbuild/protobuf';
import { AddInstagramHandleCommandSchema } from 'src/app/shared/services/client/modules/organization/api/organization_pb';
import { ModalController } from '@ionic/angular';
import { VerificationFailedModalComponent } from '../../organization-create/verification-failed-modal/verification-failed-modal.component';

@Component({
  providers: [ModalController],
  selector: 'app-add-instagram',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonIcon,
    IonInput,
    IonButton,
    IonSpinner,
  ],
  templateUrl: './add-edit-instagram.page.html',
  styleUrls: ['./add-edit-instagram.page.scss'],
})
export class AddEditInstagramPage {
  private toastCtrl = inject(ToastController)
  private addEditInstagramService = inject(AddEditInstagramService)
  private modalCtrl = inject(ModalController) 

  // Replace with verification code fetched from your backend
  verificationCode = signal('a36b6724-3ace-480d-a75e-9c32101f969e');
  copied = signal(false);
  isSubmitting = signal(false);

  handleControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });

  private rawInput = toSignal(this.handleControl.valueChanges, {
    initialValue: '',
  });

  // Extracts clean username from "@handle", "handle", or "https://instagram.com"
  cleanedHandle = computed(() => {
    const value = this.rawInput().trim();
    if (!value) return '';

    const urlMatch = value.match(
      /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([a-zA-Z0-9._]+)\/?/i
    );
    if (urlMatch?.[1]) {
      return urlMatch[1];
    }

    return value.replace(/^@/, '');
  });

  isValidHandle = computed(() => {
    const handle = this.cleanedHandle();
    return /^[a-zA-Z0-9._]{1,30}$/.test(handle);
  });

  constructor() {
    addIcons({
      logoInstagram,
      atOutline,
      copyOutline,
      checkmarkOutline,
      informationCircleOutline,
      openOutline,
      alertCircleOutline,
    });
  }

  async ngOnInit(){
    try{
      const verificationCodeResponse = await this.addEditInstagramService.addInstagram(
        create(AddInstagramHandleCommandSchema)
      )
      this.verificationCode.set(verificationCodeResponse.verificationCode)
    }
    catch(err){
      // TODO: Handle failed to retrieve verification code
    }
  }

  async copyVerificationCode() {
    try {
      await navigator.clipboard.writeText(this.verificationCode());
      this.copied.set(true);

      const toast = await this.toastCtrl.create({
        message: 'Verification code copied to clipboard',
        duration: 2000,
        position: 'bottom',
      });
      await toast.present();

      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      const toast = await this.toastCtrl.create({
        message: 'Unable to copy verification code',
        duration: 2000,
        color: 'danger',
      });
      await toast.present();
    }
  }

  openInstagram() {
    const handle = this.cleanedHandle();
    const targetUrl = handle
      ? `https://instagram.com{handle}/`
      : 'https://instagram.com';

    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  }

  async onSubmit() {
    this.handleControl.markAsTouched();
    if (!this.isValidHandle() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    const handle = this.cleanedHandle();

    try {
      // TODO: Call your Go backend endpoint to verify bio code and sync profile photo + bio
      
      const verificationResponse = await this.addEditInstagramService.addInstagram(
        create(AddInstagramHandleCommandSchema, {
          instagramHandle: handle
        })
      )

      if(verificationResponse.successToken == null)
      {
        this.showVerificationFailedPopup()
        return;
      }


      console.log('Linking Instagram handle:', handle, 'with code:', this.verificationCode());
    } 
    catch(err)
    {
      // TODO: 
    }
    finally {
      this.isSubmitting.set(false);
    }
  }

  async showVerificationFailedPopup(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: VerificationFailedModalComponent,
      cssClass: 'centered-dialog-modal',
    });

    await modal.present();

    // const { role } = await modal.onWillDismiss();
    // if (role === 'retry') {
    //   this.verifyPlace(this.selectedPlace.id)
    // }
  }
}
