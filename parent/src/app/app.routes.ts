import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';
import { Login } from './features/auth/login/login';
import { ForgotPassword } from './features/auth/forgot-password/forgot-password';
import { ResetPassword } from './features/auth/reset-password/reset-password';
import { authGuard } from './core/guards/auth.guard';
import { Dashboard } from './features/dashboard/dashboard';
import { ChildDetail } from './features/child-detail/child-detail';
import { ExitRequests } from './features/exit-requests/exit-requests';
import { Notifications } from './features/notifications/notifications';
import { Profile } from './features/profile/profile';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'mot-de-passe-oublie', component: ForgotPassword },
  { path: 'reinitialiser-mot-de-passe', component: ResetPassword },
  {
    path: 'app',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', component: Dashboard },
      { path: 'enfant/:id', component: ChildDetail },
      { path: 'autorisations-sortie', component: ExitRequests },
      { path: 'notifications', component: Notifications },
      { path: 'profil', component: Profile },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
