import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AtlasFact, AtlasPlace } from './atlas.models';
import { AtlasInteractifService } from '../../app/services/atlas-interactif.service';
export type CityInfo = Awaited<ReturnType<AtlasInteractifService['cityInfo']>>;
@Component({
  selector: 'app-atlas-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: ` <aside
    id="panel"
    aria-label="Fiche du lieu"
    [class.editor-panel]="mj"
  >
    <div class="panel-top">
      <span class="eyebrow"
        >{{ mj ? 'FICHE MJ · ' : '' }}{{ mapName | uppercase }}</span
      ><button
        class="plain"
        aria-label="Fermer la fiche"
        (click)="close.emit()"
      >
        ×
      </button>
    </div>
    <div id="detail">
      <h2>{{ p.name }}</h2>
      <div class="fact" *ngIf="distance">
        <span>Distance du groupe</span><strong>{{ distance }}</strong>
      </div>
      <ng-container *ngIf="!mj; else editor">
        <p class="sub" *ngIf="p.type">{{ p.type }}</p>
        <p class="description" *ngIf="p.description">{{ p.description }}</p>
        <div class="fact" *ngFor="let f of facts">
          <span>{{ f.label }}</span
          ><strong>{{ f.value }}</strong>
        </div>
      </ng-container>
      <img
        *ngIf="preview"
        class="preview"
        [src]="preview"
        [alt]="'Aperçu de ' + p.name"
      />
      <div class="detail-actions">
        <button *ngIf="child" (click)="open.emit(child)">
          {{
            child === 'octavalis'
              ? 'Ouvrir la carte de l’île'
              : child === 'temple'
                ? 'Explorer le temple'
                : child === 'city' ||
                    child.startsWith('city-') ||
                    child.startsWith('capital-')
                  ? 'Ouvrir la carte de la ville'
                  : 'Ouvrir la carte détaillée'
          }}</button
        ><button class="secondary" (click)="focus.emit()">
          Centrer sur le lieu
        </button>
      </div>
      <ng-template #editor>
        <button
          *ngIf="official"
          class="secondary"
          (click)="associateOfficial.emit()"
        >
          Associer le plan officiel
        </button>
        <label class="form-field"
          >Nom du lieu<input
            [(ngModel)]="p.name"
            (ngModelChange)="changed.emit()"
        /></label>
        <label class="form-field"
          >Type / sous-titre<input
            [(ngModel)]="p.type"
            (ngModelChange)="changed.emit()"
        /></label>
        <label class="editor-check"
          ><input
            type="checkbox"
            [(ngModel)]="p.hidden"
            (ngModelChange)="changed.emit()"
          />
          Masquer entièrement ce lieu aux joueurs</label
        >
        <label class="form-field"
          >Description visible par les joueurs<textarea
            [(ngModel)]="p.description"
            (ngModelChange)="changed.emit()"
          ></textarea>
        </label>
        <section class="editor-section">
          <h3>Informations de la fiche</h3>
          <div class="fact-edit" *ngFor="let f of p.facts; index as i">
            <input
              aria-label="Intitulé"
              placeholder="Intitulé"
              [(ngModel)]="f.label"
              (ngModelChange)="changed.emit()"
            /><input
              aria-label="Valeur"
              placeholder="Valeur"
              [(ngModel)]="f.value"
              (ngModelChange)="changed.emit()"
            />
            <label class="editor-check"
              ><input
                type="checkbox"
                [(ngModel)]="f.hidden"
                (ngModelChange)="changed.emit()"
              />
              Réservé au MJ</label
            ><button
              class="secondary"
              (click)="p.facts.splice(i, 1); changed.emit()"
            >
              Retirer
            </button>
          </div>
          <button
            class="secondary"
            (click)="
              p.facts.push({ label: '', value: '', hidden: false });
              changed.emit()
            "
          >
            ＋ Ajouter une information
          </button>
        </section>
        <label class="form-field"
          >Notes secrètes du MJ<textarea
            [(ngModel)]="p.secret"
            (ngModelChange)="changed.emit()"
          ></textarea>
        </label>
        <section class="editor-section">
          <h3>Carte associée</h3>
          <label class="form-field"
            >Carte détaillée<select
              [ngModel]="p.child"
              (ngModelChange)="p.child = $event; changed.emit()"
            >
              <option [ngValue]="null">Aucune carte</option>
              <option *ngFor="let m of links" [ngValue]="m.id">
                {{ m.name }}
              </option>
            </select></label
          >
          <label class="editor-check"
            ><input
              type="checkbox"
              [(ngModel)]="p.hideLink"
              (ngModelChange)="changed.emit()"
            />
            Masquer le lien aux joueurs</label
          >
          <button class="secondary" (click)="importMap.emit()">
            Importer et associer une image
          </button>
        </section>
        <section class="editor-section">
          <h3>Zone cliquable</h3>
          <label class="form-field"
            >Largeur · {{ p.w * 100 | number: '1.0-1' }} %<input
              type="range"
              min="1"
              max="35"
              step=".5"
              [ngModel]="p.w * 100"
              (ngModelChange)="p.w = $event / 100; changed.emit()"
          /></label>
          <label class="form-field"
            >Hauteur · {{ p.h * 100 | number: '1.0-1' }} %<input
              type="range"
              min="1"
              max="35"
              step=".5"
              [ngModel]="p.h * 100"
              (ngModelChange)="p.h = $event / 100; changed.emit()"
          /></label>
        </section>
        <button class="secondary" (click)="move.emit()">
          Déplacer le marqueur
        </button>
      </ng-template>
      <section class="editor-section city-integration" *ngIf="cityApplicable">
        <h3>Groupe et réputation</h3>
        <ng-container *ngIf="city as c; else waiting">
          <p class="note" *ngIf="c.cached">
            Données en cache ou en attente de synchronisation.
          </p>
          <div class="fact">
            <span>Héros en session</span
            ><strong>{{
              c.heroes.join(', ') ||
                (c.heroesAvailable ? 'Aucun' : 'Indisponible')
            }}</strong>
          </div>
          <ng-container *ngFor="let r of c.reps"
            ><div class="fact">
              <span>{{ r.label }}</span
              ><strong
                >{{ r.value > 0 ? '+' : '' }}{{ r.value }} ·
                {{ r.palier }}</strong
              >
            </div>
            <p class="note">{{ r.effect }}</p></ng-container
          >
          <ng-container *ngIf="mj"
            ><label class="form-field"
              >Type de boutique<select
                [ngModel]="c.type"
                (ngModelChange)="
                  p.shopType = $event;
                  p.siteLieuId = c.id;
                  changed.emit();
                  refresh.emit()
                "
              >
                <option *ngFor="let x of types" [value]="x[0]">
                  {{ x[1] }}
                </option>
              </select></label
            ><label class="form-field"
              >Région de boutique<select
                [ngModel]="c.region"
                (ngModelChange)="
                  p.shopRegion = $event;
                  p.siteLieuId = c.id;
                  changed.emit();
                  refresh.emit()
                "
              >
                <option *ngFor="let x of regions" [value]="x[0]">
                  {{ x[1] }}
                </option>
              </select></label
            ></ng-container
          >
          <button *ngIf="c.type" (click)="shop.emit(c)">
            Ouvrir la boutique</button
          ><button *ngIf="mj" class="secondary" (click)="heroes.emit()">
            Gestion des héros
          </button> </ng-container
        ><ng-template #waiting
          ><p class="note">
            {{ cityError ? 'Réputation indisponible.' : 'Chargement…' }}
          </p></ng-template
        >
      </section>
    </div>
  </aside>`,
})
export class AtlasDetailComponent {
  @Input({ required: true }) p!: AtlasPlace;
  @Input() mapName = '';
  @Input() mj = false;
  @Input() distance = '';
  @Input() child: string | null = null;
  @Input() preview = '';
  @Input() facts: AtlasFact[] = [];
  @Input() links: { id: string; name: string }[] = [];
  @Input() official = false;
  @Input() city: CityInfo | null = null;
  @Input() cityApplicable = false;
  @Input() cityError = false;
  @Output() close = new EventEmitter<void>();
  @Output() changed = new EventEmitter<void>();
  @Output() open = new EventEmitter<string>();
  @Output() focus = new EventEmitter<void>();
  @Output() move = new EventEmitter<void>();
  @Output() importMap = new EventEmitter<void>();
  @Output() associateOfficial = new EventEmitter<void>();
  @Output() refresh = new EventEmitter<void>();
  @Output() shop = new EventEmitter<CityInfo>();
  @Output() heroes = new EventEmitter<void>();
  types = [
    ['', 'Aucune'],
    ['capitale', 'Capitale'],
    ['ville-grande', 'Grande ville'],
    ['ville-moyenne', 'Ville moyenne'],
    ['ville-petite', 'Petite ville'],
    ['bourgade', 'Village / hameau'],
    ['campement', 'Campement / fort'],
  ];
  regions = [
    ['', 'Non renseignée'],
    ['commun', 'Royaume humain'],
    ['nain', 'Montagne naine'],
    ['elfe', 'Forêt elfique'],
    ['pirate', 'Îles pirates'],
    ['homme-sable', 'Désert'],
    ['samurai', 'Île samuraï'],
    ['orque', 'Plaines orques'],
    ['nord', 'Grand Nord'],
    ['volcan', 'Île volcanique'],
  ];
}
