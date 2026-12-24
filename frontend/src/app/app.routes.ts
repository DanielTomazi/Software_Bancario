import { Routes } from '@angular/router';
import { exigeAdmin, exigeCliente, exigeSessao, exigeVisitante } from './core/sessao.http';

export const routes: Routes = [
  {
    path: 'entrar',
    title: 'Entrar | Lastro',
    canActivate: [exigeVisitante],
    loadComponent: () => import('./pages/entrar/entrar').then((m) => m.Entrar),
  },
  {
    path: '',
    canActivate: [exigeSessao],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: 'painel', title: 'Painel | Lastro', canActivate: [exigeCliente], loadComponent: () => import('./pages/painel/painel').then((m) => m.Painel) },
      { path: 'extrato', title: 'Extrato | Lastro', canActivate: [exigeCliente], loadComponent: () => import('./pages/extrato/extrato').then((m) => m.Extrato) },
      { path: 'transferir', title: 'Transferir | Lastro', canActivate: [exigeCliente], loadComponent: () => import('./pages/transferir/transferir').then((m) => m.Transferir) },
      { path: 'contas', title: 'Contas | Lastro', canActivate: [exigeCliente], loadComponent: () => import('./pages/contas/contas').then((m) => m.Contas) },
      { path: 'perfil', title: 'Perfil | Lastro', loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil) },
      { path: 'admin', title: 'Administração | Lastro', canActivate: [exigeAdmin], loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin) },
      { path: '', pathMatch: 'full', redirectTo: 'painel' },
    ],
  },
  { path: '**', redirectTo: '' },
];
