import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Card } from '../model/card';
import { CardListComponent } from '../common/card-list/card-list.component';
@Component({
  selector: 'app-documentation',
  templateUrl: './documentation.component.html',
  styleUrl: './documentation.component.css',
  imports:[CommonModule,CardListComponent],
  standalone:true
})
export class DocumentationComponent {
  title = 'nhbk';
  cards: Array<Card>;

  constructor(
    private router: Router){
    this.cards = this.buildCardList();
  }
  
public goToPage(url:string){
    this.router.navigate(["/documentation",url]);
}

private buildCardList():Array<Card>{
  const list : Array<Card> = [
    {
      image:"assets/img/card/hero.webp",
      titre:"Héros",
      url:"heros"
    },
    {
      image:"assets/img/card/bestiaire.webp",
      titre:"Bestiaire",
      url:"bestiaires"
    },
    {
      image:"assets/img/card/equipement.webp",
      titre:"Équipement",
      url:"equipements"
    },
    {
      image:"assets/img/card/aide.webp",
      titre:"Autres",
      url:"autres"
    },
  ]

  return list;
}

}