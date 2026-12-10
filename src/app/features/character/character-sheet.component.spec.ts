import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import type { Character } from '../../core/models';

import { CharacterSheetComponent } from './character-sheet.component';

const character: Character = {
  id: 'char-1',
  party_id: 'party-1',
  owner_id: 'user-1',
  name: 'Aria',
  class: 'Kriegerin',
  level: 3,
  max_hp: 20,
  current_hp: 10,
  temp_hp: 2,
  armor_class: 15,
  portrait_url: null,
  notes: null,
  updated_at: '',
  created_at: '',
};

describe('CharacterSheetComponent', () => {
  let component: CharacterSheetComponent;
  let fixture: ComponentFixture<CharacterSheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CharacterSheetComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CharacterSheetComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('character', character);
    fixture.componentRef.setInput('isSelf', true);
    fixture.componentRef.setInput('canDelete', true);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate the HP percentage', () => {
    expect(component.hpPercent()).toBe(50);
  });

  it('should emit a delete event from the actions', () => {
    let removed = false;
    component.remove.subscribe(() => {
      removed = true;
    });

    const deleteLabel = component.i18n.t('character.delete');
    const button = fixture.debugElement
      .queryAll(By.css('.sheet__actions ion-button'))
      .find((element) => element.nativeElement.textContent.includes(deleteLabel));

    button?.triggerEventHandler('click', null);
    expect(removed).toBe(true);
  });
});
