import { Injectable } from '@angular/core';
import {
  collection,
  DocumentData,
  Firestore,
  getDocs,
} from '@angular/fire/firestore';
import { CodeValeur } from '../../component/model/code-libelle';
import { StorageKeys, StorageService } from './storage.service';
import { HerosService } from './hero.service';
import { Compteurs, CompteursService } from './compteurs.service';

@Injectable({
  providedIn: 'root',
})
export class StatistiquesService {
  constructor(
    private firestore: Firestore,
    private storage: StorageService,
    private herosService: HerosService,
    private compteurs: CompteursService,
  ) {}

  //#region Compteurs (un document de totaux par héros)

  /** Classement des héros sur un compteur, du plus grand au plus petit */
  private async classement(
    valeur: (c: Compteurs) => number,
    slice: number | null,
  ): Promise<CodeValeur[]> {
    const values = (await this.compteurs.getAll())
      .map((c) => ({ code: c.hero, valeur: valeur(c) }))
      .filter((v) => v.valeur > 0)
      .sort((a, b) => b.valeur - a.valeur);
    return slice === null ? values : values.slice(0, slice);
  }

  /** Héros du joueur ayant la plus grande valeur, et cette valeur */
  private async meilleurHero(
    joueur: string,
    valeur: (c: Compteurs) => number,
  ): Promise<{ hero: string; valeur: number }> {
    const heros = await this.herosService.getAllHeroOfJoueur(joueur);
    const compteurs = await this.compteurs.getPour(heros.map((h) => h['nom']));
    return compteurs.reduce(
      (meilleur, c) =>
        valeur(c) > meilleur.valeur
          ? { hero: c.hero, valeur: valeur(c) }
          : meilleur,
      { hero: '', valeur: 0 },
    );
  }

  /** Somme d'un compteur sur tous les héros du joueur */
  private async totalJoueur(
    joueur: string,
    valeur: (c: Compteurs) => number,
  ): Promise<number> {
    const heros = await this.herosService.getAllHeroOfJoueur(joueur);
    const compteurs = await this.compteurs.getPour(heros.map((h) => h['nom']));
    return compteurs.reduce((total, c) => total + valeur(c), 0);
  }

  //#endregion

  async getAllOrigines() {
    return this.storage.charger(StorageKeys.ORIGINES, async () =>
      (await getDocs(collection(this.firestore, 'origines'))).docs.map((d) =>
        d.data(),
      ),
    );
  }

  async getAllMetiers() {
    return this.storage.charger(StorageKeys.METIERS, async () =>
      (await getDocs(collection(this.firestore, 'metiers'))).docs.map((d) =>
        d.data(),
      ),
    );
  }

  async getOrigines(joueur: string, slice: number | null = null) {
    let key: string = StorageKeys.JOUEURS_ORIGINES + '_' + joueur;
    if (!this.storage.get(key)) {
      let heros = await this.herosService.getAll();
      let origines = await this.getAllOrigines();

      let statistiques: CodeValeur[] = [];
      let libelle = '';

      if (joueur !== '') {
        heros = heros.filter((x) => x['code_joueur'] == joueur);
      }

      heros.forEach((hero) => {
        libelle =
          origines.find((x) => x['code'] == hero['origine'])!['libelle'] ??
          hero['origine'];
        if (statistiques.find((x) => x.code == libelle) === undefined) {
          statistiques.push({ code: libelle, valeur: 0 });
        }
        statistiques.find((x) => x.code == libelle)!.valeur++;
      });

      this.storage.set<CodeValeur[]>(key, statistiques);
    }

    let values: CodeValeur[] = this.storage.get<CodeValeur[]>(key) ?? [];

    if (slice !== null) {
      values = values.sort((n1, n2) => n2.valeur - n1.valeur).slice(0, slice);
    }

    return values.sort((n1, n2) => n2.valeur - n1.valeur);
  }

