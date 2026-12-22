import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { TabViewModule } from 'primeng/tabview';
import {
  Ingredient,
  ItemHelper,
  RecetteAtelier,
  RecettePossible,
  construireRecettes,
  evaluerRecettes,
  indexerResultats,
  getRecettesArtificierData,
} from '../../../../services/items';

/** Clé du localStorage : ingrédients cochés dans l'atelier */
const CLE_ATELIER = 'atelier_ingredients';

/** Recette de l'Artificier telle qu'affichée dans l'onglet Recettes */
export interface RecetteDispositif {
  id: string;
  nom: string;
  niveau: number;
  materiaux: string[];
  /** Coût des matériaux, d'après leurs prix en boutique */
  cout: number;
  /** Recette de balles (lot de 5) plutôt que de dispositif */
  balle: boolean;
}

export interface Recette {
  nom: string;
  id: string;
  ingredients: Array<string>;
}

@Component({
  selector: 'app-equipement-ingredient',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, TabViewModule],
  templateUrl: './ingredient.component.html',
  styleUrls: [
    './ingredient.component.css',
    '../../../../assets/css/tabview.css',
  ],
})
export class IngredientComponent {
  ingredients: Array<Ingredient>;
  recettes: Array<Recette>;
  recettesDispositifs: Array<RecetteDispositif>;
  recettesBalles: Array<RecetteDispositif>;
  /** Famille de recettes affichée dans l'onglet Recettes */
  recetteSection: 'alchimie' | 'dispositifs' | 'balles' = 'alchimie';
  recetteRecherche = '';
  activeIndex = 0;

  // --- Atelier d'alchimie ---
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly recettesAtelier: RecetteAtelier[];
  readonly zones: string[];
  possedes = new Set<string>();
  recherche = '';
  zoneFiltre = '';
  realisables: RecettePossible[] = [];
  presque: RecettePossible[] = [];

  constructor() {
    this.ingredients = ItemHelper.getAllIngredients().sort((a, b) =>
      a.libelle.localeCompare(b.libelle),
    );
    this.recettes = this.buildRecettes(this.ingredients);
    const recettesArtificier = this.buildRecettesDispositifs();
    this.recettesDispositifs = recettesArtificier.filter((r) => !r.balle);
    this.recettesBalles = recettesArtificier.filter((r) => r.balle);

    this.recettesAtelier = construireRecettes(
      this.ingredients,
      indexerResultats(
        ItemHelper.getAllPotion(),
        ItemHelper.getAllAccesoire(),
        ItemHelper.getAllFleches(),
      ),
    );
    this.zones = [...new Set(this.ingredients.map((i) => i.zone))].sort();
    this.chargerAtelier();
  }

  get ingredientsFiltres(): Ingredient[] {
    const terme = this.normaliser(this.recherche);
    return this.ingredients.filter(
      (i) =>
        (!this.zoneFiltre || i.zone === this.zoneFiltre) &&
        (!terme || this.normaliser(i.libelle).includes(terme)),
    );
  }

  basculerIngredient(libelle: string): void {
    if (this.possedes.has(libelle)) {
      this.possedes.delete(libelle);
    } else {
      this.possedes.add(libelle);
    }
    this.recalculer();
  }

  viderAtelier(): void {
    this.possedes.clear();
    this.recalculer();
  }

  /** Coût d'achat des ingrédients qui manquent */
  coutManquants(possible: RecettePossible): number {
    return possible.manquants.reduce((total, i) => total + i.prix, 0);
  }

  trackRecette(_: number, possible: RecettePossible): string {
    return possible.recette.nom;
  }

  private recalculer(): void {
    const evaluees = evaluerRecettes(this.recettesAtelier, this.possedes);
    this.realisables = evaluees.filter((r) => r.manquants.length === 0);
    // « Presque » : il ne manque qu'un seul ingrédient
    this.presque = evaluees.filter((r) => r.manquants.length === 1);
    this.sauverAtelier();
  }

