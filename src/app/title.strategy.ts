import { Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Ajoute le nom du site à chaque titre de route :
 * « Combat » devient « Combat · Nhbk » dans l'onglet du navigateur.
 */
@Injectable({ providedIn: 'root' })
export class NhbkTitleStrategy extends TitleStrategy {
  constructor(private readonly title: Title) {
    super();
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const titre = this.buildTitle(snapshot);
    this.title.setTitle(titre ? `${titre} · Nhbk` : 'Nhbk');
  }
}
