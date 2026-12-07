import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { ItemIconComponent } from './item-icon.component';

describe('ItemIconComponent', () => {
  let fixture: ComponentFixture<ItemIconComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ItemIconComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ItemIconComponent);
    fixture.componentRef.setInput('category', 'Trank');
    fixture.detectChanges();
  });

  it('should map the category to an icon', () => {
    expect(fixture.componentInstance.icon().name).toBe('flask-outline');
  });
});
