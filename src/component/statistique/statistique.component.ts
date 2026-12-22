import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DocumentData } from '@angular/fire/firestore';
import { TabViewModule } from 'primeng/tabview';
import { ChartModule } from 'primeng/chart';
import { PanelModule } from 'primeng/panel';

import { JoueursService } from '../../app/services/joueur.service';
import { HerosService } from '../../app/services/hero.service';
import {
  JoueurStatistique,
  StatistiquesService,
  Trophe,
} from '../../app/services/statistiques.service';
import { MetierEvolution } from '../../services/creation/metier-evolution';
import { CodeValeur } from '../model/code-libelle';
import { StatistiqueDashboardData } from './models/statistique-dashboard-data.model';
import { StatistiqueDashboard } from './models/statistique-dashboard.model';
import { StatistiqueChartDataService } from './services/statistique-chart-data.service';
import { COULEURS_JOUEURS, NEUTRE } from './constants/chart-colors.constant';
import {
  getChartOptions,
  getChartOptionsMiroir,
  getChartOptionsStackedVertical,
} from './utils/chart-options.util';
import {
  ProgressionRang,
  estSecretCache,
  progressionParRang,
  rangDe,
  trierTrophes,
} from './utils/trophe-rangs.util';

type CleGraphique = keyof StatistiqueDashboard;

interface Graphique {
  cle: CleGraphique;
  titre: string;
  type: 'bar';
  options: any;
}

interface Section {
  titre: string;
  icone: string;
  graphiques: Graphique[];
}

interface ChiffreCle {
  libelle: string;
  valeur: number;
  icone: string;
}

/** Résumé affiché en haut de l'onglet d'un joueur */
interface CarteJoueur {
  heroEnSession: DocumentData | undefined;
  parcours: string;
  nombreHeros: number;
  origineFavorite: string;
  metierFavori: string;
  classements: string[];
}

/** Nombre de barres par graphique dans la vue d'ensemble */
const BARRES_APERCU = 5;

/** Options sans titre : le titre est dans l'en-tête de la carte */
function sansTitre(options: any): any {
  return {
    ...options,
    plugins: {
      ...options.plugins,
      title: { ...(options.plugins?.title ?? {}), display: false },
    },
  };
}

@Component({
  selector: 'app-statistique',
  standalone: true,
  imports: [CommonModule, TabViewModule, ChartModule, PanelModule],
  templateUrl: './statistique.component.html',
  styleUrls: [
    '../../assets/css/trophe.css',
    '../../assets/css/stat-panel.css',
    '../../assets/css/tabview.css',
    './statistique.component.css',
    '../../assets/css/chart.css',
  ],
  providers: [StatistiqueChartDataService],
})
export class StatistiqueComponent {
  joueurs: any[] = [];
  heros: DocumentData[] = [];
  private origines: DocumentData[] = [];
  private metiers: DocumentData[] = [];

  isLoading = true;
  isLoadingPlayerStatsCrit = true;
  isLoadingPlayerStatsCombat = true;
  isLoadingPlayerStatsTrivia = true;

