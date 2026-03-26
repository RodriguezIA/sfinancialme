import { ChangeDetectionStrategy, Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DebtsService, Debt } from '../../core/services/debts.service';

@Component({
  selector: 'app-debts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './debts.html',
})
export class Debts implements OnInit {
  private svc = inject(DebtsService);

  items = signal<Debt[]>([]);
  loading = signal(true);
  showModal = signal(false);
  editing = signal<Debt | null>(null);

  form: Partial<Debt> = {};

  readonly types = ['credit_card', 'loan', 'installment'] as const;
  readonly frequencies = ['monthly', 'biweekly'] as const;

  readonly typeLabels: Record<string, string> = {
    credit_card: 'Tarjeta',
    loan: 'Préstamo',
    installment: 'A meses',
  };

  readonly freqLabels: Record<string, string> = {
    monthly: 'Mensual',
    biweekly: 'Quincenal',
  };

  readonly typeBadge: Record<string, string> = {
    credit_card: 'danger',
    loan: 'warning',
    installment: 'info',
  };

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (d) => { this.items.set(d); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.form = { type: 'credit_card', paymentFrequency: 'monthly', remainingAmount: 0, paymentAmount: 0 };
    this.showModal.set(true);
  }

  openEdit(item: Debt): void {
    this.editing.set(item);
    this.form = { ...item };
    this.showModal.set(true);
  }

  close(): void { this.showModal.set(false); }

  save(): void {
    const ed = this.editing();
    const req = ed ? this.svc.update(ed.id, this.form) : this.svc.create(this.form);
    req.subscribe(() => { this.close(); this.load(); });
  }

  delete(id: number): void {
    if (!confirm('¿Eliminar esta deuda?')) return;
    this.svc.delete(id).subscribe(() => this.load());
  }

  fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
  }

  totalDebt(): number {
    return this.items().reduce((s, d) => s + d.remainingAmount, 0);
  }

  progress(d: Debt): number {
    if (!d.totalAmount) return 0;
    return Math.round(((d.totalAmount - d.remainingAmount) / d.totalAmount) * 100);
  }
}
