import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);

  const auth = inject(AuthService);
  const customer = auth.currentUser();
  return next(request.clone({ withCredentials: true })).pipe(
    tap({
      error: (error: HttpErrorResponse) => {
        // A late response from an earlier session must not sign out a new customer.
        if (error.status === 401 && auth.currentUser() === customer) {
          auth.setCustomer(null);
        }
      },
    }),
  );
};
