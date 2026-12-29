import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular/standalone';

@Component({
  selector: 'app-add-edit-discount-code',
  templateUrl: './add-edit-discount-code.page.html',
  styleUrls: ['./add-edit-discount-code.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule]
})
export class AddEditDiscountCodePage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
