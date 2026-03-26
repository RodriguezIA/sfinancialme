import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface FixedExpense {
  id: number;
  name: string;
  amount: number;
  frequency: 'monthly' | 'biweekly' | 'weekly';
  dueDay?: number;
  active: boolean;
}

export interface FixedExpenseSummary {
  total: number;
  count: number;
}

@Injectable({ providedIn: 'root' })
export class FixedExpensesService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/fixed-expenses`;

  getAll() {
    return this.http.get<FixedExpense[]>(this.base);
  }

  getSummary() {
    return this.http.get<FixedExpenseSummary>(`${this.base}/summary`);
  }

  create(data: Partial<FixedExpense>) {
    return this.http.post<FixedExpense>(this.base, data);
  }

  update(id: number, data: Partial<FixedExpense>) {
    return this.http.patch<FixedExpense>(`${this.base}/${id}`, data);
  }

  delete(id: number) {
    return this.http.delete(`${this.base}/${id}`);
  }
}
