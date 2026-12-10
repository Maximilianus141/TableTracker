import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { IonButton, IonContent, IonIcon, IonInput, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { refreshOutline } from 'ionicons/icons';

import { I18nService } from '../../core/i18n/i18n.service';
import type { DiceRoll } from '../../core/models';
import { ToastService } from '../../core/ui/toast.service';
import { AppHeaderComponent } from '../../shared/ui/app-header/app-header.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { PartySetupService } from '../party/party-setup.service';
import { PartyService } from '../party/party.service';

import { parseDiceExpression, rollAdvantage, rollDice, type DiceRollResult } from './dice.engine';
import { DiceService } from './dice.service';

interface LastRoll extends DiceRollResult {
  expression: string;
}

@Component({
  selector: 'app-dice-page',
  templateUrl: './dice.page.html',
  styleUrls: ['./dice.page.scss'],
  imports: [IonContent, IonButton, IonIcon, IonInput, IonSpinner, AppHeaderComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DicePage {
  readonly party = inject(PartyService);
  readonly dice = inject(DiceService);
  readonly setup = inject(PartySetupService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  readonly quickDice = [4, 6, 8, 10, 12, 20, 100] as const;
  readonly expression = signal('1d20');
  readonly lastRoll = signal<LastRoll | null>(null);
  readonly error = signal<string | null>(null);

  constructor() {
    addIcons({ refreshOutline });

    effect(() => {
      const party = this.party.party();
      if (party) {
        void this.dice.load(party.id);
      } else {
        this.dice.clear();
      }

      this.lastRoll.set(null);
      this.error.set(null);
    });
  }

  rollQuick(sides: number): void {
    this.rollExpression(`1d${sides}`);
  }

  rollCustom(): void {
    this.rollExpression(this.expression());
  }

  rollAdvantage(): void {
    this.showRoll('2d20kh1', rollAdvantage());
  }

  refreshHistory(): void {
    const party = this.party.party();
    if (party) {
      void this.dice.load(party.id, true);
    }
  }

  expressionLabel(expression: string): string {
    const compact = expression.replace(/\s+/g, '').toLowerCase();
    if (compact === '2d20kh1' || compact === '1d20adv' || compact === '1d20advantage') {
      return this.i18n.t('dice.advantageExpression');
    }
    if (compact === '2d20kl1' || compact === '1d20dis' || compact === '1d20disadvantage') {
      return this.i18n.t('dice.disadvantageExpression');
    }
    return expression;
  }

  formatTime(createdAt: string): string {
    return new Date(createdAt).toLocaleString(this.i18n.language(), {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  characterName(roll: DiceRoll): string {
    if (!roll.character_id) {
      return this.i18n.t('dice.partyRoll');
    }

    return (
      this.party.characters().find((character) => character.id === roll.character_id)?.name ??
      this.i18n.t('dice.partyRoll')
    );
  }

  openCreateParty(): void {
    this.setup.openCreate();
  }

  openJoinParty(): void {
    this.setup.openJoin();
  }

  private rollExpression(expression: string): void {
    const parsed = parseDiceExpression(expression);
    if (!parsed) {
      this.error.set(this.i18n.t('dice.error.invalid'));
      return;
    }

    this.showRoll(parsed.expression, rollDice(parsed));
  }

  private showRoll(expression: string, result: DiceRollResult): void {
    this.error.set(null);
    this.lastRoll.set({ expression, ...result });
    void this.saveRoll(expression, result.total);
  }

  private async saveRoll(expression: string, total: number): Promise<void> {
    try {
      await this.dice.save(expression, total, this.party.myCharacter()?.id ?? null);
    } catch {
      await this.toast.show(this.i18n.t('dice.error.save'), 'danger');
    }
  }
}
