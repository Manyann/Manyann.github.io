import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  CompetenceRecap,
  competencesBarde,
} from '../../../services/creation/data/competences.data';

interface FamilleBarde {
  nom: string;
  icone: string;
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
      note: '+1 dégât par point de CHA au-dessus de 12',
    },
    { nom: 'Affaiblissement', icone: 'pi-arrow-down' },
    { nom: 'Renforcement', icone: 'pi-arrow-up' },
  ];

  getCompetencesByFamille(famille: string): CompetenceRecap[] {
    return this.competences.filter((x) => x.branche === famille);
  }
}
