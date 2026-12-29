import { TestBed } from '@angular/core/testing';

import { AddEditInstagramService } from './add-edit-instagram.service';

describe('AddEditInstagramService', () => {
  let service: AddEditInstagramService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AddEditInstagramService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
