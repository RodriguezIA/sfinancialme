import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Account {
  id: number;
  name: string;
  type: 'bank' | 'digital' | 'crypto' | 'voucher';
  balance: number;
  currency?: string;
}

export interface AccountSummary {
  total: number;
  count: number;
}

@Injectable({ providedIn: 'root' })
export class AccountsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/accounts`;

  getAll() {
    return this.http.get<Account[]>(this.base);
  }

  getSummary() {
    return this.http.get<AccountSummary>(`${this.base}/summary`);
  }

  getById(id: number) {
    return this.http.get<Account>(`${this.base}/${id}`);
  }

  create(data: Partial<Account>) {
    return this.http.post<Account>(this.base, data);
  }

  update(id: number, data: Partial<Account>) {
    return this.http.patch<Account>(`${this.base}/${id}`, data);
  }

  delete(id: number) {
    return this.http.delete(`${this.base}/${id}`);
  }
}
