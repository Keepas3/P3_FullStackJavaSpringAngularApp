import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AccountService } from '../services/account.service';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AccountService).getAccount().pipe(
    map(() => true),
    catchError(error => of(new RedirectCommand(router.createUrlTree(['/login']), {
      info: { sessionCheckFailed: error.status !== 401 },
    }))),
  );
};
