import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DocumentData } from '@angular/fire/firestore';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputSwitchModule } from 'primeng/inputswitch';
import { MultiSelectModule } from 'primeng/multiselect';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService } from 'primeng/api';
import { JoueursService } from '../../app/services/joueur.service';
import { HerosService } from '../../app/services/hero.service';
import { SidebarComponent } from '../common/sidebar/sidebar.component';
import { Toaster } from '../../utils/toaster';
import {
  EvolutionPossible,
  MetierEvolution,
} from '../../services/creation/metier-evolution';

/** Un joueur et ses héros, tels qu'affichés sur une carte */
interface CarteJoueur {
  code: string;
  enSession: DocumentData | undefined;
  autres: DocumentData[];
}

@Component({
  selector: 'app-ingame',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    DropdownModule,
    InputNumberModule,
    InputSwitchModule,
    MultiSelectModule,
    ConfirmDialogModule,
    ToastModule,
    SidebarComponent,
  ],
  providers: [ConfirmationService],
  templateUrl: './gestion.component.html',
  styleUrls: [
    '../../assets/css/sidebar-stats.css',
    '../../assets/css/badge.css',
    './gestion.component.css',
  ],
})
export class GestionComponent {
  joueurs: DocumentData[] = [];
  heros: DocumentData[] = [];
  origines: DocumentData[] = [];
  metiers: DocumentData[] = [];
  cartes: CarteJoueur[] = [];
  herosEnSession: DocumentData[] = [];

  // Création d'un héros
  sidebarVisible = false;
  addJoueur = '';
  addNom = '';
  addOrigine = '';
  addMetier = '';
  addNiveau = 1;
  addOr = 0;
  addDestin = 0;
  addEnSession = true;

  // Statistiques de groupe (km / or)
  sidebarStatsVisible = false;
  addStatsHero: DocumentData[] = [];
  addKmParcourus = 0;
  addOrs = 0;

  // Évolution de métier
  evolutionHero: DocumentData | undefined;
  evolutions: EvolutionPossible[] = [];
  evolutionVisible = false;

  constructor(
    joueursService: JoueursService,
    private herosService: HerosService,
    private confirmationService: ConfirmationService,
    private toaster: Toaster,
    private router: Router,
  ) {
    joueursService.getAll().then((joueurs) => {
      this.joueurs = joueurs;
      this.construireCartes();
    });
    this.charger();
  }

  //#region Données

  private async charger() {
    const [heros, origines, metiers] = await Promise.all([
      this.herosService.getAll(),
      this.herosService.getAllOrigine(),
      this.herosService.getAllMetier(),
    ]);
    this.heros = heros;
    this.origines = [...origines].sort((a, b) =>
      String(a['libelle']).localeCompare(String(b['libelle'])),
    );
    this.metiers = [...metiers].sort((a, b) =>
      String(a['libelle']).localeCompare(String(b['libelle'])),
    );
    this.construireCartes();
  }

  private async rafraichir() {
    this.heros = await this.herosService.getAll();
    this.construireCartes();
  }

  private construireCartes() {
    this.herosEnSession = this.heros.filter((h) => h['actif']);
    // Les joueurs qui ont un héros en session passent en premier
    this.cartes = this.joueurs.map((joueur) => {
      const heros = this.heros
        .filter((h) => h['code_joueur'] === joueur['code'])
        .sort((a, b) => Number(!!b['vivant']) - Number(!!a['vivant']));
      const enSession = heros.find((h) => h['actif']);
      return {
        code: joueur['code'],
        enSession,
        autres: heros.filter((h) => h !== enSession),
      };
    });
    this.cartes.sort((a, b) => Number(!!b.enSession) - Number(!!a.enSession));
  }

  libelleOrigine(code: string): string {
    return this.origines.find((o) => o['code'] === code)?.['libelle'] ?? code;
  }

  libelleMetier(code: string): string {
    return (
      this.metiers.find((m) => m['code'] === code)?.['libelle'] ??
      MetierEvolution.getNom(code)
    );
  }

  /** Parcours affiché : Guerrier → Berzerk */
  parcours(hero: DocumentData): string {
    const etapes: string[] = hero['parcours'] ?? [hero['metier']];
    return etapes.map((m) => this.libelleMetier(m)).join(' → ');
  }

  //#endregion

  //#region Session

  async mettreEnSession(hero: DocumentData) {
    await this.herosService.mettreEnSession(hero['nom']);
    await this.rafraichir();
    this.toaster.info(`${hero['nom']} rejoint la session`, 'users');
  }

  async retirerDeSession(hero: DocumentData) {
    await this.herosService.updateSession(hero['nom'], false);
    await this.rafraichir();
  }

  //#endregion

  //#region Évolution de métier

