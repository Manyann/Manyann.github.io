import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Trip } from './atlas.models';
import {
  formatDistance,
  positionAt,
  tripDone,
  tripRoute,
  routeEffort,
} from './atlas-terrain';
@Component({
  selector: 'app-atlas-travel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: ` <section id="tripPanel" aria-label="Déplacement du groupe">
    <div class="trip-heading">
      <div>
        <h2>Déplacement</h2>
        <p>
          Destination : {{ trip.name }}
          {{ trip.participants.length ? '· ' + participants : '' }}
        </p>
      </div>
      <button
        class="plain"
        aria-label="Masquer le suivi"
        (click)="close.emit()"
      >
        ×
      </button>
    </div>
    <div class="trip-distances">
      <div>
        <span>Points utilisés</span><strong>{{ done }} pts</strong>
      </div>
      <div>
        <span>Points restants</span
        ><strong>{{ trip.totalKm - done }} pts</strong>
      </div>
    </div>
    <progress id="tripProgress" [max]="trip.totalKm" [value]="done"></progress>
    <p class="trip-physical">{{ physical }}</p>
    <div class="trip-meta">
      <span>Coût : {{ trip.totalKm }} pts</span
      ><span>{{
        done === trip.totalKm ? 'Destination atteinte' : 'En cours'
      }}</span>
    </div>
    <form *ngIf="mj && done < trip.totalKm" (ngSubmit)="submit()">
      <label for="rollValue">Résultat du D20</label>
      <div class="roll-entry">
        <input
          id="rollValue"
          type="number"
          min="1"
          max="20"
          step="1"
          required
          name="roll"
          [(ngModel)]="roll"
        /><button type="submit" [disabled]="closing">Valider</button>
      </div>
    </form>
    <p *ngIf="feedback" role="status">{{ feedback }}</p>
    <div class="roll-history" *ngIf="trip.rolls.length">
      <h3>Derniers lancers</h3>
      <div class="roll-row" *ngFor="let n of history">
        <span>Lancer {{ n.i }}</span
        ><strong>D20 : {{ n.n }}</strong
        ><span>+{{ n.actual }} pts</span>
      </div>
    </div>
    <div class="trip-actions" *ngIf="mj">
      <button
        class="secondary"
        [disabled]="!trip.rolls.length || closing"
        (click)="undo.emit()"
      >
        Annuler le dernier lancer</button
      ><button class="secondary" [disabled]="closing" (click)="end.emit()">
        {{ done === trip.totalKm ? 'Terminer' : 'Clore' }} le déplacement
      </button>
    </div>
  </section>`,
})
export class AtlasTravelComponent {
  @Input({ required: true }) trip!: Trip;
  @Input() mj = false;
  @Input() feedback = '';
  @Input() closing = false;
  @Output() close = new EventEmitter<void>();
  @Output() addRoll = new EventEmitter<number>();
  @Output() undo = new EventEmitter<void>();
  @Output() end = new EventEmitter<void>();
  roll: number | null = null;
  get done() {
    return tripDone(this.trip);
  }
  get participants() {
    return this.trip.participants.map((p) => p.nom).join(', ');
  }
  get physical() {
    const r = tripRoute(this.trip);
    return (
      formatDistance(positionAt(r, routeEffort(this.trip)).km) +
      ' parcourus sur ' +
      formatDistance(r.at(-1)!.km) +
      ' réels'
    );
  }
  get history() {
    let total = 0;
    return this.trip.rolls
      .map((n, i) => {
        const actual = Math.min(n, Math.max(0, this.trip.totalKm - total));
        total += actual;
        return { n, i: i + 1, actual };
      })
      .slice(-5)
      .reverse();
  }
  submit() {
    if (
      this.roll !== null &&
      Number.isInteger(this.roll) &&
      this.roll >= 1 &&
      this.roll <= 20
    ) {
      this.addRoll.emit(this.roll);
      this.roll = null;
    }
  }
}
