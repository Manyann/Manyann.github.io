import {
  Accessoire,
  Arme,
  Armure,
  Categorie,
  Fleche,
  Gemme,
  Ingredient,
  ItemRarity,
  LootItem,
  Potion,
} from './models/item.model';
import { getAccessoiresData } from './data/accessoires.data';
import { getArmesData } from './data/armes.data';
import { getArmuresData } from './data/armures.data';
import { getGemmesData } from './data/gemmes.data';
import { getIngredientsData } from './data/ingredients.data';
import { getPotionsData } from './data/potions.data';
import {
  ACCESSOIRE_CATEGORIES,
  ARME_CATEGORIES,
  ARMURE_CATEGORIES,
  POTION_CATEGORIES,
  FLECHE_CATEGORIES,
} from './constants/item-categories.constants';
import {
  DEFAULT_ACCESSOIRE,
  DEFAULT_ARME,
  DEFAULT_ARMURE,
  DEFAULT_FLECHE,
  DEFAULT_GEMME,
  DEFAULT_POTION,
} from './constants/item-defaults.constants';
import { ITEM_ORIGINES } from './constants/item-origines.constants';
import {
  getQualiteFromBaseChance,
  groupItemsForLoot,
} from './utils/item-loot.util';
import { getFlechesData } from './data/fleches.data';

const LOOT_ORIGINE_PROBA = 5;

export class ItemHelper {
  private static getOrigine(zone: string, armeType: string): string {
    const dico = ITEM_ORIGINES[armeType];
    if (!dico) return 'commun';

    const origineList = Object.values(dico);
    const zoneProba = 10;
    const autreProba = 1.5;

    let totalPourOrigines = 0;
    const probaExacte: { [origine: string]: number } = {};

    for (const origine of origineList) {
      probaExacte[origine] = origine === zone ? zoneProba : autreProba;
      totalPourOrigines += probaExacte[origine];
    }

    probaExacte['commun'] = Math.max(0, 100 - totalPourOrigines);

    const tirage = Math.random() * 100;
    let cumulative = 0;

    for (const [origine, prob] of Object.entries(probaExacte)) {
      cumulative += prob;
      if (tirage <= cumulative) return origine;
    }

    return 'commun';
  }

  // Tirage d'origine pour le butin : probabilité fixe, indépendante de la zone.
  private static getOrigineForLoot(_zone: string, armeType: string): string {
    const dico = ITEM_ORIGINES[armeType];
    if (!dico || Math.random() * 100 >= LOOT_ORIGINE_PROBA) return 'commun';

    const origineList = Object.values(dico);
    return origineList[Math.floor(Math.random() * origineList.length)];
  }

  static getAllCategories(): Categorie[] {
    return ARME_CATEGORIES;
  }

  static getAllCategoriesArmure(): Categorie[] {
    return ARMURE_CATEGORIES;
  }

  static getAllCategoriesAccessoire(): Categorie[] {
    return ACCESSOIRE_CATEGORIES;
  }

  static getAllCategoriesPotion(): Categorie[] {
    return POTION_CATEGORIES;
  }

  static getAllCategoriesFleche(): Categorie[] {
    return FLECHE_CATEGORIES;
  }

  static getDefaultArme(): Arme {
    return { ...DEFAULT_ARME };
  }

  static getDefaultArmure(): Armure {
    return { ...DEFAULT_ARMURE };
  }

  static getDefaultPotion(): Potion {
    return { ...DEFAULT_POTION };
  }

  static getDefaultGemme(): Gemme {
    return { ...DEFAULT_GEMME };
  }

  static getDefaultAccessoire(): Accessoire {
    return { ...DEFAULT_ACCESSOIRE };
  }

  static getDefaultFleche(): Gemme {
    return { ...DEFAULT_FLECHE };
  }

  static getAll(zone: string = 'commun'): Arme[] {
    return getArmesData(this.getOrigine.bind(this), zone);
  }

  static getAllForLoot(
    withOrigines: boolean = false,
  ): Record<ItemRarity, LootItem[]> {
    return groupItemsForLoot(
      getArmesData(this.getOrigineForLoot.bind(this), 'commun'),
      withOrigines,
    );
  }

  static getQualiteFromBaseChance(chance: number): ItemRarity {
    return getQualiteFromBaseChance(chance);
  }

  static getAllArmure(zone: string = 'commun'): Armure[] {
    return getArmuresData(this.getOrigine.bind(this), zone);
  }

  static getAllArmureForLoot(
    withOrigines: boolean = false,
  ): Record<ItemRarity, LootItem[]> {
    // Les ensembles ne sont pas des objets : on ne les trouve pas en butin
    return groupItemsForLoot(
      getArmuresData(this.getOrigineForLoot.bind(this), 'commun').filter(
        (armure) => !armure.libelle.startsWith('Ensemble'),
      ),
      withOrigines,
    );
  }

  static getAllPotion(): Potion[] {
    return getPotionsData();
  }

  static getAllPotionForLoot(): Record<ItemRarity, LootItem[]> {
    return groupItemsForLoot(this.getAllPotion());
  }

  static getAllGemmes(): Gemme[] {
    return getGemmesData();
  }

  static getAllFleches(): Fleche[] {
    return getFlechesData();
  }

  static getAllIngredients(): Ingredient[] {
    return getIngredientsData();
  }

  static getAllAccessoireForLoot(): Record<ItemRarity, LootItem[]> {
    return groupItemsForLoot(getAccessoiresData());
  }

  static getAllGemmeForLoot(): Record<ItemRarity, LootItem[]> {
    return groupItemsForLoot(this.getAllGemmes());
  }

  // Nom conservé pour compatibilité avec l'existant.
  static getAllAccesoire(): Accessoire[] {
    return getAccessoiresData();
  }
}
