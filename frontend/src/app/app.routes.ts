import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';
import { Login } from './features/auth/login/login';
import { ForgotPassword } from './features/auth/forgot-password/forgot-password';
import { ResetPassword } from './features/auth/reset-password/reset-password';
import { roleGuard } from './core/guards/role.guard';
import { ClassSelection } from './features/enseignant/class-selection/class-selection';
import { RollCall } from './features/enseignant/roll-call/roll-call';
import { ClassHistory } from './features/enseignant/class-history/class-history';
import { Dashboard } from './features/educateur/dashboard/dashboard';
import { StudentsList } from './features/educateur/students/students-list';
import { StudentDetail } from './features/educateur/students/student-detail';
import { ClassesList } from './features/educateur/classes/classes-list';
import { ParentAccounts } from './features/educateur/parent-accounts/parent-accounts';
import { StaffAccounts } from './features/educateur/staff-accounts/staff-accounts';
import { Justifications } from './features/educateur/justifications/justifications';
import { ExitAuthorizations } from './features/educateur/exit-authorizations/exit-authorizations';
import { Reports } from './features/educateur/reports/reports';
import { Settings } from './features/educateur/settings/settings';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'mot-de-passe-oublie', component: ForgotPassword },
  { path: 'reinitialiser-mot-de-passe', component: ResetPassword },
  {
    path: 'enseignant',
    component: Shell,
    canActivate: [roleGuard],
    data: { role: 'enseignant' },
    children: [
      { path: '', component: ClassSelection },
      { path: 'appel/:slotId', component: RollCall },
      { path: 'historique', component: ClassHistory },
    ],
  },
  {
    path: 'educateur',
    component: Shell,
    canActivate: [roleGuard],
    data: { role: 'educateur' },
    children: [
      { path: '', component: Dashboard },
      { path: 'eleves', component: StudentsList },
      { path: 'eleves/:id', component: StudentDetail },
      { path: 'classes', component: ClassesList },
      { path: 'comptes-parents', component: ParentAccounts },
      { path: 'comptes-enseignants', component: StaffAccounts },
      { path: 'justificatifs', component: Justifications },
      { path: 'autorisations-sortie', component: ExitAuthorizations },
      { path: 'rapports', component: Reports },
      { path: 'parametres', component: Settings },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
