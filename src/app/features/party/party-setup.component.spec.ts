import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { PartySetupComponent } from './party-setup.component';

describe('PartySetupComponent', () => {
  let component: PartySetupComponent;
  let fixture: ComponentFixture<PartySetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PartySetupComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PartySetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start closed', () => {
    expect(component.isOpen()).toBe(false);
  });
});
