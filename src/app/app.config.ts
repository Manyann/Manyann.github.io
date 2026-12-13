import { ApplicationConfig } from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { NhbkTitleStrategy } from './title.strategy';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { routes } from './app.routes';
import { environment } from '../environments/environments';
import { provideClientHydration } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    { provide: TitleStrategy, useClass: NhbkTitleStrategy },
    provideClientHydration(),
    provideAnimations(),
    provideHttpClient(), // ← AJOUTER CECI
    provideFirebaseApp(() => initializeApp(environment.firebase)), // doit venir AVANT
    provideFirestore(() => getFirestore()),
    MessageService                    
  ]
};
