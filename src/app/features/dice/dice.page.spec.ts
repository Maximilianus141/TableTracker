import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { DicePage } from './dice.page';

describe('DicePage', () => {
  let component: DicePage;
  let fixture: ComponentFixture<DicePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DicePage],
    }).compileComponents();

    fixture = TestBed.createComponent(DicePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reject an invalid expression', () => {
    component.expression.set('abc');
    component.rollCustom();
    expect(component.error()).toBeTruthy();
  });
});
