import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { TableModule } from 'primeng/table';
import { ServiceBoutique, getServicesData } from '../../../../services/items';

/** Rang de chaque taille de ville, comparé au minVille des services. */
const RANG_VILLE: Record<string, number> = {
  bourgade: 0,
  campement: 1,
  'ville-petite': 1,
  'ville-moyenne': 2,
  'ville-grande': 3,
  capitale: 4,
};

const LIBELLE_RANG = [
  'Partout',
  'Petite ville',
  'Moyenne ville',
  'Grande ville',
  'Capitale',
];

type ServiceVente = ServiceBoutique & { groupe: string; disponibilite: string };

@Component({
  selector: 'app-shop-service',
  standalone: true,
  imports: [CommonModule, TableModule],
  templateUrl: './service.component.html',
  styleUrls: [
    '../../../../assets/css/badge.css',
    '../../../../assets/css/card.css',
    './service.component.css',
  ],
})
export class ServiceComponent implements OnChanges {
  @Input() selectedVilleType: string = '';
  @Input() selectedRegion: string = '';
  @Input() activeCategorieCodes: Array<string> = [];

  private readonly tous: ServiceVente[];
  items: ServiceVente[] = [];

  constructor() {
    const services = getServicesData();
    const ordre = [...new Set(services.map((s) => s.categorie.code))];
    this.tous = services.map((s) => ({
      ...s,
      groupe: `${ordre.indexOf(s.categorie.code)}-${s.categorie.code}`,
      disponibilite: LIBELLE_RANG[s.minVille] ?? '',
    }));
    this.items = this.tous;
  }

  ngOnChanges(): void {
    const rang = RANG_VILLE[this.selectedVilleType];
    this.items = this.tous.filter(
      (s) =>
        (rang === undefined || s.minVille <= rang) &&
        (!this.selectedRegion ||
          !s.regions?.length ||
          s.regions.includes(this.selectedRegion)) &&
        (!this.activeCategorieCodes.length ||
          this.activeCategorieCodes.includes(s.categorie.code)),
    );
  }
}
