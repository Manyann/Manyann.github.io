import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Prix affiché en boutique : promotion du jour et réputation de l'équipe.
 * Les deux pourcentages s'additionnent sur le prix de base
 * (ex. promotion −10 % et Méfiant +10 % : prix de base) et s'affichent
 * en un seul badge, avec un drapeau quand la réputation compte.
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
    // Le prix reçu contient déjà la promotion : on repart du prix de base
    const prix = reputation
      ? (value * (100 + promotion + reputation)) / (100 + promotion)
      : value;

    // Un seul badge : la variation totale, le détail au survol
    const total = promotion + reputation;
    const signe = (n: number) => (n > 0 ? `+${n}` : `${n}`);
    const details = [
      promotion ? `Promotion ${signe(promotion)} %` : '',
      reputation ? `Réputation ${palier} ${signe(reputation)} %` : '',
    ].filter(Boolean);

    let badge = '';
    if (details.length) {
      const classe =
        total <= -20
          ? 'price-sale-strong'
          : total < 0
            ? 'price-sale'
            : total >= 20
              ? 'price-up-strong'
              : total > 0
                ? 'price-up'
                : 'price-neutre';
      const drapeau = reputation ? '<i class="pi pi-flag"></i>' : '';
      badge = `<span class="shop-price-badge ${classe}" title="${details.join(' · ')}">${drapeau}${total ? signe(total) + '%' : '±0%'}</span>`;
    }

    return this.sanitizer.bypassSecurityTrustHtml(`
      <span class="shop-price-cell">
        <span class="shop-price">${Math.max(0, Math.floor(prix))}</span>
        ${badge}
      </span>
    `);
  }
}
