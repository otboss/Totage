import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GoLivePage } from './go-live.page';

describe('GoLivePage', () => {
  let component: GoLivePage;
  let fixture: ComponentFixture<GoLivePage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(GoLivePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
