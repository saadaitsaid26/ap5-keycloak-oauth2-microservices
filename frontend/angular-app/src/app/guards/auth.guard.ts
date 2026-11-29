import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isAuthenticated) {
    return true;
  }
  auth.login();
  return false;
};

export const roleGuard = (requiredRoles: string[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const allowed = requiredRoles.some((r) => auth.hasRole(r));
  if (!allowed) {
    router.navigateByUrl('/profile');
  }
  return allowed;
};