  // Vue d'ensemble
  apercu: StatistiqueDashboard | undefined;
  complet: StatistiqueDashboard | undefined;
  chiffresCles: ChiffreCle[] = [];
  sections: Section[] = [
    {
      titre: 'Classes',
      icone: 'pi-users',
      graphiques: [
        {
          cle: 'origines',
          titre: 'Origines',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
        {
          cle: 'metiers',
          titre: 'Métiers',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
      ],
    },
    {
      titre: 'Dés',
      icone: 'pi-bolt',
      graphiques: [
        {
          cle: 'crits',
          titre: 'Coups critiques',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
        {
          cle: 'echecCrits',
          titre: 'Échecs critiques',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
        {
          cle: 'rapports',
          titre: 'Échecs vs critiques',
          type: 'bar',
          options: sansTitre(getChartOptionsMiroir('')),
        },
        {
          cle: 'rapportsJoueurMj',
          titre: 'Joueurs vs MJ',
          type: 'bar',
          options: sansTitre(getChartOptionsStackedVertical('')),
        },
      ],
    },
    {
      titre: 'Combat',
      icone: 'pi-shield',
      graphiques: [
        {
          cle: 'degatsTotal',
          titre: 'Dégâts totaux',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
        {
          cle: 'degatsMax',
          titre: 'Plus gros coup',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
        {
          cle: 'soinsTotal',
          titre: 'Soins totaux',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
        {
          cle: 'soinsMax',
          titre: 'Plus gros soin',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
      ],
    },
    {
      titre: 'Bestiaire',
      icone: 'pi-eye',
      graphiques: [
        {
          cle: 'ennemis',
          titre: 'Ennemis rencontrés',
          type: 'bar',
          options: sansTitre(getChartOptions('')),
        },
      ],
    },
  ];
  graphiqueOuvert: Graphique | undefined;

  // Onglet joueur
  joueurCourant: string | undefined;
  carteJoueur: CarteJoueur | undefined;
  statistiquesJoueurCritiques: JoueurStatistique | undefined;
  statistiquesJoueurCombat: JoueurStatistique | undefined;
  statistiquesJoueurTrivia: JoueurStatistique | undefined;

  // Trophées
  trophesJoueur: Trophe[] = [];
  trophesAffiches: Trophe[] = [];
  progression: ProgressionRang[] = [];
  obtenusSeulement = false;
  readonly rangDe = rangDe;
  readonly estSecretCache = estSecretCache;

  constructor(
    private joueursService: JoueursService,
    private herosService: HerosService,
    private statistiquesService: StatistiquesService,
    private chartDataService: StatistiqueChartDataService,
  ) {
    this.initialiser();
  }

  //#region Vue d'ensemble

  private async initialiser(): Promise<void> {
    try {
      this.isLoading = true;
      const [joueurs, heros, origines, metiers] = await Promise.all([
        this.joueursService.getAll(),
        this.herosService.getAll(),
        this.herosService.getAllOrigine(),
        this.herosService.getAllMetier(),
      ]);
      this.joueurs = joueurs;
      this.heros = heros;
      this.origines = origines;
      this.metiers = metiers;

      const couleur = (libelle: string) => this.couleurHeros(libelle);
      this.apercu = await this.chartDataService.loadDashboardData(
        BARRES_APERCU,
        couleur,
      );
      this.complet = await this.chartDataService.loadDashboardData(
        null,
        couleur,
      );
      this.chiffresCles = await this.calculerChiffresCles();
    } catch (error) {
      console.error("Erreur lors de l'initialisation:", error);
    } finally {
      this.isLoading = false;
    }
  }

  /** Couleur du joueur qui joue ce héros (neutre pour le MJ ou un inconnu) */
  couleurHeros(nomHeros: string): string {
    const joueur = this.heros.find((h) => h['nom'] === nomHeros)?.[
      'code_joueur'
    ];
    return this.couleurJoueur(joueur);
  }

  couleurJoueur(code: string | undefined): string {
    const index = this.joueurs.findIndex((j) => j.code === code);
    return index === -1
      ? NEUTRE
      : COULEURS_JOUEURS[index % COULEURS_JOUEURS.length];
  }

  donnees(cle: CleGraphique, complet = false): StatistiqueDashboardData {
    const source = complet ? this.complet : this.apercu;
    return source?.[cle] ?? StatistiqueChartDataService.emptyChart();
  }

  estVide(cle: CleGraphique): boolean {
    return !this.donnees(cle).labels.length;
  }

  private async calculerChiffresCles(): Promise<ChiffreCle[]> {
    const somme = (valeurs: CodeValeur[]) =>
      valeurs
        .filter((v) => v.code !== 'MJ')
        .reduce((total, v) => total + (Number(v.valeur) || 0), 0);

    const [crits, echecs, degats, soins, ennemis] = await Promise.all([
      this.statistiquesService.getCrits(null),
      this.statistiquesService.getEchecCrits(null),
      this.statistiquesService.getDegatsTotaux(null),
      this.statistiquesService.getSoinsTotaux(null),
      this.statistiquesService.getEnnemis(null),
    ]);
    const km = this.heros.reduce((t, h) => t + (Number(h['km']) || 0), 0);

    return [
      { libelle: 'Critiques', valeur: somme(crits), icone: 'pi-bolt' },
      { libelle: 'Échecs', valeur: somme(echecs), icone: 'pi-times-circle' },
      { libelle: 'Dégâts infligés', valeur: somme(degats), icone: 'pi-shield' },
      { libelle: 'Soins prodigués', valeur: somme(soins), icone: 'pi-heart' },
      {
        libelle: 'Ennemis rencontrés',
        valeur: somme(ennemis),
        icone: 'pi-eye',
      },
      { libelle: 'Km parcourus', valeur: km, icone: 'pi-map' },
    ];
  }

  formater(valeur: number): string {
    return valeur.toLocaleString('fr-FR');
  }

  ouvrirGraphique(graphique: Graphique): void {
    this.graphiqueOuvert = graphique;
  }

  @HostListener('document:keydown.escape')
  fermerGraphique(): void {
    this.graphiqueOuvert = undefined;
  }

  //#endregion

  //#region Onglet joueur

  onTabChange(event: { index: number }): void {
    const joueur = this.joueurs[event.index - 1];
    if (!joueur) return;

    this.joueurCourant = joueur.code;
    this.construireCarteJoueur(joueur.code);
    this.updateStats(joueur.code);
    this.updateTrophes(joueur.code);
  }

  private libelleOrigine(code: string): string {
    return this.origines.find((o) => o['code'] === code)?.['libelle'] ?? code;
  }

  private libelleMetier(code: string): string {
    return (
      this.metiers.find((m) => m['code'] === code)?.['libelle'] ??
      MetierEvolution.getNom(code)
    );
  }

  private plusFrequent(valeurs: string[]): string | undefined {
    const compte = new Map<string, number>();
    valeurs.forEach((v) => compte.set(v, (compte.get(v) ?? 0) + 1));
    return [...compte.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  }

  private construireCarteJoueur(code: string): void {
    const heros = this.heros.filter((h) => h['code_joueur'] === code);
    const enSession = heros.find((h) => h['actif']);
    const parcours: string[] = enSession
      ? (enSession['parcours'] ?? [enSession['metier']])
      : [];
    const origine = this.plusFrequent(heros.map((h) => h['origine']));
    const metier = this.plusFrequent(
      heros.flatMap((h) => h['parcours'] ?? [h['metier']]),
    );

    this.carteJoueur = {
      heroEnSession: enSession,
      parcours: parcours.map((m) => this.libelleMetier(m)).join(' → '),
      nombreHeros: heros.length,
      origineFavorite: origine ? this.libelleOrigine(origine) : '—',
      metierFavori: metier ? this.libelleMetier(metier) : '—',
      classements: this.classements(code),
    };
  }

  /** « 1er en dégâts » : classement du joueur sur les totaux de la vue d'ensemble */
  private classements(code: string): string[] {
    if (!this.complet) return [];
    const criteres: Array<[CleGraphique, string]> = [
      ['crits', 'critiques'],
      ['echecCrits', 'échecs'],
      ['degatsTotal', 'dégâts'],
      ['soinsTotal', 'soins'],
    ];

    const resultats: string[] = [];
    for (const [cle, libelle] of criteres) {
      const data = this.complet[cle];
      const totaux = new Map<string, number>();
      data.labels.forEach((label, i) => {
        const nomHeros = label.split('  ·  ')[0];
        const joueur = this.heros.find((h) => h['nom'] === nomHeros)?.[
          'code_joueur'
        ];
        if (!joueur) return;
        const valeur = Number(data.datasets[0]?.data?.[i]) || 0;
        totaux.set(joueur, (totaux.get(joueur) ?? 0) + valeur);
      });
      const rang =
        [...totaux.entries()]
          .sort((a, b) => b[1] - a[1])
          .findIndex(([j]) => j === code) + 1;
      if (rang >= 1 && rang <= 3 && (totaux.get(code) ?? 0) > 0) {
        resultats.push(`${rang === 1 ? '1er' : rang + 'e'} en ${libelle}`);
      }
    }
    return resultats;
  }

  async updateStats(joueurCode: string): Promise<void> {
    this.isLoadingPlayerStatsCrit = true;
    this.isLoadingPlayerStatsCombat = true;
    this.isLoadingPlayerStatsTrivia = true;

    this.statistiquesJoueurCritiques =
      (await this.statistiquesService.getJoueurStatistiqueCritique(
        joueurCode,
      )) ?? undefined;
    this.isLoadingPlayerStatsCrit = false;

    this.statistiquesJoueurCombat =
      (await this.statistiquesService.getJoueurStatistiqueCombat(joueurCode)) ??
      undefined;
    this.isLoadingPlayerStatsCombat = false;

    this.statistiquesJoueurTrivia =
      (await this.statistiquesService.getJoueurStatistiqueTrivia(joueurCode)) ??
      undefined;
    this.isLoadingPlayerStatsTrivia = false;
  }

  //#endregion

  //#region Trophées

  async updateTrophes(joueurCode: string): Promise<void> {
    const data = await this.statistiquesService.getJoueurTrophes(joueurCode);
    this.trophesJoueur = trierTrophes(data ?? []);
    this.progression = progressionParRang(this.trophesJoueur);
    this.filtrerTrophes();
  }

  basculerObtenus(obtenus: boolean): void {
    this.obtenusSeulement = obtenus;
    this.filtrerTrophes();
  }

  private filtrerTrophes(): void {
    this.trophesAffiches = this.obtenusSeulement
      ? this.trophesJoueur.filter((t) => t.possede)
      : this.trophesJoueur;
  }

  get nombreObtenus(): number {
    return this.trophesJoueur.filter((t) => t.possede).length;
  }

  get pourcentageObtenus(): number {
    return this.trophesJoueur.length
      ? Math.round((this.nombreObtenus / this.trophesJoueur.length) * 100)
      : 0;
  }

  //#endregion
}
