import { MessageService } from "primeng/api";
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Toaster{
    constructor(
        private messageService: MessageService,
      ){}

    public  info(
        summary : string,
        icon : string = '',
        lifeInSeconde:number = 3) : void
    {
        this.common(summary,'info',icon,lifeInSeconde);
    }

    public success(
        summary : string,
        icon : string = '',
        lifeInSeconde:number = 3) : void
    {
        this.common(summary,'success',icon,lifeInSeconde);
    }

    public warning(
        summary : string,
        icon : string = '',
        lifeInSeconde:number = 3) : void
    {
        // PrimeNG attend 'warn' (et non 'warning') pour appliquer le style
        this.common(summary,'warn',icon,lifeInSeconde);
    }

    public danger(
        summary : string,
        icon : string = '',
        lifeInSeconde:number = 3) : void
    {
        // PrimeNG attend 'error' (et non 'danger') pour appliquer le style
        this.common(summary,'error',icon,lifeInSeconde);
    }

    private common(
        summary : string,
        severity : string,
        icon : string,
        lifeInSeconde:number = 3){
        this.messageService.add({
            severity:severity,
            // sans icône demandée, on laisse PrimeNG afficher celle par défaut
            icon: icon ? `pi pi-${icon}` : undefined,
            closable:true,
            summary:summary,
            life:lifeInSeconde*1000
        });
    }
}