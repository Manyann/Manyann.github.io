import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { DocumentationComponent } from '../component/documentation/documentation.component';
import { BestiaireComponent } from '../component/documentation/bestiaire/bestiaire.component';
import { AutreComponent } from '../component/documentation/autre/autre.component';
import { HeroComponent } from '../component/documentation/hero/hero.component';
import { EquipementComponent } from '../component/documentation/equipement/equipement.component';
import { IngredientComponent } from '../component/documentation/equipement/ingredient/ingredient.component';
import { SortComponent } from '../component/documentation/hero/sort/sort.component';
import { InGameComponent } from '../component/in-game/in-game.component';
import { ShopComponent } from '../component/in-game/shop/shop.component';
import { CreationComponent } from '../component/in-game/creation/creation.component';
import { GestionComponent } from '../component/gestion/gestion.component';
import { CombatComponent } from '../component/gestion/combat/combat.component';
import { StatistiqueComponent } from '../component/statistique/statistique.component';
import { LootboxComponent } from '../component/in-game/lootbox/lootbox.component';
import { CompetencesComponent } from '../component/competence/competence.component';
import { CarteInteractiveComponent } from '../component/carte-interactive/carte-interactive.component';
import { CarteComponent } from '../component/carte/carte.component';
import { ReputationComponent } from '../component/reputation/reputation.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Accueil' },
  { path: 'carte', component: CarteComponent, title: 'Carte' },
  { path: 'carte-interactive', component: CarteInteractiveComponent, title: 'Carte interactive' },
  {
    path: 'reputation',
    component: ReputationComponent,
    title: 'Réputation',
  },
  {
    path: 'documentation',
    pathMatch: 'full',
    component: DocumentationComponent,
    title: 'Documentation',
  },
  { path: 'documentation/autres', component: AutreComponent, title: 'Autre' },
  {
    path: 'documentation/bestiaires',
    component: BestiaireComponent,
    title: 'Bestiaire',
  },
  {
    path: 'documentation/equipements',
    component: EquipementComponent,
    title: 'Équipement',
  },
  {
    path: 'documentation/equipements/ingredients',
    component: IngredientComponent,
    title: 'Ingrédient',
  },
  { path: 'documentation/heros', component: HeroComponent, title: 'Héros' },
  {
    path: 'documentation/heros/sorts',
    component: SortComponent,
    title: 'Sorts',
  },
  {
    path: 'in-game',
    pathMatch: 'full',
    component: InGameComponent,
    title: 'En jeu',
  },
  { path: 'in-game/shop', component: ShopComponent, title: 'Shop' },
  { path: 'in-game/creer', component: CreationComponent, title: 'Création' },
  {
    path: 'gestion',
    pathMatch: 'full',
    component: GestionComponent,
    title: 'Gestion MJ',
  },
  { path: 'gestion/combat', component: CombatComponent, title: 'Combat' },
  {
    path: 'statistique',
    pathMatch: 'full',
    component: StatistiqueComponent,
    title: 'Statistique',
  },
  { path: 'loot', component: LootboxComponent, title: 'Butin' },
  {
    path: 'competences',
    component: CompetencesComponent,
    title: 'Compétences',
  },
  // URL inconnue (lien cassé, ancienne adresse) : retour à l'accueil
  // au lieu d'une erreur « Cannot match any routes » et d'une page vide.
  { path: '**', redirectTo: '' },
];

