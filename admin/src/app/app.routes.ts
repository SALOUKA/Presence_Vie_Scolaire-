import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';
import { Login } from './features/auth/login/login';
import { authGuard } from './core/guards/auth.guard';
import { SchoolsList } from './features/schools/schools-list';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  {
    path: 'app',
    component: Shell,
    canActivate: [authGuard],
    children: [{ path: '', component: SchoolsList }],
  },
  { path: '**', redirectTo: 'login' },
];
