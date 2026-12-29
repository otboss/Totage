import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddEditInstagramPage } from './add-edit-instagram.page';

describe('AddEditInstagramPage', () => {
  let component: AddEditInstagramPage;
  let fixture: ComponentFixture<AddEditInstagramPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AddEditInstagramPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
