import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Debt {
  id: number;
  name: string;
  type: 'credit_card' | 'loan' | 'installment';
  totalAmount: number;
  remainingAmount: number;
  paymentFrequency: 'monthly' | 'biweekly';
  paymentAmount: number;
  dueDay?: number;
}

export interface DebtSummary {
  total: number;
  count: number;
}

@Injectable({ providedIn: 'root' })
export class DebtsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/debts`;

  getAll() {
    return this.http.get<Debt[]>(this.base);
  }

  getSummary() {
    return this.http.get<DebtSummary>(`${this.base}/summary`);
  }

  getById(id: number) {
    return this.http.get<Debt>(`${this.base}/${id}`);
  }

  create(data: Partial<Debt>) {
    return this.http.post<Debt>(this.base, data);
  }

  update(id: number, data: Partial<Debt>) {
    return this.http.patch<Debt>(`${this.base}/${id}`, data);
  }

  delete(id: number) {
    return this.http.delete(`${this.base}/${id}`);
  }
}
