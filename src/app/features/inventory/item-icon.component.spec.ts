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

  it('should map the category to a fallback icon', () => {
    expect(fixture.componentInstance.categoryIcon().name).toBe('flask-outline');
  });

  it('should resolve a custom item icon', () => {
    fixture.componentRef.setInput('icon', 'swords/sword_01');
    fixture.detectChanges();
    expect(fixture.componentInstance.customIcon()?.src).toContain('assets/item-icons/swords/sword_01.png');
  });
});
