import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Role, SessionService } from './session.service';

export const roleGuard =
  (...allowed: Role[]): CanActivateFn =>
  () => {
  const session = inject(SessionService);
  const role = session.role();
  const home = session.home();
  return role && allowed.includes(role)
    ? true
    : inject(Router).parseUrl(home ?? '/login');
  };
