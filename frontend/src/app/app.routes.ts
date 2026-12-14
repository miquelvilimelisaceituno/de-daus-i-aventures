import { Routes } from '@angular/router';
import { authGuard } from './auth/auth-guard';
import { guestGuard } from './auth/guest-guard';
import { campaignMemberGuard } from './campaigns/campaign-member-guard';
import { masterGuard } from './campaigns/master-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'campanyes', pathMatch: 'full' },
  // Només per a qui no ha iniciat sessió
  {
    path: 'login',
    loadComponent: () => import('./auth/login-page/login-page').then((m) => m.LoginPage),
    canActivate: [guestGuard],
    data: { capcalera: false }, // el logo gran ja és a la pàgina (D64)
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register-page/register-page').then((m) => m.RegisterPage),
    canActivate: [guestGuard],
    data: { capcalera: false }, // el logo gran ja és a la pàgina (D64)
  },
  // Privades
  { 
    path: 'campanyes',
    loadComponent: () => import('./campaigns/campaigns-page/campaigns-page').then((m) => m.CampaignsPage),
    canActivate: [authGuard], 
  },
  {
    path: 'perfil',
    loadComponent: () => import('./auth/profile-page/profile-page').then((m) => m.ProfilePage),
    canActivate: [authGuard],
  },
  // Dins d'una campanya (només membres actius). 
  {
    path: 'c/:id',
    canActivate: [authGuard, campaignMemberGuard],
    loadComponent: () => import('./campaigns/campaign-shell/campaign-shell').then((m) => m.CampaignShell),
    children: [
      {
        path: '',
        loadComponent: () => import('./campaigns/campaign-home/campaign-home').then((m) => m.CampaignHome),
      },
      // Compendi (F3). «nova» va abans de «:entityId»: si no, es prendria per un id.
      {
        path: 'compendi',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./compendium/compendium-page/compendium-page').then((m) => m.CompendiumPage),
          },
          {
            path: 'nova',
            loadComponent: () =>
              import('./compendium/entity-form-page/entity-form-page').then((m) => m.EntityFormPage),
            canActivate: [masterGuard],
          },
          {
            path: ':entityId',
            loadComponent: () => import('./compendium/entity-page/entity-page').then((m) => m.EntityPage),
          },
          {
            path: ':entityId/editar',
            loadComponent: () =>
              import('./compendium/entity-form-page/entity-form-page').then((m) => m.EntityFormPage),
            canActivate: [masterGuard],
          },
        ],
      },
            // Diari (F2). «nova» va abans de «:sessionId»: si no, es prendria per un id.
      {
        path: 'diari',
        children: [
          {
            path: '',
            loadComponent: () => import('./diary/diary-page/diary-page').then((m) => m.DiaryPage),
          },
          {
            path: 'nova',
            loadComponent: () =>
              import('./diary/session-form-page/session-form-page').then((m) => m.SessionFormPage),
            canActivate: [masterGuard],
          },
          {
            path: ':sessionId',
            loadComponent: () => import('./diary/session-page/session-page').then((m) => m.SessionPage),
          },
          {
            path: ':sessionId/editar',
            loadComponent: () =>
              import('./diary/session-form-page/session-form-page').then((m) => m.SessionFormPage),
            canActivate: [masterGuard],
          },
        ],
      },
      // Encontres (F2): la llista amb filtres i un sol formulari per crear-los i editar-los.
      {
        path: 'encontres',
        children: [
          {
            path: '',
            loadComponent: () => import('./diary/encounters-page/encounters-page').then((m) => m.EncountersPage),
          },
          {
            path: 'nou',
            loadComponent: () =>
              import('./diary/encounter-form-page/encounter-form-page').then((m) => m.EncounterFormPage),
            canActivate: [masterGuard],
          },
          {
            path: ':encounterId/editar',
            loadComponent: () =>
              import('./diary/encounter-form-page/encounter-form-page').then((m) => m.EncounterFormPage),
            canActivate: [masterGuard],
          },
          // Un encontre sol (prova final, 14/12): «nou» i «:encounterId/editar» ja han passat abans.
          {
            path: ':encounterId',
            loadComponent: () => import('./diary/encounter-page/encounter-page').then((m) => m.EncounterPage),
          },
        ],
      },
      {
        path: 'calendari',
        loadComponent: () => import('./calendar/calendar-page/calendar-page').then((m) => m.CalendarPage),
      },
      {
        path: 'mapa',
        loadComponent: () => import('./map/map-page/map-page').then((m) => m.MapPage),
      },
      // Estadístiques (F8): Chart.js es carrega amb la pàgina.
      {
        path: 'estadistiques',
        loadComponent: () => import('./stats/stats-page/stats-page').then((m) => m.StatsPage),
      },
      // Idees de la IA (F7): només el màster. S'hi arriba amb la bombolla ✦.
      {
        path: 'idees',
        loadComponent: () => import('./ideas/ideas-page/ideas-page').then((m) => m.IdeasPage),
        canActivate: [masterGuard],
      },
      {
        path: 'config',
        loadComponent: () => import('./campaigns/campaign-config/campaign-config').then((m) => m.CampaignConfig),
        canActivate: [masterGuard],
      },
    ],
  },
];