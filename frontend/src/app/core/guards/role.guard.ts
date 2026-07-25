import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Role } from '../models';

export const roleGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ensureReady();

  const user = auth.currentUser();
  const requiredRole = route.data['role'] as Role | undefined;

  if (!user) {
    return router.createUrlTree(['/login']);
  }
  if (requiredRole && user.role !== requiredRole) {
    return router.createUrlTree([user.role === 'enseignant' ? '/enseignant' : '/educateur']);
  }
  return true;
};