  async getMetier(joueur: string, slice: number | null = null) {
    let key: string = StorageKeys.JOUEURS_METIERS + '_' + joueur;
    if (!this.storage.get(key)) {
      let heros = await this.herosService.getAll();
      let metiers = await this.getAllMetiers();

      let statistiques: CodeValeur[] = [];
      let libelle = '';

      if (joueur !== '') {
        heros = heros.filter((x) => x['code_joueur'] == joueur);
      }

      heros.forEach((hero) => {
        libelle =
          metiers.find((x) => x['code'] == hero['metier'])?.['libelle'] ??
          hero['metier'];
        if (statistiques.find((x) => x.code == libelle) === undefined) {
          statistiques.push({ code: libelle, valeur: 0 });
        }
        statistiques.find((x) => x.code == libelle)!.valeur++;
      });
      this.storage.set(key, statistiques);
    }
    let values: CodeValeur[] = this.storage.get<CodeValeur[]>(key) ?? [];

    if (slice !== null) {
      values = values.sort((n1, n2) => n2.valeur - n1.valeur).slice(0, slice);
    }

    return values.sort((n1, n2) => n2.valeur - n1.valeur);
  }

  async getCrits(slice: number | null = null) {
    return this.classement((c) => c.critiques, slice);
  }

  /** Échecs critiques et entropiques réunis */
  async getEchecCrits(slice: number | null = null) {
    return this.classement((c) => c.echecs + c.entropiques, slice);
  }

  async getDegatsTotaux(slice: number | null = null) {
    return this.classement((c) => c.degats_total, slice);
  }

  async getSoinsTotaux(slice: number | null = null) {
    return this.classement((c) => c.soins_total, slice);
  }

  async getDegatsMax(slice: number | null = null) {
    return this.classement((c) => c.degats_max, slice);
  }

  async getSoinsMax(slice: number | null = null) {
    return this.classement((c) => c.soins_max, slice);
  }

  async getEnnemis(slice: number | null = null) {
    let values: CodeValeur[] = await this.storage.charger(
      StorageKeys.STATS_MOBS,
      async () =>
        (await getDocs(collection(this.firestore, 'mobs'))).docs.map((d) => ({
          code: d.data()['libelle'],
          valeur: d.data()['apparition'],
        })),
    );

    if (slice !== null) {
      values = values.sort((n1, n2) => n2.valeur - n1.valeur).slice(0, slice);
    }

    return values.sort((n1, n2) => n2.valeur - n1.valeur);
  }

  async getRapportJoueursMjStacked() {
    const [echecsSnap, critiquesSnap, herosSnap] = await Promise.all([
      this.getEchecCrits(),
      this.getCrits(),
      this.herosService.getAll(),
    ]);
    const heroToJoueur = new Map<string, string>();
    for (const hero of herosSnap) {
      if (hero?.['nom'] && hero?.['code_joueur']) {
        heroToJoueur.set(hero['nom'], hero['code_joueur']);
      }
    }

    const joueursMap = new Map<string, { critiques: number; echecs: number }>();

    let mjCritiques = 0;
    let mjEchecs = 0;

    const ensureJoueur = (codeJoueur: string) => {
      if (!joueursMap.has(codeJoueur)) {
        joueursMap.set(codeJoueur, { critiques: 0, echecs: 0 });
      }
      return joueursMap.get(codeJoueur)!;
    };

    for (const entry of critiquesSnap) {
      const nom = entry.code;

      if (nom === 'MJ') {
        mjCritiques += entry.valeur;
        continue;
      }

      const codeJoueur = heroToJoueur.get(nom);
      if (!codeJoueur) continue;

      ensureJoueur(codeJoueur).critiques += entry.valeur;
    }

    for (const entry of echecsSnap) {
      const nom = entry.code;

      if (nom === 'MJ') {
        mjEchecs += entry.valeur;
        continue;
      }

      const codeJoueur = heroToJoueur.get(nom);
      if (!codeJoueur) continue;

      ensureJoueur(codeJoueur).echecs += entry.valeur;
    }

    // Ordre demandé
    const labels = [
      'Critique MJ',
      'Échec MJ',
      'Critique joueurs',
      'Échec joueurs',
    ];

    const datasets: any[] = [
      {
        label: 'MJ',
        data: [mjCritiques, mjEchecs, 0, 0],
        backgroundColor: '#FFA726',
      },
    ];

    const colors = [
      '#42A5F5',
      '#66BB6A',
      '#AB47BC',
      '#EC407A',
      '#FFCA28',
      '#26C6DA',
      '#8D6E63',
      '#7E57C2',
    ];

    let colorIndex = 0;

    for (const [joueur, stats] of joueursMap.entries()) {
      datasets.push({
        label: joueur,
        data: [0, 0, stats.critiques, stats.echecs],
        backgroundColor: colors[colorIndex % colors.length],
      });
      colorIndex++;
    }

    return {
      labels,
      datasets,
    };
  }

