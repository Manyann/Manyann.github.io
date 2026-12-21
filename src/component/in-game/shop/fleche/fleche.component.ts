import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Ville, VilleHelper } from '../../../model/villes';
import { Fleche, ItemHelper } from '../../../../services/items';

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
  allItems: Array<Fleche>;
  items: Array<Fleche>;

  constructor() {
    this.villes = VilleHelper.getAll().sort((a, b) =>
      a.libelle.localeCompare(b.libelle),
    );
    this.allItems = ItemHelper.getAllFleches();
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
