import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  CompetenceRecap,
  competencesBarde,
} from '../../../services/creation/data/competences.data';

interface FamilleBarde {
  nom: string;
  icone: string;
  /** Classe CSS qui donne la nuance de la famille */
  theme: string;
  note?: string;
}

@Component({
  selector: 'app-competences-barde',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './barde.component.html',
  styleUrls: ['./barde.component.css', '../../../assets/css/competence.css'],
})
export class BardeComponent {
  public competences = competencesBarde();

  familles: FamilleBarde[] = [
    {
      nom: 'Dégâts',
      icone: 'pi-bolt',
      theme: 'famille-degats',
      note: '+1 dégât par point de CHA au-dessus de 12',
    },
    {
      nom: 'Affaiblissement',
      icone: 'pi-arrow-down',
      theme: 'famille-affaiblissement',
    },
    { nom: 'Renforcement', icone: 'pi-arrow-up', theme: 'famille-renforcement' },
  ];

  getCompetencesByFamille(famille: string): CompetenceRecap[] {
    return this.competences.filter((x) => x.branche === famille);
  }
}