  async getRapportCritiquesEchecs(slice: number | null = null) {
    const compteurs = await this.compteurs.getAll();
    let valuesEchecs: CodeValeur[] = compteurs.map((c) => ({
      code: c.hero,
      valeur: c.echecs,
    }));
    let valuesCritiques: CodeValeur[] = compteurs.map((c) => ({
      code: c.hero,
      valeur: c.critiques,
    }));
    let valuesEntropiques: CodeValeur[] = compteurs.map((c) => ({
      code: c.hero,
      valeur: c.entropiques,
    }));

    const allEchecs = new Map<string, number>();

    // Combiner échecs et entropiques
    [...valuesEchecs, ...valuesEntropiques].forEach((item) => {
      allEchecs.set(item.code, (allEchecs.get(item.code) || 0) + item.valeur);
    });

    // Convertir en tableau
    let totalEchecs = Array.from(allEchecs.entries()).map(([code, valeur]) => ({
      code,
      valeur,
    }));

    // Récupérer tous les codes uniques
    const tousLesCodes = [
      ...new Set([
        ...totalEchecs.map((v) => v.code),
        ...valuesCritiques.map((v) => v.code),
      ]),
    ];

    // Créer des maps pour un accès rapide
    const mapEchecs = new Map(totalEchecs.map((v) => [v.code, v.valeur]));
    const mapCritiques = new Map(
      valuesCritiques.map((v) => [v.code, v.valeur]),
    );

    // Filtrer et trier les codes par total
    const codesAvecTotaux = tousLesCodes
      .map((code) => ({
        code,
        echecs: mapEchecs.get(code) || 0,
        critiques: mapCritiques.get(code) || 0,
        total: (mapEchecs.get(code) || 0) + (mapCritiques.get(code) || 0),
      }))
      .filter(
        (item) => item.total > 0 && item.code !== 'MJ' && item.code !== 'yyyyy',
      )
      .sort((a, b) => b.total - a.total);

    // Appliquer le slice
    const codesFiltres = slice
      ? codesAvecTotaux.slice(0, slice)
      : codesAvecTotaux.slice(0, 20);

    // SOLUTION : Utiliser deux datasets séparés au lieu d'un seul
    const labels: string[] = codesFiltres.map((item) => item.code);

    return {
      title: 'Échecs vs Critiques',
      labels: labels,
      datasets: [
        {
          label: 'Échecs',
          stack: 'Stack 0',
          data: codesFiltres.map((item) => -item.echecs), // Négatifs pour aller à gauche
          backgroundColor: '#FF6B6B',
          borderColor: '#FF5252',
          borderWidth: 1,
          barThickness: 18,
          maxBarThickness: 25,
        },
        {
          label: 'Critiques',
          stack: 'Stack 0',
          data: codesFiltres.map((item) => item.critiques), // Positifs pour aller à droite
          backgroundColor: '#4ECDC4',
          borderColor: '#26A69A',
          borderWidth: 1,
          barThickness: 18,
          maxBarThickness: 25,
        },
      ],
    };
  }

