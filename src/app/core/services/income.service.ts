import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Income {
  id: number;
  name: string;
  type: 'salary' | 'voucher' | 'other';
  amount: number;
  frequency: 'monthly' | 'biweekly';
  active: boolean;
}

export interface IncomeSummary {
  total: number;
  count: number;
}

@Injectable({ providedIn: 'root' })
export class IncomeService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/income`;

  getAll() {
    return this.http.get<Income[]>(this.base);
  }

  getSummary() {
    return this.http.get<IncomeSummary>(`${this.base}/summary`);
  }

  create(data: Partial<Income>) {
    return this.http.post<Income>(this.base, data);
  }

  update(id: number, data: Partial<Income>) {
    return this.http.patch<Income>(`${this.base}/${id}`, data);
  }

  delete(id: number) {
    return this.http.delete(`${this.base}/${id}`);
  }
}
