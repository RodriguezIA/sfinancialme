import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import type { Account } from './accounts.service';
import type { Debt } from './debts.service';
import type { FixedExpense } from './fixed-expenses.service';
import type { Income } from './income.service';
import type { Transaction } from './transactions.service';

export interface DailyReport {
  generatedAt: string;
  date: string;
  data: {
    accounts: Account[];
    totalBalance: number;
    incomes: Income[];
    monthlyIncome: number;
    expenses: FixedExpense[];
    monthlyExpenses: number;
    debts: Debt[];
    totalDebt: number;
    txMonth: Transaction[];
    txToday: Transaction[];
    spentThisMonth: number;
    spentToday: number;
    disponible: number;
  };
  analysis: string;
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/reports`;

  getDaily() {
    return this.http.get<DailyReport>(`${this.base}/daily`);
  }
}
