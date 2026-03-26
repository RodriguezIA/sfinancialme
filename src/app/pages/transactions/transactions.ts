import { ChangeDetectionStrategy, Component, inject, signal, OnInit, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { TransactionsService, Transaction } from '../../core/services/transactions.service';
import { AccountsService, Account } from '../../core/services/accounts.service';

@Component({
  selector: 'app-transactions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DatePipe],
  templateUrl: './transactions.html',
  styleUrl: './transactions.scss',
})
export class Transactions implements OnInit {
  private svc    = inject(TransactionsService);
  private accSvc = inject(AccountsService);

  items    = signal<Transaction[]>([]);
  accounts = signal<Account[]>([]);
  loading  = signal(true);
  showModal = signal(false);
  editing  = signal<Transaction | null>(null);

  year  = signal(new Date().getFullYear());
  month = signal(new Date().getMonth() + 1);

  periodLabel = computed(() => {
    const d = new Date(this.year(), this.month() - 1, 1);
    return d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  });

  form: Partial<Transaction> = {};

  readonly categories = [
    'Comida', 'Transporte', 'Salud', 'Entretenimiento',
    'Ropa', 'Hogar', 'Educación', 'Otro',
  ];

  ngOnInit(): void { this.load(); }

  private dateRange() {
    const y = this.year(), m = this.month();
    const pad = (n: number) => String(n).padStart(2, '0');
    const from = `${y}-${pad(m)}-01`;
    const to   = `${y}-${pad(m)}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
    return { from, to };
  }

  load(): void {
    this.loading.set(true);
    const { from, to } = this.dateRange();
    forkJoin({
      txs:      this.svc.getByRange(from, to),
      accounts: this.accSvc.getAll(),
    }).subscribe({
      next: ({ txs, accounts }) => {
        this.items.set(txs);
        this.accounts.set(accounts);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  prevMonth(): void {
    if (this.month() === 1) { this.month.set(12); this.year.update(y => y - 1); }
    else { this.month.update(m => m - 1); }
    this.load();
  }

  nextMonth(): void {
    const now = new Date();
    if (this.year() === now.getFullYear() && this.month() === now.getMonth() + 1) return;
    if (this.month() === 12) { this.month.set(1); this.year.update(y => y + 1); }
    else { this.month.update(m => m + 1); }
    this.load();
  }

  isCurrentMonth(): boolean {
    const now = new Date();
    return this.year() === now.getFullYear() && this.month() === now.getMonth() + 1;
  }

  openCreate(): void {
    this.editing.set(null);
    this.form = {
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      category: 'Otro',
      accountId: undefined,
    };
    this.showModal.set(true);
  }

  openEdit(item: Transaction): void {
    this.editing.set(item);
    this.form = { ...item };
    this.showModal.set(true);
  }

  close(): void { this.showModal.set(false); }

  save(): void {
    const ed = this.editing();
    // Send null explicitly if no account selected so backend handles it
    const payload = {
      ...this.form,
      accountId: this.form.accountId || undefined,
    };
    const req = ed ? this.svc.update(ed.id, payload) : this.svc.create(payload);
    req.subscribe(() => { this.close(); this.load(); });
  }

  delete(id: number): void {
    if (!confirm('¿Eliminar esta transacción? El monto será reembolsado a la cuenta.')) return;
    this.svc.delete(id).subscribe(() => this.load());
  }

  accountName(id: number | undefined): string {
    if (!id) return '—';
    return this.accounts().find(a => a.id === id)?.name ?? '—';
  }

  fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n));
  }

  total(): number {
    return this.items().reduce((s, t) => s + Number(t.amount), 0);
  }
}
