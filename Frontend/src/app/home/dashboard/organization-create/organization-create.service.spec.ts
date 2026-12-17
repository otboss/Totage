import { TestBed } from '@angular/core/testing';

import { OrganizationCreateService } from './organization-create.service';

describe('OrganizationCreateService', () => {
  let service: OrganizationCreateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OrganizationCreateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
