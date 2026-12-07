import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { SettingsSheetComponent } from './settings-sheet.component';

describe('SettingsSheetComponent', () => {
  let component: SettingsSheetComponent;
  let fixture: ComponentFixture<SettingsSheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsSheetComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsSheetComponent);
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
