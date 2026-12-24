import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import type * as Leaflet from 'leaflet';
import { CarteService, LieuCarte } from '../../app/services/carte.service';
import { HerosService } from '../../app/services/hero.service';
import {
  Palier,
  ReputationService,
  heroReputation,
  palierDe,
} from '../../app/services/reputation.service';

interface ReputationAffichee {
  libelle: string;
  valeur: number;
  palier: Palier;
  pires: string[];
  meilleurs: string[];
}
import { VilleHelper } from '../model/villes';
import { Toaster } from '../../utils/toaster';

/** Taille de l'image de la carte, en pixels */
const LARGEUR = 4096;
const HAUTEUR = 2458;
/** Zoom auquel les bandeaux s'affichent à leur taille de base */
const ZOOM_REFERENCE = -1.1;

interface TypeLieu {
  code: string;
  libelle: string;
  icone: string;
  /** La boutique a un sens pour ce type de lieu */
  boutique: boolean;
}

const TYPES_LIEUX: TypeLieu[] = [
  ...VilleHelper.getAll().map((v) => ({
    code: v.type,
    libelle: v.libelle,
    icone: v.type === 'capitale' ? 'pi-star-fill' : 'pi-home',
    boutique: true,
  })),
  {
    code: 'donjon',
    libelle: 'Donjon, ruine',
    icone: 'pi-exclamation-triangle',
    boutique: false,
  },
  {
    code: 'lieu',
    libelle: "Lieu d'intérêt",
    icone: 'pi-map-marker',
    boutique: false,
  },
];

@Component({
  selector: 'app-carte',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './carte.component.html',
  styleUrls: ['./carte.component.css'],
})
export class CarteComponent implements AfterViewInit, OnDestroy {
  @ViewChild('carte') carteRef!: ElementRef<HTMLDivElement>;

  readonly types = TYPES_LIEUX;
  readonly regions = VilleHelper.getAllZones();

  lieux: LieuCarte[] = [];
  lieuSelectionne: LieuCarte | undefined;
  /** Lieu en cours de création ou de modification */
  brouillon: LieuCarte | undefined;
  modeEdition = false;
  /** Réputation du groupe dans la ville et sa région */
  reputations: ReputationAffichee[] = [];
  enregistrement = false;

  private L: typeof Leaflet | undefined;
  private carte: Leaflet.Map | undefined;
  private marqueurs = new Map<string, Leaflet.Layer>();
  private marqueurBrouillon: Leaflet.Marker | undefined;

  constructor(
    @Inject(PLATFORM_ID) private platformId: object,
    private carteService: CarteService,
    private reputationService: ReputationService,
    private herosService: HerosService,
    private toaster: Toaster,
    private router: Router,
    private zone: NgZone,
  ) {}

  async ngAfterViewInit(): Promise<void> {
    // Leaflet a besoin du navigateur : rien à faire pendant le pré-rendu
    if (!isPlatformBrowser(this.platformId)) return;

    // Leaflet est publié en CommonJS : le module arrive parfois sous « default »
    const module = await import('leaflet');
    this.L = ((module as any).default ?? module) as typeof Leaflet;
    this.creerCarte();
    try {
      this.lieux = await this.carteService.getAll();
    } catch (error) {
      console.error(error);
      this.toaster.danger('Impossible de charger les lieux de la carte');
    }
    this.dessinerMarqueurs();
  }

  ngOnDestroy(): void {
    this.carte?.remove();
  }

  //#region Carte

  private creerCarte(): void {
    const L = this.L!;
    const limites: Leaflet.LatLngBoundsExpression = [
      [0, 0],
      [HAUTEUR, LARGEUR],
    ];

    // Hors de la zone d'Angular : les déplacements de carte ne relancent pas
    // la détection de changements à chaque image
    this.zone.runOutsideAngular(() => {
      this.carte = L.map(this.carteRef.nativeElement, {
        crs: L.CRS.Simple,
        minZoom: -3,
        maxZoom: 2,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        attributionControl: false,
        zoomControl: false,
        maxBounds: L.latLngBounds(limites).pad(0.15),
        maxBoundsViscosity: 0.8,
      });
      L.control.zoom({ position: 'bottomleft' }).addTo(this.carte);
      L.imageOverlay('assets/img/carte/monde.webp', limites).addTo(this.carte);
      this.carte.fitBounds(limites);
      this.carte.setMinZoom(this.carte.getZoom() - 0.5);

      // Les bandeaux suivent le zoom, comme les noms dessinés sur l'image
      this.majEchelle(this.carte.getZoom());
      this.carte.on('zoomanim', (event: Leaflet.ZoomAnimEvent) =>
        this.majEchelle(event.zoom),
      );
      this.carte.on('zoomend', () => this.majEchelle(this.carte!.getZoom()));

      this.carte.on('click', (event: Leaflet.LeafletMouseEvent) =>
        this.zone.run(() => this.surClicCarte(event)),
      );
    });
  }

