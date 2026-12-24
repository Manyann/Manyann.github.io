import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Prix affiché en boutique : promotion du jour et réputation de l'équipe.
 * Les deux pourcentages s'additionnent sur le prix de base
 * (ex. promotion −10 % et Méfiant +10 % : prix de base).
 */
@Pipe({
  name: 'promotion',
  standalone: true,
})
export class PromotionPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(
    value: number,
    promotion: number,
    reputation: number = 0,
    palier: string = '',
  ): SafeHtml {
    if (value === 0) {
      return '';
    }
    let badge = '';

    if (promotion === -20) {
      badge = `<span class="shop-price-badge price-sale-strong">-20%</span>`;
    } else if (promotion === -10) {
      badge = `<span class="shop-price-badge price-sale">-10%</span>`;
    } else if (promotion === 10) {
      badge = `<span class="shop-price-badge price-up">+10%</span>`;
    } else if (promotion === 20) {
      badge = `<span class="shop-price-badge price-up-strong">+20%</span>`;
    }

    // Le prix reçu contient déjà la promotion : on repart du prix de base
    let prix = value;
    if (reputation) {
      prix = (value * (100 + promotion + reputation)) / (100 + promotion);
      const classe = reputation < 0 ? 'price-sale' : 'price-up';
      const signe = reputation > 0 ? '+' : '';
      badge += `<span class="shop-price-badge price-reputation ${classe}" title="Réputation : ${palier}">
        <i class="pi pi-flag"></i>${signe}${reputation}%
      </span>`;
    }

    return this.sanitizer.bypassSecurityTrustHtml(`
      <span class="shop-price-cell">
        <span class="shop-price">${Math.max(0, Math.floor(prix))}</span>
        ${badge}
      </span>
    `);
  }
}
