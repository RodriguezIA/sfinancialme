import { ChangeDetectionStrategy, Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FixedExpensesService, FixedExpense } from '../../core/services/fixed-expenses.service';

@Component({
  selector: 'app-fixed-expenses',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './fixed-expenses.html',
})
export class FixedExpenses implements OnInit {
  private svc = inject(FixedExpensesService);

  items = signal<FixedExpense[]>([]);
  loading = signal(true);
  showModal = signal(false);
  editing = signal<FixedExpense | null>(null);

  form: Partial<FixedExpense> = {};

  readonly frequencies = ['monthly', 'biweekly', 'weekly'] as const;
  readonly freqLabels: Record<string, string> = {
    monthly: 'Mensual',
    biweekly: 'Quincenal',
    weekly: 'Semanal',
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
    this.form = { frequency: 'monthly', amount: 0, active: true };
    this.showModal.set(true);
  }

  openEdit(item: FixedExpense): void {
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
    if (!confirm('¿Eliminar este gasto fijo?')) return;
    this.svc.delete(id).subscribe(() => this.load());
  }

  fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
  }

  totalMonthly(): number {
    return this.items().reduce((s, e) => {
      if (e.frequency === 'biweekly') return s + e.amount * 2;
      if (e.frequency === 'weekly') return s + e.amount * 4;
      return s + e.amount;
    }, 0);
  }
}
