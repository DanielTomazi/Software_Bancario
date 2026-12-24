import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { tap } from 'rxjs';
import { SessaoService } from './sessao.service';

export const sessaoInterceptor: HttpInterceptorFn = (req, next) => {
  // O login não depende de sessão, e a sessão depende da API: ler só quando for preciso evita o ciclo.
  if (req.url.endsWith('/auth/login')) {
    return next(req);
  }
  const sessao = inject(SessaoService);
  const token = sessao.token();
  const requisicao = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(requisicao).pipe(
    tap({
      error: (erro: HttpErrorResponse) => {
        if (erro.status === 401 && sessao.autenticado()) {
          sessao.sair();
        }
      },
    }),
  );
};

export const exigeSessao: CanActivateFn = () =>
  inject(SessaoService).autenticado() || inject(Router).parseUrl('/entrar');

export const exigeVisitante: CanActivateFn = () => {
  const sessao = inject(SessaoService);
  return !sessao.autenticado() || inject(Router).parseUrl(sessao.inicio());
};

export const exigeAdmin: CanActivateFn = () =>
  inject(SessaoService).admin() || inject(Router).parseUrl('/painel');

export const exigeCliente: CanActivateFn = () =>
  !inject(SessaoService).admin() || inject(Router).parseUrl('/admin');