  async getJoueurStatistiqueCritique(joueur: string) {
    let key: string = StorageKeys.STATS_JOUEUR_CRIT + '_' + joueur;
    if (!this.storage.has(key)) {
      const [
        totalCritiques,
        totalEchecs,
        totalEntropiques,
        totalParades,
        heroCritiques,
        heroEchecs,
        heroEntropiques,
        heroParades,
      ] = await Promise.all([
        this.getTotalCritiquesJoueur(joueur),
        this.getTotalEchecsJoueur(joueur),
        this.getTotalEntropiquesJoueur(joueur),
        this.getTotalParadesJoueur(joueur),
        this.getHeroCritiqueJoueur(joueur),
        this.getHeroEchecsJoueur(joueur),
        this.getHeroEntropiquesJoueur(joueur),
        this.getHeroParadesJoueur(joueur),
      ]);

      let statistiques: JoueurStatistique = {
        details: [
          totalCritiques,
          heroCritiques,
          totalEchecs,
          heroEchecs,
          totalEntropiques,
          heroEntropiques,
          totalParades,
          heroParades,
        ],
      };

      this.storage.set<JoueurStatistique>(key, statistiques, 10);
    }

    return this.storage.get<JoueurStatistique>(key);
  }

  async getJoueurStatistiqueCombat(joueur: string) {
    let key: string = StorageKeys.STATS_JOUEUR_COMBAT + '_' + joueur;
    if (!this.storage.has(key)) {
      const [
        totalDegats,
        maxDegat,
        totalSoins,
        maxSoins,
        totalEnnemis,
        maxEnnemis,
      ] = await Promise.all([
        this.getTotalDegatsJoueur(joueur),
        this.getMaxDegatsJoueur(joueur),
        this.getTotalSoinsJoueur(joueur),
        this.getMaxSoinsJoueur(joueur),
        this.getTotalEnnemisJoueur(joueur),
        this.getMaxEnnemisJoueur(joueur),
      ]);

      let statistiques: JoueurStatistique = {
        details: [
          totalDegats,
          maxDegat,
          totalSoins,
          maxSoins,
          totalEnnemis,
          maxEnnemis,
        ],
      };

      this.storage.set<JoueurStatistique>(key, statistiques, 10);
    }

    return this.storage.get<JoueurStatistique>(key);
  }

  async getJoueurStatistiqueTrivia(joueur: string) {
    let key: string = StorageKeys.STATS_JOUEUR_TRIVIA + '_' + joueur;
    if (!this.storage.has(key)) {
      let level = await this.getMaxLevelJoueur(joueur);
      let nombrePersonnage = await this.getPersoCountJoueur(joueur);
      let origine = await this.getOrigineJoueur(joueur);
      let metier = await this.getMetierJoueur(joueur);
      let totalDestins = await this.getTotalDestinJoueur(joueur);
      let heroDetins = await this.getHeroDestinJoueur(joueur);
      let totalBonPoints = await this.getTotalBonPointsJoueur(joueur);
      let heroBonPoints = await this.getHeroBonPointsJoueur(joueur);
      let totalMauvaisPoints = await this.getTotalMauvaisPointsJoueur(joueur);
      let heroMauvaisPoint = await this.getHeroMauvaisPointsJoueur(joueur);

      let statistiques: JoueurStatistique = {
        details: [
          nombrePersonnage,
          level,
          origine,
          metier,
          totalDestins,
          heroDetins,
          totalBonPoints,
          heroBonPoints,
          totalMauvaisPoints,
          heroMauvaisPoint,
        ],
      };

      this.storage.set<JoueurStatistique>(key, statistiques, 10);
    }

    return this.storage.get<JoueurStatistique>(key);
  }

