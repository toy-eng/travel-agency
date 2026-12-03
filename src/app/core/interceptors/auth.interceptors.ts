import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Cookie-based auth requires credentials on both the login response and
  // every authenticated follow-up request.
  const apiReq = req.clone({
    url: req.url.startsWith('http') ? req.url : `${environment.apiUrl}/${req.url}`,
    withCredentials: true,
  });

  return next(apiReq);
};
