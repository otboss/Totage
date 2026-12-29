import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddEditDiscountCodePage } from './add-edit-discount-code.page';

describe('AddEditDiscountCodePage', () => {
  let component: AddEditDiscountCodePage;
  let fixture: ComponentFixture<AddEditDiscountCodePage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AddEditDiscountCodePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
