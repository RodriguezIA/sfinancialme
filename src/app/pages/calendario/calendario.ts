import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  computed,
  OnInit,
} from '@angular/core';
import { forkJoin } from 'rxjs';
import { TransactionsService, Transaction } from '../../core/services/transactions.service';
import { IncomeService, Income } from '../../core/services/income.service';

export type Granularity = 'daily' | 'weekly' | 'monthly' | 'annual';

export interface ChartBar {
  label: string;
  income: number;
  expense: number;
}

@Component({
  selector: 'app-calendario',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendario.html',
  styleUrl: './calendario.scss',
})
export class Calendario implements OnInit {
  private txSvc = inject(TransactionsService);
  private incomeSvc = inject(IncomeService);

  granularity = signal<Granularity>('monthly');
  year = signal(new Date().getFullYear());
  month = signal(new Date().getMonth() + 1);
  loading = signal(true);
  animKey = signal(0); // bump to re-trigger bar animation

  private transactions = signal<Transaction[]>([]);
  private incomes = signal<Income[]>([]);

  readonly granularities: { key: Granularity; label: string }[] = [
    { key: 'daily',   label: 'Diario' },
    { key: 'weekly',  label: 'Semanal' },
    { key: 'monthly', label: 'Mensual' },
    { key: 'annual',  label: 'Anual' },
  ];

  bars = computed<ChartBar[]>(() => {
    const txs = this.transactions();
    const inc = this.incomes();
    const g = this.granularity();
    const y = this.year();
    const m = this.month();

    switch (g) {
      case 'daily':   return this.buildDaily(txs, inc, y, m);
      case 'weekly':  return this.buildWeekly(txs, inc, y, m);
      case 'monthly': return this.buildMonthly(txs, inc, y);
      case 'annual':  return this.buildAnnual(txs, inc);
    }
  });

  maxValue = computed(() =>
    Math.max(...this.bars().flatMap(b => [b.income, b.expense]), 1),
  );

  totalIncome = computed(() => this.bars().reduce((s, b) => s + b.income, 0));
  totalExpense = computed(() => this.bars().reduce((s, b) => s + b.expense, 0));
  balance = computed(() => this.totalIncome() - this.totalExpense());

  periodLabel = computed(() => {
    const g = this.granularity();
    const y = this.year();
    const m = this.month();
    if (g === 'daily' || g === 'weekly') {
      const d = new Date(y, m - 1, 1);
      return d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
    }
    if (g === 'monthly') return String(y);
    return 'Histórico';
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      txs: this.txSvc.getByYear(this.year()),
      inc: this.incomeSvc.getAll(),
    }).subscribe({
      next: ({ txs, inc }) => {
        this.transactions.set(txs);
        this.incomes.set(inc);
        this.loading.set(false);
        this.animKey.update(k => k + 1);
      },
      error: () => this.loading.set(false),
    });
  }

  setGranularity(g: Granularity): void {
    this.granularity.set(g);
    this.animKey.update(k => k + 1);
    // Load data for annual view (may span multiple years handled server-side by year)
  }

  prevPeriod(): void {
    const g = this.granularity();
    if (g === 'annual') return;
    if (g === 'monthly') {
      this.year.update(y => y - 1);
      this.load();
    } else {
      if (this.month() === 1) { this.month.set(12); this.year.update(y => y - 1); }
      else { this.month.update(m => m - 1); }
      this.animKey.update(k => k + 1);
    }
  }

  nextPeriod(): void {
    const g = this.granularity();
    if (g === 'annual') return;
    const now = new Date();
    if (g === 'monthly') {
      if (this.year() >= now.getFullYear()) return;
      this.year.update(y => y + 1);
      this.load();
    } else {
      if (this.year() === now.getFullYear() && this.month() === now.getMonth() + 1) return;
      if (this.month() === 12) { this.month.set(1); this.year.update(y => y + 1); }
      else { this.month.update(m => m + 1); }
      this.animKey.update(k => k + 1);
    }
  }

  barHeightPct(value: number): number {
    const max = this.maxValue();
    return max > 0 ? Math.round((value / max) * 100) : 0;
  }

  fmt(n: number): string {
    if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
    return `$${Math.round(n)}`;
  }

  fmtFull(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
  }

  // ── Builders ────────────────────────────────────────────

  private monthlyIncome(inc: Income[], year: number, month: number): number {
    return inc.reduce((s, i) => {
      const monthly = i.frequency === 'biweekly' ? Number(i.amount) * 2 : Number(i.amount);
      return s + monthly;
    }, 0);
  }

  private buildDaily(txs: Transaction[], inc: Income[], y: number, m: number): ChartBar[] {
    const lastDay = new Date(y, m, 0).getDate();
    const incomePerDay = this.monthlyIncome(inc, y, m) / lastDay;

    const bars: ChartBar[] = [];
    for (let d = 1; d <= lastDay; d++) {
      const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const expense = txs
        .filter(t => t.date === key)
        .reduce((s, t) => s + Number(t.amount), 0);
      bars.push({ label: String(d), income: incomePerDay, expense });
    }
    return bars;
  }

  private buildWeekly(txs: Transaction[], inc: Income[], y: number, m: number): ChartBar[] {
    const lastDay = new Date(y, m, 0).getDate();
    const incomePerDay = this.monthlyIncome(inc, y, m) / lastDay;

    // Group days into ~weekly buckets
    const weeks: ChartBar[] = [];
    for (let w = 0; w < 5; w++) {
      const startD = w * 7 + 1;
      const endD = Math.min(startD + 6, lastDay);
      if (startD > lastDay) break;

      let expense = 0;
      for (let d = startD; d <= endD; d++) {
        const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        expense += txs.filter(t => t.date === key).reduce((s, t) => s + Number(t.amount), 0);
      }
      weeks.push({
        label: `S${w + 1}`,
        income: incomePerDay * (endD - startD + 1),
        expense,
      });
    }
    return weeks;
  }

  private buildMonthly(txs: Transaction[], inc: Income[], y: number): ChartBar[] {
    const monthNames = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    return monthNames.map((label, i) => {
      const m = i + 1;
      const pad = String(m).padStart(2, '0');
      const expense = txs
        .filter(t => t.date.startsWith(`${y}-${pad}`))
        .reduce((s, t) => s + Number(t.amount), 0);
      const income = this.monthlyIncome(inc, y, m);
      return { label, income, expense };
    });
  }

  private buildAnnual(txs: Transaction[], inc: Income[]): ChartBar[] {
    if (txs.length === 0) return [];
    const years = [...new Set(txs.map(t => t.date.slice(0, 4)))].sort();
    return years.map(yr => {
      const y = parseInt(yr);
      const expense = txs.filter(t => t.date.startsWith(yr)).reduce((s, t) => s + Number(t.amount), 0);
      const income = this.monthlyIncome(inc, y, 1) * 12;
      return { label: yr, income, expense };
    });
  }
}