  ouvrirEvolution(hero: DocumentData, event?: Event) {
    // Sinon le clic remonte au document et referme aussitôt le panneau
    event?.stopPropagation();
    this.evolutionHero = hero;
    this.evolutions = MetierEvolution.getEvolutions(
      hero['metier'],
      hero['origine'],
    );
    this.evolutionVisible = true;
  }

  async evoluer(evolution: EvolutionPossible) {
    if (!this.evolutionHero || evolution.interdit) return;
    const nom = this.evolutionHero['nom'];
    this.evolutionVisible = false;

    const trophes = await this.herosService.evoluer(nom, evolution.slug);
    this.handleTrophes(trophes);
    await this.rafraichir();
    this.toaster.success(`${nom} devient ${evolution.nom}`, 'star');
  }

  //#endregion

  //#region Statistiques du héros

  async levelUp(nom: string) {
    this.handleTrophes(await this.herosService.addNiveau(nom));
    await this.rafraichir();
  }

  async removeDestin(nom: string) {
    this.handleTrophes(await this.herosService.removeDestin(nom));
    await this.rafraichir();
  }

  async addBonPoint(nom: string) {
    this.handleTrophes(await this.herosService.addBonPoint(nom));
    await this.rafraichir();
  }

  async addMauvaisPoint(nom: string) {
    this.handleTrophes(await this.herosService.addMauvaisPoint(nom));
    await this.rafraichir();
  }

  async addMort(nom: string) {
    await this.herosService.addMort(nom);
    await this.rafraichir();
  }

  //#endregion

  //#region Création d'un héros

  ouvrirCreation(joueur?: string, event?: Event) {
    event?.stopPropagation();
    if (joueur) this.addJoueur = joueur;
    this.addEnSession = true;
    this.sidebarVisible = true;
  }

  peutValiderHero(): boolean {
    return (
      !!this.addJoueur &&
      this.addNom.trim().length > 0 &&
      !!this.addOrigine &&
      !!this.addMetier
    );
  }

  async valider() {
    if (!this.peutValiderHero()) {
      this.toaster.warning('Joueur, nom, origine et métier sont obligatoires');
      return;
    }
    this.sidebarVisible = false;
    const trophes = await this.herosService.add(
      this.addJoueur,
      this.addNom.trim(),
      this.addOrigine,
      this.addMetier,
      this.addOr,
      this.addDestin,
      this.addNiveau,
      this.addEnSession,
    );
    this.handleTrophes(trophes);
    this.addNom = '';
    await this.rafraichir();
  }

  //#endregion

  //#region Statistiques de groupe

  ouvrirStats(event?: Event) {
    event?.stopPropagation();
    this.sidebarStatsVisible = true;
  }

  async validerStats() {
    this.sidebarStatsVisible = false;
    const km = this.addKmParcourus;
    const ors = this.addOrs;
    const heros = this.addStatsHero;

    this.addStatsHero = [];
    this.addKmParcourus = 0;
    this.addOrs = 0;

    const resultats = await Promise.all(
      heros.map((h) => this.herosService.updateStats(h['nom'], km, ors)),
    );
    resultats.forEach((trophes) => this.handleTrophes(trophes));
    await this.rafraichir();
  }

  //#endregion

  recalculEnCours = false;

  recalculerTrophes() {
    this.confirmationService.confirm({
      header: 'Recalculer les trophées ?',
      message:
        'Recompte tous les jets enregistrés, puis attribue les trophées qui auraient dû tomber. Les trophées déjà obtenus ne changent pas.',
      icon: 'pi pi-crown',
      acceptLabel: 'Recalculer',
      rejectLabel: 'Annuler',
      accept: async () => {
        this.recalculEnCours = true;
        this.toaster.info('Recalcul des trophées en cours…', 'crown');
        try {
          const resultat = await this.herosService.recalculerTrophes();
          const joueurs = Object.keys(resultat);
          if (!joueurs.length) {
            this.toaster.info('Aucun trophée manquant', 'crown');
          }
          for (const joueur of joueurs) {
            this.toaster.success(
              `${joueur} : ${resultat[joueur].join(', ')}`,
              'crown',
            );
          }
        } catch (error) {
          console.error(error);
          this.toaster.danger('Le recalcul des trophées a échoué');
        } finally {
          this.recalculEnCours = false;
        }
      },
    });
  }

  goToCombat() {
    this.router.navigate(['/gestion/combat']);
  }

  resetStorage() {
    this.confirmationService.confirm({
      header: 'Vider le cache ?',
      message:
        'Les données seront rechargées depuis la base. Utile si un autre appareil a modifié la session.',
      icon: 'pi pi-refresh',
      acceptLabel: 'Vider',
      rejectLabel: 'Annuler',
      accept: async () => {
        this.herosService.resetStorage();
        await this.charger();
        this.toaster.info('Cache vidé, données rechargées', 'refresh');
      },
    });
  }

  private handleTrophes(trophes: string[]) {
    for (const trophe of trophes.filter((x) => x !== '')) {
      this.toaster.success(trophe, 'crown');
    }
  }
}