  async getOrigineJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);
    let origines = await this.getAllOrigines();
    let libelle = '';
    let originesCount: { [key: string]: number } = {};

    for (const hero of heros) {
      libelle =
        origines.find((x) => x['code'] == hero['origine'])!['libelle'] ??
        hero['origine'];
      if (!(libelle in originesCount)) {
        originesCount[libelle] = 0;
      }
      originesCount[libelle] = originesCount[libelle] + 1;
    }

    let maxValue = -Infinity;
    let maxKey: string | null = null;
    for (const key in originesCount) {
      if (originesCount[key] > maxValue) {
        maxValue = originesCount[key];
        maxKey = key;
      }
    }
    let details: JoueurStatistiqueDetails = {
      libelle: 'Origine la plus jouée',
      valeur: maxKey + ' ( ' + maxValue + ' )',
    };

    return details;
  }

  async getMetierJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);
    let metiers = await this.getAllMetiers();

    let libelle = '';
    let originesCount: { [key: string]: number } = {};

    for (const hero of heros) {
      libelle =
        metiers.find((x) => x['code'] == hero['metier'])?.['libelle'] ??
        hero['metier'];
      if (originesCount[libelle] === undefined) {
        originesCount[libelle] = 0;
      }
      originesCount[libelle] = originesCount[libelle] + 1;
    }

    let maxValue = -Infinity;
    let maxKey: string | null = null;
    for (const key in originesCount) {
      if (originesCount[key] > maxValue) {
        maxValue = originesCount[key];
        maxKey = key;
      }
    }
    let details: JoueurStatistiqueDetails = {
      libelle: 'Métier le plus joué',
      valeur: maxKey + ' ( ' + maxValue + ' )',
    };

    return details;
  }

  async getHeroCritiqueJoueur(joueur: string) {
    const { hero, valeur } = await this.meilleurHero(
      joueur,
      (c) => c.critiques,
    );
    return {
      libelle: 'Héros avec le plus de critiques',
      valeur: hero ? `${hero} ( ${valeur} )` : '—',
    } as JoueurStatistiqueDetails;
  }

  async getHeroEchecsJoueur(joueur: string) {
    const { hero, valeur } = await this.meilleurHero(joueur, (c) => c.echecs);
    return {
      libelle: "Héros avec le plus d'échecs critiques",
      valeur: hero ? `${hero} ( ${valeur} )` : '—',
    } as JoueurStatistiqueDetails;
  }

  async getHeroEntropiquesJoueur(joueur: string) {
    const { hero, valeur } = await this.meilleurHero(
      joueur,
      (c) => c.entropiques,
    );
    return {
      libelle: "Héros avec le plus d'entropiques",
      valeur: hero ? `${hero} ( ${valeur} )` : '—',
    } as JoueurStatistiqueDetails;
  }

  async getHeroParadesJoueur(joueur: string) {
    const { hero, valeur } = await this.meilleurHero(joueur, (c) => c.parades);
    return {
      libelle: 'Héros avec le plus de parades exceptionnelles',
      valeur: hero ? `${hero} ( ${valeur} )` : '—',
    } as JoueurStatistiqueDetails;
  }

  async getMaxLevelJoueur(joueur: string) {
    const heros = await this.herosService.getAllHeroOfJoueur(joueur);

    let heroNom = '';
    let maxLevel = -Infinity;

    for (const hero of heros) {
      const lvl = hero['niveau'] ?? 0;
      if (lvl > maxLevel) {
        maxLevel = lvl;
        heroNom = hero['nom'];
      }
    }

    return {
      libelle: 'Plus haut niveau atteint',
      valeur: `${maxLevel} ( ${heroNom} )`,
    } as JoueurStatistiqueDetails;
  }

  async getMaxEnnemisJoueur(joueur: string) {
    const heros = await this.herosService.getAllHeroOfJoueur(joueur);
    const compteurs = await this.compteurs.getPour(heros.map((h) => h['nom']));

    const totalParMob: Record<string, number> = {};
    for (const c of compteurs) {
      for (const [mob, nombre] of Object.entries(c.mobs)) {
        totalParMob[mob] = (totalParMob[mob] ?? 0) + nombre;
      }
    }
    const [mob, nombre] = Object.entries(totalParMob).sort(
      (a, b) => b[1] - a[1],
    )[0] ?? ['—', 0];

    return {
      libelle: 'Ennemi le plus rencontré',
      valeur: `${mob} ( ${nombre} ) `,
    } as JoueurStatistiqueDetails;
  }

  async getMaxDegatsJoueur(joueur: string) {
    const { hero, valeur } = await this.meilleurHero(
      joueur,
      (c) => c.degats_max,
    );
    return {
      libelle: 'Plus gros dégâts infligés',
      valeur: hero ? `${valeur} ( ${hero} )` : '—',
    } as JoueurStatistiqueDetails;
  }

  async getMaxSoinsJoueur(joueur: string) {
    const { hero, valeur } = await this.meilleurHero(
      joueur,
      (c) => c.soins_max,
    );
    return {
      libelle: 'Plus gros soins donnés',
      valeur: hero ? `${valeur} ( ${hero} )` : '—',
    } as JoueurStatistiqueDetails;
  }

  async getPersoCountJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);

    let details: JoueurStatistiqueDetails = {
      libelle: 'Personnages créés',
      valeur: heros.length.toString(),
    };

    return details;
  }

  async getTotalDestinJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);

    const totalDestin = heros.reduce(
      (sum, hero) =>
        sum +
        (hero['destin_utilise'] == undefined ? 0 : hero['destin_utilise']),
      0,
    );

    let details: JoueurStatistiqueDetails = {
      libelle: 'Total de destins utilisés',
      valeur: totalDestin.toString(),
    };

    return details;
  }

  async getHeroDestinJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);

    const maxDestinHero = heros.reduce((prev, curr) =>
      (curr['destin_utilise'] == undefined ? 0 : curr['destin_utilise']) >
      (prev['destin_utilise'] == undefined ? 0 : prev['destin_utilise'])
        ? curr
        : prev,
    );

    let details: JoueurStatistiqueDetails = {
      libelle: 'Maximum de destins utilisés',
      valeur:
        (maxDestinHero['destin_utilise'] == undefined
          ? 0
          : maxDestinHero['destin_utilise']) +
        ' ( ' +
        maxDestinHero['nom'] +
        ' )',
    };

    return details;
  }

  async getTotalBonPointsJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);

    const totalDestin = heros.reduce(
      (sum, hero) =>
        sum + (hero['bon_point'] !== undefined ? hero['bon_point'] : 0),
      0,
    );

    let details: JoueurStatistiqueDetails = {
      libelle: 'Total de bons points',
      valeur: totalDestin.toString(),
    };

    return details;
  }

  async getHeroBonPointsJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);

    const maxDestinHero = heros.reduce((prev, curr) =>
      (curr['bon_point'] !== undefined ? curr['bon_point'] : 0) >
      (prev['bon_point'] !== undefined ? prev['bon_point'] : 0)
        ? curr
        : prev,
    );

    let details: JoueurStatistiqueDetails = {
      libelle: 'Héros avec le plus de bons points',
      valeur:
        (maxDestinHero['bon_point'] ?? 0) + ' ( ' + maxDestinHero['nom'] + ' )',
    };

    return details;
  }

  async getTotalMauvaisPointsJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);

    const totalDestin = heros.reduce(
      (sum, hero) =>
        sum + (hero['mauvais_point'] !== undefined ? hero['mauvais_point'] : 0),
      0,
    );

    let details: JoueurStatistiqueDetails = {
      libelle: 'Total de mauvais points',
      valeur: totalDestin.toString(),
    };

    return details;
  }

  async getHeroMauvaisPointsJoueur(joueur: string) {
    let heros = await this.herosService.getAllHeroOfJoueur(joueur);

    const maxDestinHero = heros.reduce((prev, curr) =>
      (curr['mauvais_point'] !== undefined ? curr['mauvais_point'] : 0) >
      (prev['mauvais_point'] !== undefined ? prev['mauvais_point'] : 0)
        ? curr
        : prev,
    );

    let details: JoueurStatistiqueDetails = {
      libelle: 'Héros avec le plus de mauvais points',
      valeur:
        (maxDestinHero['mauvais_point'] ?? 0) +
        ' ( ' +
        maxDestinHero['nom'] +
        ' )',
    };

    return details;
  }

  async getTotalCritiquesJoueur(joueur: string) {
    const total = await this.totalJoueur(joueur, (c) => c.critiques);
    return {
      libelle: 'Total de critiques',
      valeur: String(total),
    } as JoueurStatistiqueDetails;
  }

  async getTotalEntropiquesJoueur(joueur: string) {
    const total = await this.totalJoueur(joueur, (c) => c.entropiques);
    return {
      libelle: 'Total entropiques',
      valeur: String(total),
    } as JoueurStatistiqueDetails;
  }

  async getTotalParadesJoueur(joueur: string) {
    const total = await this.totalJoueur(joueur, (c) => c.parades);
    return {
      libelle: 'Total de parades exceptionnelles',
      valeur: String(total),
    } as JoueurStatistiqueDetails;
  }

  async getTotalEchecsJoueur(joueur: string) {
    const total = await this.totalJoueur(joueur, (c) => c.echecs);
    return {
      libelle: "Total d'echecs critiques",
      valeur: String(total),
    } as JoueurStatistiqueDetails;
  }

  async getTotalDegatsJoueur(joueur: string) {
    const total = await this.totalJoueur(joueur, (c) => c.degats_total);
    return {
      libelle: 'Dégâts totaux infligés',
      valeur: String(total),
    } as JoueurStatistiqueDetails;
  }

  async getTotalSoinsJoueur(joueur: string) {
    const total = await this.totalJoueur(joueur, (c) => c.soins_total);
    return {
      libelle: 'Soins totaux donnés',
      valeur: String(total),
    } as JoueurStatistiqueDetails;
  }

  async getTotalEnnemisJoueur(joueur: string) {
    const total = await this.totalJoueur(joueur, (c) =>
      Object.values(c.mobs).reduce((t, n) => t + n, 0),
    );
    return {
      libelle: 'Nombre total d’ennemis rencontrés',
      valeur: String(total),
    } as JoueurStatistiqueDetails;
  }

  async getJoueurTrophes(joueur: string) {
    let key: string = StorageKeys.TROPHES + '_' + joueur;
    if (!this.storage.has(key)) {
      //tous les trophés du joueurs
      let trophesJoueur = await this.getInnerJoueurTrophes(joueur);

      // Catalogue des trophées : il change rarement, gardé une journée
      const trophes = (
        await this.storage.charger(
          'trophes_catalogue',
          async () =>
            (await getDocs(collection(this.firestore, 'trophes'))).docs.map(
              (d) => d.data() as Trophe,
            ),
          24 * 60,
        )
      ).map((t) => ({ ...t }));

      let trophesFiltered = [];
      for (let troph of trophes) {
        if (trophesJoueur.includes(troph['titre'])) {
          troph.possede = true;
        } else {
          troph.possede = false;
        }
        trophesFiltered.push(troph);
      }

      this.storage.set<Trophe[]>(key, trophesFiltered);
    }

    return this.storage.get<Trophe[]>(key) ?? undefined;
  }

  //#region Trophes

  async getInnerJoueurTrophes(joueur: string): Promise<string[]> {
    let trophes: DocumentData[] = await this.getAllTrophes();
    return trophes
      ?.filter((x) => x['code_joueur'] == joueur)
      .map((x) => x['titre']);
  }

  async getAllTrophes(): Promise<DocumentData[]> {
    return this.storage.charger(StorageKeys.TROPHES, async () =>
      (await getDocs(collection(this.firestore, 'joueurs_trophes'))).docs.map(
        (d) => d.data(),
      ),
    );
  }

  //#endregion Trophes
}

export interface JoueurStatistique {
  details: JoueurStatistiqueDetails[];
}

export interface JoueurStatistiqueDetails {
  libelle: string;
  valeur: string;
}

export class Trophe {
  'categorie': number;
  'titre': string;
  'description': string;
  'possede': boolean;
}

export class Critique {
  'hero_nom': string;
  'intensite': number;
  'tour': number;
}
