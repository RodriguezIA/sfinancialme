import { ChangeDetectionStrategy, Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IncomeService, Income } from '../../core/services/income.service';

@Component({
  selector: 'app-income',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './income.html',
})
export class IncomePage implements OnInit {
  private svc = inject(IncomeService);

  items = signal<Income[]>([]);
  loading = signal(true);
  showModal = signal(false);
  editing = signal<Income | null>(null);

  form: Partial<Income> = {};

  readonly types = ['salary', 'voucher', 'other'] as const;
  readonly frequencies = ['monthly', 'biweekly'] as const;

  readonly typeLabels: Record<string, string> = {
    salary: 'Salario',
    voucher: 'Vales',
    other: 'Otro',
  };

  readonly freqLabels: Record<string, string> = {
    monthly: 'Mensual',
    biweekly: 'Quincenal',
  };

  readonly typeBadge: Record<string, string> = {
    salary: 'accent',
    voucher: 'info',
    other: 'neutral',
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
    this.form = { type: 'salary', frequency: 'biweekly', amount: 0, active: true };
    this.showModal.set(true);
  }

  openEdit(item: Income): void {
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
    if (!confirm('¿Eliminar esta fuente de ingreso?')) return;
    this.svc.delete(id).subscribe(() => this.load());
  }

  fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
  }

  totalIncome(): number {
    return this.items().reduce((s, i) => {
      const monthly = i.frequency === 'biweekly' ? i.amount * 2 : i.amount;
      return s + monthly;
    }, 0);
  }
}
