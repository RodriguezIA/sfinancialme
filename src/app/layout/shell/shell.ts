import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  readonly nav = [
    { path: '/dashboard', label: 'Dashboard', icon: 'grid' },
    { path: '/accounts', label: 'Cuentas', icon: 'wallet' },
    { path: '/income', label: 'Ingresos', icon: 'trending-up' },
    { path: '/fixed-expenses', label: 'Gastos fijos', icon: 'repeat' },
    { path: '/debts', label: 'Deudas', icon: 'credit-card' },
    { path: '/transactions', label: 'Transacciones', icon: 'list' },
  ];
}
