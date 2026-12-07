import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { AppHeaderComponent } from '../../shared/ui/app-header/app-header.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';

@Component({
  selector: 'app-dice-page',
  templateUrl: './dice.page.html',
  styleUrls: ['./dice.page.scss'],
  imports: [IonContent, AppHeaderComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DicePage {}
