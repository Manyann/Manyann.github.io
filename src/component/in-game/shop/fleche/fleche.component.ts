import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Ville, VilleHelper } from '../../../model/villes';
import { Fleche, ItemHelper } from '../../../../services/items';

/** Munition affichée, avec la clé qui ordonne les séparateurs de catégorie */
type MunitionVente = Fleche & { groupe: string };

@Component({
  selector: 'app-shop-fleche',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule],
  templateUrl: './fleche.component.html',
  styleUrls: [
    '../../../../assets/css/badge.css',
    '../../../../assets/css/card.css',
    './fleche.component.css',
  ],
})
export class FlecheComponent implements OnChanges {
  @Input() selectedVilleType: string = 'capitale';
  /** Catégories cochées (Flèche, Carreau, Dispositif). Vide = tout afficher */
  @Input() activeCategorieCodes: Array<string> = [];

  villes: Array<Ville>;
  allItems: Array<MunitionVente>;
  items: Array<MunitionVente>;

  constructor() {
    this.villes = VilleHelper.getAll().sort((a, b) =>
      a.libelle.localeCompare(b.libelle),
    );
    // Le tableau trie les groupes par leur clé : on préfixe chaque catégorie
    // par son rang pour garder l'ordre Flèche, Carreau, Balle, Dispositif.
    const ordre = ItemHelper.getAllCategoriesFleche().map((c) => c.code);
    this.allItems = ItemHelper.getAllFleches().map((fleche) => ({
      ...fleche,
      groupe: `${ordre.indexOf(fleche.categorie.code)}-${fleche.categorie.code}`,
    }));
    this.items = this.allItems;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['activeCategorieCodes']) {
      this.items =
        this.activeCategorieCodes.length === 0
          ? this.allItems
          : this.allItems.filter((item) =>
              this.activeCategorieCodes.includes(item.categorie.code),
            );
    }
  }
}
