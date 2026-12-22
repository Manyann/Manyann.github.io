import { Injectable } from '@angular/core';

import { StatistiqueDashboard } from '../models/statistique-dashboard.model';
import { StatistiqueDashboardData } from '../models/statistique-dashboard-data.model';
import { NEUTRE } from '../constants/chart-colors.constant';
import { StatistiquesService } from '../../../app/services/statistiques.service';
import { CodeValeur } from '../../model/code-libelle';

@Injectable()
export class StatistiqueChartDataService {
  constructor(private statistiquesService: StatistiquesService) {}

  static emptyChart(): StatistiqueDashboardData {
    return { title: '', labels: [], datasets: [] };
  }

  /**
   * @param slice nombre de barres par graphique (null : toutes)
   * @param couleur couleur d'une barre selon son libellé (héros → joueur)
   */
  async loadDashboardData(
    slice: number | null = null,
    couleur: (libelle: string) => string = () => NEUTRE,
  ): Promise<StatistiqueDashboard> {
    const parHeros = (titre: string, valeurs: CodeValeur[]) =>
      this.toHorizontalBarData(titre, valeurs, couleur);
    const neutre = (titre: string, valeurs: CodeValeur[]) =>
      this.toHorizontalBarData(titre, valeurs, () => NEUTRE);

    const [
      originesData,
      metiersData,
      critsData,
      echecCritsData,
      degatsTotalData,
      degatsMaxData,
      soinsTotalData,
      soinsMaxData,
      ennemisData,
      rapportsJoueurMjData,
      rapportsData,
    ] = await Promise.all([
      this.statistiquesService.getOrigines('', slice),
      this.statistiquesService.getMetier('', slice),
      this.statistiquesService.getCrits(slice),
      this.statistiquesService.getEchecCrits(slice),
      this.statistiquesService.getDegatsTotaux(slice),
      this.statistiquesService.getDegatsMax(slice),
      this.statistiquesService.getSoinsTotaux(slice),
      this.statistiquesService.getSoinsMax(slice),
      this.statistiquesService.getEnnemis(slice),
      this.statistiquesService.getRapportJoueursMjStacked(),
      this.statistiquesService.getRapportCritiquesEchecs(slice),
    ]);

    return {
      origines: neutre('Origines', originesData),
      metiers: neutre('Métiers', metiersData),
      crits: parHeros('Critiques', critsData),
      echecCrits: parHeros('Échecs Critiques / Entropiques', echecCritsData),
      degatsTotal: parHeros('Dégâts totaux', degatsTotalData),
      degatsMax: parHeros('Dégâts Max', degatsMaxData),
      soinsTotal: parHeros('Soins totaux', soinsTotalData),
      soinsMax: parHeros('Soins Max', soinsMaxData),
      ennemis: neutre('Ennemis', ennemisData),
      rapportsJoueurMj: this.withTitle(
        'Rapport Crit et Échec Joueurs / MJ',
        rapportsJoueurMjData,
      ),
      rapports: this.withTitle('Échecs vs Critiques', rapportsData),
    };
  }

  private withTitle(
    title: string,
    data: { labels: string[]; datasets: any[] },
  ): StatistiqueDashboardData {
    return {
      title,
      labels: data.labels ?? [],
      datasets: data.datasets ?? [],
    };
  }

  /** Barres horizontales : la valeur est écrite à côté du nom */
  private toHorizontalBarData(
    title: string,
    values: CodeValeur[] = [],
    couleur: (libelle: string) => string,
  ): StatistiqueDashboardData {
    return {
      title,
      labels: values.map((x) => `${x.code}  ·  ${x.valeur}`),
      datasets: [
        {
          data: values.map((x) => x.valeur),
          backgroundColor: values.map((x) => couleur(x.code)),
          borderRadius: 6,
          maxBarThickness: 26,
        },
      ],
    };
  }
}
