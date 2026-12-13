import { ApplicationConfig, provideBrowserGlobalErrorListeners, inject, provideAppInitializer } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { authInterceptor } from './auth/auth-interceptor';
import { AuthService } from './auth/auth.service';
import { provideFirebaseAuth } from './auth/firebase-auth-gateway';
import { routes } from './app.routes';
import { skipSamePageTransition } from './layout/view-transitions';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(),
      withViewTransitions({ onViewTransitionCreated: skipSamePageTransition })),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideFirebaseAuth(),
    // Crea l'AuthService en arrencar: escolta Firebase i sincronitza el perfil des del primer moment.
    provideAppInitializer(() => void inject(AuthService)),
  ],
};
