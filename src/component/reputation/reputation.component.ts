import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  Faction,
  PALIERS,
  Palier,
  REPUTATION_MAX,
  REPUTATION_MIN,
  Reputation,
  ReputationEquipe,
  HeroReputation,
  ReputationService,
  heroReputation,
  palierDe,
} from '../../app/services/reputation.service';
import { CarteService } from '../../app/services/carte.service';
import { AtlasInteractifService } from '../../app/services/atlas-interactif.service';
import { HerosService } from '../../app/services/hero.service';
import { VilleHelper } from '../model/villes';
import { Toaster } from '../../utils/toaster';

type Onglet = 'regions' | 'villes' | 'factions';

/** Une ligne de la page : la cible et sa réputation */
interface Jauge {
  cible: string;
  nom: string;
  detail: string;
  /** Région qui donne la réputation de base (aucune pour une faction) */
  region?: string;
  equipe: ReputationEquipe;
  faction?: Faction;
}

const TYPES_VILLES = VilleHelper.getAll().map((v) => v.type);

@Component({
  selector: 'app-reputation',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reputation.component.html',
  styleUrls: ['./reputation.component.css'],
})
export class ReputationComponent {
  readonly paliers = PALIERS;
  readonly palierDe = palierDe;

  onglet: Onglet = 'regions';
  chargement = true;

  /** Héros en session : ce sont eux que les changements concernent */
  session: HeroReputation[] = [];
  private reputations: Reputation[] = [];

  regions: Jauge[] = [];
  villes: Jauge[] = [];
  factions: Jauge[] = [];

  /** Raison saisie pour chaque cible avant de cliquer sur +/- */
  raisons: Record<string, string> = {};
  enCours: Record<string, boolean> = {};

  // Nouvelle faction
  nouvelleFaction: Faction | undefined;

  constructor(
    private reputationService: ReputationService,
    private carteService: CarteService,
    private atlas: AtlasInteractifService,
    private herosService: HerosService,
    private toaster: Toaster,
  ) {
    this.charger();
  }

  private async charger(): Promise<void> {
    this.chargement = true;
    try {
      const [reputations, lieux, factions, enSession] = await Promise.all([
        this.reputationService.getAll(),
        this.carteService.getAll(),
        this.reputationService.getFactions(),
        this.herosService.getAllFromSession(),
      ]);
      // Les villes viennent de l'atlas ; un ancien lieu qui a déjà une
      // réputation reste affiché pour ne rien perdre
      const villesAtlas = await this.atlas.villes(lieux);
      const idsAtlas = new Set(villesAtlas.map((v) => v.id));
      const ciblesConnues = new Set(reputations.map((r) => r.cible));
      const villes = [
        ...villesAtlas,
        ...lieux
          .filter(
            (l) =>
              !idsAtlas.has(l.id) &&
              !l.supprime &&
              ciblesConnues.has(`lieu:${l.id}`),
          )
          .map((l) => ({
            id: l.id,
            nom: l.nom,
            type: l.type,
            region: l.region,
          })),
      ];
      this.reputations = reputations;
      this.session = enSession.map((h) => heroReputation(h));
      const rep = (cible: string, region?: string): ReputationEquipe =>
        this.reputationService.equipe(reputations, cible, this.session, region);
      const regions = VilleHelper.getAllZones();
      const libelleRegion = (code: string) =>
        regions.find((r) => r.code === code)?.libelle ?? '';
      const libelleVille = (type: string) =>
        VilleHelper.getAll().find((v) => v.type === type)?.libelle ?? '';

      this.regions = regions.map((r) => ({
        cible: `region:${r.code}`,
        nom: r.libelle,
        detail: '',
        region: r.code,
        equipe: rep(`region:${r.code}`, r.code),
      }));

      this.villes = villes
        .filter((l) => TYPES_VILLES.includes(l.type))
        .map((l) => ({
          cible: `lieu:${l.id}`,
          nom: l.nom,
          detail: [libelleVille(l.type), libelleRegion(l.region)]
            .filter(Boolean)
            .join(' · '),
          region: l.region || undefined,
          equipe: rep(`lieu:${l.id}`, l.region || undefined),
        }))
        .sort((a, b) => a.nom.localeCompare(b.nom));

      this.factions = factions
        .map((f) => ({
          cible: `faction:${f.id}`,
          nom: f.nom,
          detail: f.description,
          equipe: rep(`faction:${f.id}`),
          faction: f,
        }))
        .sort((a, b) => a.nom.localeCompare(b.nom));
    } catch (error) {
      console.error(error);
      this.toaster.danger('Impossible de charger les réputations');
    } finally {
      this.chargement = false;
    }
  }

