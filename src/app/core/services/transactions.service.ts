import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Transaction {
  id: number;
  description: string;
  amount: number;
  date: string;
  category?: string;
  accountId?: number;
}

export interface TransactionSummary {
  total: number;
  count: number;
  month: number;
  year: number;
}

@Injectable({ providedIn: 'root' })
export class TransactionsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/transactions`;

  getAll() {
    return this.http.get<Transaction[]>(this.base);
  }

  getByRange(from: string, to: string) {
    return this.http.get<Transaction[]>(this.base, { params: { from, to } });
  }

  getByYear(year: number) {
    return this.http.get<Transaction[]>(`${this.base}/by-year`, { params: { year } });
  }

  getSummary(year: number, month: number) {
    return this.http.get<TransactionSummary>(`${this.base}/summary`, {
      params: { year, month },
    });
  }

  create(data: Partial<Transaction>) {
    return this.http.post<Transaction>(this.base, data);
  }

  update(id: number, data: Partial<Transaction>) {
    return this.http.patch<Transaction>(`${this.base}/${id}`, data);
  }

  delete(id: number) {
    return this.http.delete(`${this.base}/${id}`);
  }
}
