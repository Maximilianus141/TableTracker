import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { fastFoodOutline, flaskOutline, linkOutline, shieldOutline } from 'ionicons/icons';

import type { InventoryCategory } from '../../core/models';

import { findItemIcon } from './item-icons.generated';

interface IconSource {
  name?: string;
  src?: string;
}

@Component({
  selector: 'app-item-icon',
  templateUrl: './item-icon.component.html',
  styleUrls: ['./item-icon.component.scss'],
  imports: [IonIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemIconComponent {
  readonly category = input.required<InventoryCategory>();
  readonly icon = input<string | null>(null);

  readonly customIcon = computed(() => findItemIcon(this.icon()));

  readonly categoryIcon = computed<IconSource>(() => {
    switch (this.category()) {
      case 'Waffe':
        return { src: 'assets/icons/sword.svg' };
      case 'Rüstung':
        return { name: 'shield-outline' };
      case 'Trank':
        return { name: 'flask-outline' };
      case 'Ausrüstung':
        return { name: 'link-outline' };
      case 'Verbrauch':
        return { name: 'fast-food-outline' };
      default:
        return { src: 'assets/icons/backpack.svg' };
    }
  });

  constructor() {
    addIcons({ shieldOutline, flaskOutline, linkOutline, fastFoodOutline });
  }
}
