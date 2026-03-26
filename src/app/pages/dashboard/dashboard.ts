import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  OnInit,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AccountsService } from '../../core/services/accounts.service';
import { DebtsService } from '../../core/services/debts.service';
import { FixedExpensesService } from '../../core/services/fixed-expenses.service';
import { IncomeService } from '../../core/services/income.service';
import { TransactionsService, Transaction } from '../../core/services/transactions.service';

interface Summary {
  balance: number;
  debt: number;
  fixedExpenses: number;
  income: number;
  transactions: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private accounts = inject(AccountsService);
  private debts = inject(DebtsService);
  private fixedExp = inject(FixedExpensesService);
  private income = inject(IncomeService);
  private transactions = inject(TransactionsService);

  summary = signal<Summary | null>(null);
  recentTx = signal<Transaction[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    const now = new Date();
    forkJoin({
      balance: this.accounts.getSummary(),
      debt: this.debts.getSummary(),
      fixed: this.fixedExp.getSummary(),
      inc: this.income.getSummary(),
      txSummary: this.transactions.getSummary(now.getFullYear(), now.getMonth() + 1),
      txAll: this.transactions.getAll(),
    }).subscribe({
      next: (r) => {
        this.summary.set({
          balance: r.balance.total,
          debt: r.debt.total,
          fixedExpenses: r.fixed.total,
          income: r.inc.total,
          transactions: r.txSummary.total,
        });
        this.recentTx.set(
          [...r.txAll]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
  }
}
