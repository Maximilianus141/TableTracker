import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonContent } from '@ionic/angular';

import { AppHeaderComponent } from '../../shared/ui/app-header/app-header.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';

@Component({
  selector: 'app-character-page',
  templateUrl: './character.page.html',
  styleUrls: ['./character.page.scss'],
  imports: [IonContent, AppHeaderComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterPage {}