  get jauges(): Jauge[] {
    return this[this.onglet];
  }

  /** Les cibles avec qui il s'est passé quelque chose d'abord */
  get jaugesTriees(): Jauge[] {
    return [...this.jauges].sort(
      (a, b) =>
        Number(b.equipe.historique.length > 0) -
        Number(a.equipe.historique.length > 0),
    );
  }

  compte(onglet: Onglet): number {
    return this[onglet].length;
  }

  //#region Jauge

  /** Position du curseur, de 0 % (−100) à 100 % (+100) */
  position(valeur: number): number {
    return (
      ((valeur - REPUTATION_MIN) / (REPUTATION_MAX - REPUTATION_MIN)) * 100
    );
  }

  /** Largeur de chaque palier sur la jauge */
  largeurPalier(palier: Palier, index: number): number {
    const fin =
      index + 1 < PALIERS.length ? PALIERS[index + 1].min : REPUTATION_MAX + 1;
    return ((fin - palier.min) / (REPUTATION_MAX - REPUTATION_MIN + 1)) * 100;
  }

  plage(palier: Palier, index: number): string {
    const fin =
      index + 1 < PALIERS.length ? PALIERS[index + 1].min - 1 : REPUTATION_MAX;
    const signe = (n: number) => (n > 0 ? `+${n}` : `${n}`);
    return `${signe(palier.min)} à ${signe(fin)}`;
  }

  nomsSession(): string[] {
    return this.session.map((h) => h.nom);
  }

  signe(n: number): string {
    return n > 0 ? `+${n}` : `${n}`;
  }

  async modifier(jauge: Jauge, delta: number): Promise<void> {
    if (this.enCours[jauge.cible] || !this.session.length) return;
    const avant = palierDe(jauge.equipe.moyenne);

    this.enCours[jauge.cible] = true;
    try {
      const modifiees = await this.reputationService.modifier(
        jauge.cible,
        this.session,
        delta,
        this.raisons[jauge.cible] ?? '',
        jauge.region,
      );
      this.reputations = [
        ...this.reputations.filter(
          (r) =>
            !modifiees.some((m) => m.hero === r.hero && m.cible === r.cible),
        ),
        ...modifiees,
      ];
      jauge.equipe = this.reputationService.equipe(
        this.reputations,
        jauge.cible,
        this.session,
        jauge.region,
      );
      this.raisons[jauge.cible] = '';

      const apres = palierDe(jauge.equipe.moyenne);
      if (apres !== avant) {
        this.toaster.info(
          `${jauge.nom} : l'équipe est désormais ${apres.nom}`,
          'flag',
        );
      }
    } catch (error) {
      console.error(error);
      this.toaster.danger("La réputation n'a pas été enregistrée");
    } finally {
      this.enCours[jauge.cible] = false;
    }
  }

  dateCourte(date: number): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    });
  }

  //#endregion

  //#region Factions

  ouvrirNouvelleFaction(): void {
    this.nouvelleFaction = {
      id: crypto.randomUUID(),
      nom: '',
      description: '',
    };
  }

  async enregistrerFaction(): Promise<void> {
    const faction = this.nouvelleFaction;
    if (!faction || !faction.nom.trim()) return;
    faction.nom = faction.nom.trim();
    faction.description = faction.description.trim();
    try {
      await this.reputationService.enregistrerFaction(faction);
      this.factions = [
        ...this.factions,
        {
          cible: `faction:${faction.id}`,
          nom: faction.nom,
          detail: faction.description,
          equipe: this.reputationService.equipe(
            this.reputations,
            `faction:${faction.id}`,
            this.session,
          ),
          faction,
        },
      ].sort((a, b) => a.nom.localeCompare(b.nom));
      this.nouvelleFaction = undefined;
    } catch (error) {
      console.error(error);
      this.toaster.danger("La faction n'a pas été enregistrée");
    }
  }

  async supprimerFaction(jauge: Jauge): Promise<void> {
    if (!jauge.faction) return;
    if (!confirm(`Supprimer la faction « ${jauge.nom} » ?`)) return;
    try {
      await this.reputationService.supprimerFaction(jauge.faction);
      this.factions = this.factions.filter((f) => f !== jauge);
    } catch (error) {
      console.error(error);
      this.toaster.danger('La suppression a échoué');
    }
  }

  //#endregion

  async recharger(): Promise<void> {
    this.reputationService.resetStorage();
    this.carteService.resetStorage();
    this.atlas.oublierVilles();
    await this.charger();
  }
}
