import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const isGatewayRequest = req.url.startsWith('http://localhost:8888');
  const isPublic = req.url.includes('/public/');
  const token = authService.currentProfile?.accessToken;

  let authReq = req;
  if (isGatewayRequest && !isPublic && token) {
    authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isGatewayRequest && !isPublic && error.status === 401 && authService.currentProfile?.refreshToken) {
        return authService.refreshSession().pipe(
          switchMap((tokens) => {
            const retried = req.clone({
              setHeaders: { Authorization: `Bearer ${tokens.access_token}` }
            });
            return next(retried);
          }),
          catchError((refreshErr) => {
            authService.logout();
            return throwError(() => refreshErr);
          })
        );
      }
      return throwError(() => error);
    })
  );
};
