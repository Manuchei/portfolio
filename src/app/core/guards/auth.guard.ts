import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  // La comprobación de sesión se realiza en el navegador.
  // En SSR mostramos la página de acceso.
  if (!isPlatformBrowser(platformId)) {
    return router.createUrlTree(['/acceso']);
  }

  return auth.obtenerSesion().pipe(
    map(() => true),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 || error.status === 403) {
        return of(router.createUrlTree(['/acceso']));
      }

      return throwError(() => error);
    }),
  );
};