  private chargerAtelier(): void {
    if (this.isBrowser) {
      try {
        const brut = localStorage.getItem(CLE_ATELIER);
        const noms: unknown = brut ? JSON.parse(brut) : [];
        const connus = new Set(this.ingredients.map((i) => i.libelle));
        if (Array.isArray(noms)) {
          // on ignore les ingrédients supprimés ou renommés depuis
          noms
            .filter((n): n is string => typeof n === 'string' && connus.has(n))
            .forEach((n) => this.possedes.add(n));
        }
      } catch {
        // stockage indisponible ou corrompu : on repart d'un atelier vide
      }
    }
    this.recalculer();
  }

  private sauverAtelier(): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(CLE_ATELIER, JSON.stringify([...this.possedes]));
    } catch {
      // navigation privée / quota : la sélection ne sera pas retenue
    }
  }

  private normaliser(valeur: string): string {
    return valeur.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  }

  private correspond(nom: string): boolean {
    const recherche = this.normaliser(this.recetteRecherche);
    return !recherche || this.normaliser(nom).includes(recherche);
  }

  get recettesAlchimieFiltrees(): Array<Recette> {
    return this.recettes.filter(
      (r) =>
        this.correspond(r.nom) || r.ingredients.some((i) => this.correspond(i)),
    );
  }

  get recettesDispositifsFiltrees(): Array<RecetteDispositif> {
    return this.recettesDispositifs.filter(
      (r) =>
        this.correspond(r.nom) || r.materiaux.some((m) => this.correspond(m)),
    );
  }

  get recettesBallesFiltrees(): Array<RecetteDispositif> {
    return this.recettesBalles.filter(
      (r) =>
        this.correspond(r.nom) || r.materiaux.some((m) => this.correspond(m)),
    );
  }

  public goToRecette(nom: string): void {
    this.activeIndex = 1;
    this.recetteSection = 'alchimie';
    this.recetteRecherche = '';

    const id = this.slugify(nom);
    setTimeout(() => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  public slugify(value: string): string {
    return (
      'recette-' +
      value
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-+)|(-+$)/g, '')
    );
  }

  private buildRecettesDispositifs(): Array<RecetteDispositif> {
    const prix = new Map<string, number>([
      ...ItemHelper.getAllIngredients().map(
        (i) => [i.libelle, Number(i.prix)] as [string, number],
      ),
      ...ItemHelper.getAllGemmes().map(
        (g) => [g.libelle, Number(g.prix)] as [string, number],
      ),
    ]);
    const quantite = (q: number) => (q === 0.5 ? '½' : `${q}`);
    return getRecettesArtificierData().map((r) => ({
      balle: r.type === 'balle',
      id: 'dispositif-' + this.normaliser(r.nom).replace(/[^a-z0-9]+/g, '-'),
      nom: r.nom,
      niveau: r.niveau,
      materiaux: r.materiaux.map(
        (m) => `${quantite(m.quantite)} × ${m.libelle}`,
      ),
      cout: r.materiaux.reduce(
        (total, m) => total + (prix.get(m.libelle) ?? 0) * m.quantite,
        0,
      ),
    }));
  }

  private buildRecettes(ingredients: Array<Ingredient>): Array<Recette> {
    const map = new Map<string, Set<string>>();

    for (const ingredient of ingredients) {
      for (const usage of ingredient.utilite) {
        if (!map.has(usage)) {
          map.set(usage, new Set<string>());
        }
        map.get(usage)!.add(ingredient.libelle);
      }
    }

    return Array.from(map.entries())
      .map(([nom, ingredientNames]) => ({
        nom,
        id: this.slugify(nom),
        ingredients: Array.from(ingredientNames).sort((a, b) =>
          a.localeCompare(b),
        ),
      }))
      .sort((a, b) => a.nom.localeCompare(b.nom));
  }
}