  /** Bandeau de parchemin, comme les noms écrits sur la carte d'origine */
  /**
   * Échelle des bandeaux pour un niveau de zoom : un bandeau de capitale fait
   * alors à peu près la taille de celui d'Arathor dessiné sur l'image.
   */
  private majEchelle(zoom: number): void {
    const echelle = Math.pow(2, zoom - ZOOM_REFERENCE);
    this.carteRef.nativeElement.style.setProperty('--echelle', `${echelle}`);
  }

  private icone(lieu: LieuCarte, brouillon = false): Leaflet.DivIcon {
    const nom = this.echapper(lieu.nom || 'Nouveau lieu');
    return this.L!.divIcon({
      className: 'repere',
      html: `<div class="bandeau bandeau-${lieu.type}${brouillon ? ' brouillon' : ''}">
          <span class="bandeau-queue gauche"></span>
          <span class="bandeau-centre">${nom}</span>
          <span class="bandeau-queue droite"></span>
        </div>`,
      // Taille nulle : le bandeau est centré sur le point par le CSS
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }

  private echapper(texte: string): string {
    return texte.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  }

  private dessinerMarqueurs(): void {
    if (!this.carte || !this.L) return;
    this.marqueurs.forEach((m) => m.remove());
    this.marqueurs.clear();

    for (const lieu of this.lieux) {
      if (lieu.surCarte) {
        this.dessinerZone(lieu);
        continue;
      }
      const marqueur = this.L.marker([lieu.y, lieu.x], {
        icon: this.icone(lieu),
        draggable: this.modeEdition,
        title: lieu.nom,
        keyboard: true,
      }).addTo(this.carte);

      marqueur.on('click', (event) => {
        this.L!.DomEvent.stopPropagation(event);
        this.zone.run(() => this.selectionner(lieu));
      });
      marqueur.on('dragend', () =>
        this.zone.run(() => this.deplacer(lieu, marqueur.getLatLng())),
      );
      this.marqueurs.set(lieu.id, marqueur);
    }
  }

  /** Zone cliquable posée sur un nom déjà dessiné sur l'image */
  private dessinerZone(lieu: LieuCarte): void {
    const L = this.L!;
    const demiLargeur = (lieu.largeur ?? 300) / 2;
    const demiHauteur = (lieu.hauteur ?? 70) / 2;
    const zone = L.rectangle(
      [
        [lieu.y - demiHauteur, lieu.x - demiLargeur],
        [lieu.y + demiHauteur, lieu.x + demiLargeur],
      ],
      {
        className: 'zone-lieu' + (this.modeEdition ? ' edition' : ''),
        stroke: this.modeEdition,
        color: '#ffffff',
        weight: 2,
        dashArray: '6 6',
        fill: true,
        fillOpacity: 0,
        bubblingMouseEvents: false,
      },
    ).addTo(this.carte!);
    zone.bindTooltip(lieu.nom, { direction: 'top', opacity: 0.9 });
    zone.on('click', () => this.zone.run(() => this.selectionner(lieu)));
    this.marqueurs.set(lieu.id, zone);
  }

  //#endregion

  //#region Consultation

  type(code: string): TypeLieu {
    return (
      this.types.find((t) => t.code === code) ??
      this.types[this.types.length - 1]
    );
  }

  libelleRegion(code: string): string {
    return this.regions.find((r) => r.code === code)?.libelle ?? '';
  }

  selectionner(lieu: LieuCarte): void {
    this.annulerBrouillon();
    this.lieuSelectionne = lieu;
    this.chargerReputations(lieu);
  }

  private async chargerReputations(lieu: LieuCarte): Promise<void> {
    this.reputations = [];
    const cibles: Array<[string, string]> = [];
    if (this.type(lieu.type).boutique)
      cibles.push([`lieu:${lieu.id}`, lieu.nom]);
    if (lieu.region)
      cibles.push([`region:${lieu.region}`, this.libelleRegion(lieu.region)]);
    try {
      const session = (await this.herosService.getAllFromSession()).map((h) =>
        heroReputation(h),
      );
      if (!session.length) return;
      const resultats = await Promise.all(
        cibles.map(async ([cible, libelle]) => {
          const equipe = await this.reputationService.getEquipe(
            cible,
            session,
            lieu.region || undefined,
          );
          return {
            libelle,
            valeur: equipe.moyenne,
            palier: palierDe(equipe.moyenne),
            pires: equipe.pires,
            meilleurs: equipe.meilleurs,
          };
        }),
      );
      // La fiche a pu changer pendant le chargement
      if (this.lieuSelectionne === lieu) this.reputations = resultats;
    } catch {
      // Sans réputation, la fiche reste utilisable
    }
  }

  signe(n: number): string {
    return n > 0 ? `+${n}` : `${n}`;
  }

  fermer(): void {
    this.lieuSelectionne = undefined;
    this.annulerBrouillon();
  }

  ouvrirBoutique(lieu: LieuCarte): void {
    this.router.navigate(['/in-game/shop'], {
      queryParams: { ville: lieu.type, region: lieu.region || null },
    });
  }

  //#endregion

  //#region Édition

  basculerEdition(): void {
    this.modeEdition = !this.modeEdition;
    this.annulerBrouillon();
    this.dessinerMarqueurs();
  }

  private surClicCarte(event: Leaflet.LeafletMouseEvent): void {
    if (!this.modeEdition) {
      this.fermer();
      return;
    }
    // Nouveau lieu à l'endroit cliqué
    this.lieuSelectionne = undefined;
    this.brouillon = {
      id: crypto.randomUUID(),
      nom: '',
      type: 'ville-moyenne',
      region: 'commun',
      description: '',
      x: Math.round(event.latlng.lng),
      y: Math.round(event.latlng.lat),
    };
    this.afficherMarqueurBrouillon();
  }

  estNouveau(lieu: LieuCarte): boolean {
    return !this.lieux.some((l) => l.id === lieu.id);
  }

  modifier(lieu: LieuCarte): void {
    this.lieuSelectionne = undefined;
    this.brouillon = { ...lieu };
  }

  private afficherMarqueurBrouillon(): void {
    if (!this.carte || !this.L || !this.brouillon) return;
    this.marqueurBrouillon?.remove();
    this.marqueurBrouillon = this.L.marker(
      [this.brouillon.y, this.brouillon.x],
      {
        icon: this.icone(this.brouillon, true),
        interactive: false,
      },
    ).addTo(this.carte);
  }

  /** Le repère provisoire suit le nom et le type saisis */
  majBrouillon(): void {
    if (
      this.brouillon &&
      !this.lieux.some((l) => l.id === this.brouillon!.id)
    ) {
      this.afficherMarqueurBrouillon();
    }
  }

  annulerBrouillon(): void {
    this.brouillon = undefined;
    this.marqueurBrouillon?.remove();
    this.marqueurBrouillon = undefined;
  }

  async enregistrer(): Promise<void> {
    const lieu = this.brouillon;
    if (!lieu || !lieu.nom.trim()) {
      this.toaster.warning('Donne un nom au lieu');
      return;
    }
    lieu.nom = lieu.nom.trim();

    this.enregistrement = true;
    try {
      await this.carteService.enregistrer(lieu);
      this.lieux = [...this.lieux.filter((l) => l.id !== lieu.id), lieu];
      this.annulerBrouillon();
      this.dessinerMarqueurs();
      this.lieuSelectionne = lieu;
      this.toaster.success(`${lieu.nom} enregistré`, 'map-marker');
    } catch (error) {
      console.error(error);
      this.toaster.danger("L'enregistrement du lieu a échoué");
    } finally {
      this.enregistrement = false;
    }
  }

  private async deplacer(lieu: LieuCarte, position: Leaflet.LatLng) {
    const deplace = {
      ...lieu,
      x: Math.round(position.lng),
      y: Math.round(position.lat),
    };
    try {
      await this.carteService.enregistrer(deplace);
      this.lieux = this.lieux.map((l) => (l.id === lieu.id ? deplace : l));
      this.dessinerMarqueurs();
    } catch (error) {
      console.error(error);
      this.toaster.danger("Le déplacement n'a pas été enregistré");
      this.dessinerMarqueurs();
    }
  }

  async supprimer(lieu: LieuCarte): Promise<void> {
    if (!confirm(`Supprimer « ${lieu.nom} » de la carte ?`)) return;
    try {
      await this.carteService.supprimer(lieu);
      this.lieux = this.lieux.filter((l) => l.id !== lieu.id);
      this.lieuSelectionne = undefined;
      this.dessinerMarqueurs();
    } catch (error) {
      console.error(error);
      this.toaster.danger('La suppression a échoué');
    }
  }

  async recharger(): Promise<void> {
    this.carteService.resetStorage();
    this.lieux = await this.carteService.getAll();
    this.fermer();
    this.dessinerMarqueurs();
  }

  //#endregion
}
