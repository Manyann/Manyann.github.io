import { Component } from '@angular/core';
import { Card } from '../../model/card';
import { CommonModule } from '@angular/common';
import { CardListComponent } from '../../common/card-list/card-list.component';

@Component({
  selector: 'app-bestiaire',
  templateUrl: './bestiaire.component.html',
  styleUrl: './bestiaire.component.css',
  standalone: true,
  imports: [CommonModule, CardListComponent],
})
export class BestiaireComponent {
  title = 'nhbk';
  cards: Array<Card>;

  constructor() {
    this.cards = this.buildCardList();
  }

  public openPdf(url: string): void {
    window.open(url, '_blank');
  }

  private buildCardList(): Array<Card> {
    const list: Array<Card> = [
      {
        image: 'assets/img/card/bestiaire/desert.webp',
        titre: 'Désert',
        url: 'assets/img/pdfs/bestiaire/rencontre-desert.PNG',
      },
      {
        image: 'assets/img/card/bestiaire/est.webp',
        titre: 'Est',
        url: 'assets/img/pdfs/bestiaire/est.PNG',
      },
      {
        image: 'assets/img/card/bestiaire/foret1.webp',
        titre: 'Forêt',
        url: 'assets/img/pdfs/bestiaire/rencontre-foret.PNG',
      },
      {
        image: 'assets/img/card/bestiaire/jungle.webp',
        titre: 'Jungle',
        url: 'assets/img/pdfs/bestiaire/rencontre-jungle.PNG',
      },
      {
        image: 'assets/img/card/bestiaire/mer.webp',
        titre: 'Mer',
        url: 'assets/img/pdfs/bestiaire/rencontre-mer.PNG',
      },
      {
        image: 'assets/img/card/bestiaire/montagne.webp',
        titre: 'Montagne',
        url: 'assets/img/pdfs/bestiaire/rencontre-montagne.PNG',
      },
      {
        image: 'assets/img/card/bestiaire/terre-sauvage.webp',
        titre: 'Terre Sauvage',
        url: 'assets/img/pdfs/bestiaire/rencontre-plaine.PNG',
      },
      {
        image: 'assets/img/card/bestiaire/souterrain.webp',
        titre: 'Sous terre',
        url: 'assets/img/pdfs/bestiaire/rencontre-sousterrain.png',
      },
    ];

    return list;
  }
}
