import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import {Card} from '../../model/card';
import { CardListComponent } from "../../common/card-list/card-list.component";

@Component({
  selector: 'app-autre',
  standalone: true,
  imports: [RouterOutlet, CommonModule, CardListComponent],
  templateUrl: './autre.component.html',
  styleUrl: './autre.component.css'
})
export class AutreComponent {
  title = 'nhbk';
  cards: Array<Card>;

  constructor(private router:Router){
    this.cards = this.buildCardList();
  }

  
  public openUrl(url:string):void{
    if(url.indexOf("pdf") != -1){
    window.open(url,'_blank')
    }
    else{
      this.router.navigate([url]);
    }
  }
  
private buildCardList():Array<Card>{
  const list : Array<Card> = [
    {
      image:"assets/img/card/autre/bienfait.webp",
      titre:"Bienfait",
      url:"assets/img/pdfs/autre/Bienfais.pdf"
    },
    {
      image:"assets/img/card/autre/calamite.webp",
      titre:"Calamité",
      url:"assets/img/pdfs/autre/Calamites.pdf"
    },
    {
      image:"assets/img/card/autre/mutation.webp",
      titre:"Mutation",
      url:"assets/img/pdfs/autre/tableau-mutations-naheulbeuk-jdr.pdf"
    },
    {
      image:"assets/img/card/autre/sort-entropique.webp",
      titre:"Sort entropique",
      url:"assets/img/pdfs/autre/entropiques.pdf"
    },
    {
      image:"assets/img/card/autre/familier.webp",
      titre:"Familier",
      url:"assets/img/pdfs/autre/familier.pdf"
    },
    {
      image:"assets/img/pdfs/autre/carte_monde.jpg",
      titre:"Carte du monde",
      url:"assets/img/pdfs/autre/carte_monde.jpg"
    },
    {
      image:"assets/img/pdfs/autre/carte_octavalis.jpg",
      titre:"Carte Octavalis",
      url:"assets/img/pdfs/autre/carte_octavalis.jpg"
    },
    {
      image:"assets/img/card/autre/meteo.webp",
      titre:"Météo",
      url:"assets/img/pdfs/autre/meteo.pdf"
    },
  ]

  return list;
}
}
