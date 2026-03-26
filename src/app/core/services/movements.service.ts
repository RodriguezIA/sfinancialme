import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type MovementType = 'deposit' | 'withdrawal' | 'transfer';

export interface AccountMovement {
  id: number;
  type: MovementType;
  amount: number;
  accountId: number;
  toAccountId: number | null;
  description: string | null;
  incomeSourceId: number | null;
  date: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class MovementsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/movements`;

  deposit(accountId: number, amount: number, description?: string, incomeSourceId?: number, date?: string) {
    return this.http.post<AccountMovement>(`${this.base}/deposit/${accountId}`, {
      amount,
      description,
      incomeSourceId,
      date,
    });
  }

  withdraw(accountId: number, amount: number, description?: string, date?: string) {
    return this.http.post<AccountMovement>(`${this.base}/withdraw/${accountId}`, {
      amount,
      description,
      date,
    });
  }

  transfer(fromAccountId: number, toAccountId: number, amount: number, description?: string, date?: string) {
    return this.http.post<AccountMovement>(`${this.base}/transfer`, {
      fromAccountId,
      toAccountId,
      amount,
      description,
      date,
    });
  }

  getAll(accountId?: number) {
    if (accountId) {
      return this.http.get<AccountMovement[]>(this.base, { params: { accountId: String(accountId) } });
    }
    return this.http.get<AccountMovement[]>(this.base);
  }
}
