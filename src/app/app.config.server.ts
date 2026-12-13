import {
  mergeApplicationConfig,
  ApplicationConfig,
  APP_INITIALIZER,
} from '@angular/core';
import { provideServerRendering } from '@angular/platform-server';
import { Firestore, disableNetwork } from '@angular/fire/firestore';
import { appConfig } from './app.config';

/**
 * Pendant le prerendering (ng build), on coupe le réseau Firestore :
 * les pages sont générées sans données et le navigateur les charge
 * ensuite normalement. Sans ça, le build interrogerait la base et
 * figerait des données périmées dans le HTML statique.
 */
function disableFirestoreNetwork(firestore: Firestore) {
  return () => disableNetwork(firestore);
}

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(),
    {
      provide: APP_INITIALIZER,
      useFactory: disableFirestoreNetwork,
      deps: [Firestore],
      multi: true,
    },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
