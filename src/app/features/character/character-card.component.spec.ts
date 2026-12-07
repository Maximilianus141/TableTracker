import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import type { Character } from '../../core/models';

import { CharacterCardComponent } from './character-card.component';

const character: Character = {
  id: 'char-1',
  party_id: 'party-1',
  owner_id: 'user-1',
  name: 'Aria',
  class: 'Kriegerin',
  level: 3,
  max_hp: 20,
  current_hp: 10,
  temp_hp: 0,
  armor_class: 15,
  portrait_url: null,
  notes: null,
  updated_at: '',
  created_at: '',
};

describe('CharacterCardComponent', () => {
  let component: CharacterCardComponent;
  let fixture: ComponentFixture<CharacterCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CharacterCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CharacterCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('character', character);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate the HP percentage', () => {
    expect(component.hpPercent()).toBe(50);
  });
});
