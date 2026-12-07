import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { I18nService } from '../../core/i18n/i18n.service';
import { AppHeaderComponent } from '../../shared/ui/app-header/app-header.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';

@Component({
  selector: 'app-inventory-page',
  templateUrl: './inventory.page.html',
  styleUrls: ['./inventory.page.scss'],
  imports: [IonContent, AppHeaderComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryPage {
  readonly i18n = inject(I18nService);
}
