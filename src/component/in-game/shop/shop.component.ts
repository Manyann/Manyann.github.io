import { HerosService } from '../../../app/services/hero.service';
import { Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  Palier,
  ReputationService,
  heroReputation,
  palierDe,
} from '../../../app/services/reputation.service';
import { ActivatedRoute } from '@angular/router';
import { Component } from '@angular/core';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { Ville, VilleHelper } from '../../model/villes';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CodeLibelle } from '../../model/code-libelle';
import { ArmeComponent } from './arme/arme.component';
import { TabViewModule } from 'primeng/tabview';
import { ArmureComponent } from './armure/armure.component';
import { PotionComponent } from './potion/potion.component';
import { GemmeComponent } from './gemme/gemme.component';
import { InputSwitchModule } from 'primeng/inputswitch';
import { PanelModule } from 'primeng/panel';
import { AccessoireComponent } from './accessoire/accessoire.component';
import {
  Categorie,
  ItemHelper,
  SERVICE_CATEGORIES_COURTES,
} from '../../../services/items';
import { FlecheComponent } from './fleche/fleche.component';
import { ServiceComponent } from './service/service.component';

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    TabViewModule,
    ArmeComponent,
    ArmureComponent,
    PotionComponent,
    GemmeComponent,
    InputSwitchModule,
    PanelModule,
    AccessoireComponent,
    FlecheComponent,
    ServiceComponent,
  ],
  templateUrl: './shop.component.html',
  styleUrls: ['../../../assets/css/tabview.css', './shop.component.css'],
})
export class ShopComponent {
  title = 'shop';
  villes: Array<Ville>;
  zones: Array<CodeLibelle>;
  selectedVilleType: string;
  selectedZone: string;
  categories: Array<Categorie> = [];
  categorieSelectable: Array<Categorie> = [];
  categoriesArmures: Array<Categorie> = [];
  categoriesAccessoires: Array<Categorie> = [];
  categoriesPotions: Array<Categorie> = [];
  categoriesFleches: Array<Categorie> = [];
  activeCategorieCodes: Array<string> = [];
  categoryStates: Record<string, boolean> = {};
  activeIndex: number = 0;

  /** Réputation du groupe dans la région choisie (affichage seulement) */
  reputationRegion:
    | { valeur: number; palier: Palier; pires: string[]; meilleurs: string[] }
    | undefined;

  constructor(
    route: ActivatedRoute,
    private reputationService: ReputationService,
    private herosService: HerosService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {
    this.villes = VilleHelper.getAll().sort((x) => x.handicap);
    this.zones = VilleHelper.getAllZones();
    // Ouverte depuis la carte : taille de ville et région déjà choisies
    const params = route.snapshot.queryParamMap;
    const ville = params.get('ville') ?? '';
    const region = params.get('region') ?? '';
    this.selectedVilleType = this.villes.some((v) => v.type === ville)
      ? ville
      : '';
    this.selectedZone = this.zones.some((z) => z.code === region) ? region : '';
    this.chargerReputation();
    this.categories = ItemHelper.getAllCategories();
    this.categoriesArmures = ItemHelper.getAllCategoriesArmure();
    this.categoriesPotions = ItemHelper.getAllCategoriesPotion();
    this.categoriesAccessoires = ItemHelper.getAllCategoriesAccessoire();
    this.categoriesFleches = ItemHelper.getAllCategoriesFleche();
    this.buildCategories(this.categories);
  }

  private buildCategories(categories: Categorie[]): void {
    const nextStates: Record<string, boolean> = {};

    for (const category of categories) {
      nextStates[category.code] = this.categoryStates[category.code] ?? false;
    }

    this.categoryStates = nextStates;
    this.categorieSelectable = categories;
  }

  onCategoryToggle() {
    this.activeCategorieCodes = Object.keys(this.categoryStates).filter(
      (code) => this.categoryStates[code],
    );
  }

  onChangedVille(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value;
    this.selectedVilleType = value;
  }

  onChangedRegion(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value;
    this.selectedZone = value;
    this.chargerReputation();
  }

  private async chargerReputation(): Promise<void> {
    this.reputationRegion = undefined;
    if (!this.selectedZone || !isPlatformBrowser(this.platformId)) return;
    try {
      const session = (await this.herosService.getAllFromSession()).map((h) =>
        heroReputation(h),
      );
      if (!session.length) return;
      const equipe = await this.reputationService.getEquipe(
        `region:${this.selectedZone}`,
        session,
        this.selectedZone,
      );
      this.reputationRegion = {
        valeur: equipe.moyenne,
        palier: palierDe(equipe.moyenne),
        pires: equipe.pires,
        meilleurs: equipe.meilleurs,
      };
    } catch {
      // Sans réputation, la boutique fonctionne comme avant
    }
  }

  /** Variation du prix d'achat selon la réputation de l'équipe, en % */
  get reputationAchat(): number {
    return this.reputationRegion?.palier.achat ?? 0;
  }

  get libelleRegion(): string {
    return this.zones.find((z) => z.code === this.selectedZone)?.libelle ?? '';
  }

  onTabChange(event: any) {
    this.activeIndex = event.index;
    if (event.index === 0) {
      this.buildCategories(this.categories);
    } else if (event.index === 1) {
      this.buildCategories(this.categoriesArmures);
    } else if (event.index === 2) {
      this.buildCategories(this.categoriesAccessoires);
    } else if (event.index === 3) {
      this.buildCategories(this.categoriesPotions);
    } else if (event.index === 4) {
      this.buildCategories(this.categoriesFleches);
    } else if (event.index === 6) {
      this.buildCategories(SERVICE_CATEGORIES_COURTES);
    } else {
      this.buildCategories([]);
    }
  }
}
