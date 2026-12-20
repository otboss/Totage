import { TestBed } from '@angular/core/testing';

import { AddEditOrderPaymentMethodService } from './add-edit-order-payment-method.service';

describe('AddEditOrderPaymentMethodService', () => {
  let service: AddEditOrderPaymentMethodService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AddEditOrderPaymentMethodService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
