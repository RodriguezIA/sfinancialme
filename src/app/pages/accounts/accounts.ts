import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  OnInit,
  computed,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AccountsService, Account } from '../../core/services/accounts.service';
import { MovementsService, AccountMovement } from '../../core/services/movements.service';
import { IncomeService, Income } from '../../core/services/income.service';
import { forkJoin } from 'rxjs';

type ModalMode = 'create' | 'edit' | 'deposit' | 'withdraw' | 'transfer';

@Component({
  selector: 'app-accounts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DatePipe],
  templateUrl: './accounts.html',
  styleUrl: './accounts.scss',
})
export class Accounts implements OnInit {
  private svc      = inject(AccountsService);
  private movSvc   = inject(MovementsService);
  private incomeSvc = inject(IncomeService);

  items     = signal<Account[]>([]);
  movements = signal<AccountMovement[]>([]);
  incomes   = signal<Income[]>([]);
  loading   = signal(true);

  modalMode    = signal<ModalMode | null>(null);
  activeAccount = signal<Account | null>(null);
  errorMsg     = signal<string | null>(null);

  // ── Forms ──
  editForm: Partial<Account> = {};

  depositForm  = { amount: 0, description: '', incomeSourceId: null as number | null, date: '' };
  withdrawForm = { amount: 0, description: '', date: '' };
  transferForm = { toAccountId: null as number | null, amount: 0, description: '', date: '' };

  readonly types = ['bank', 'digital', 'crypto', 'voucher'] as const;
  readonly typeLabels: Record<string, string> = {
    bank: 'Banco', digital: 'Digital', crypto: 'Cripto', voucher: 'Vales',
  };
  readonly typeBadge: Record<string, string> = {
    bank: 'info', digital: 'accent', crypto: 'warning', voucher: 'neutral',
  };
  readonly movTypeLabel: Record<string, string> = {
    deposit: 'Depósito', withdrawal: 'Retiro', transfer: 'Transferencia',
  };
  readonly movTypeBadge: Record<string, string> = {
    deposit: 'accent', withdrawal: 'danger', transfer: 'info',
  };

  totalBalance = computed(() =>
    this.items().reduce((s, a) => s + Number(a.balance), 0),
  );

  recentMovements = computed(() =>
    [...this.movements()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ).slice(0, 10),
  );

  otherAccounts = computed(() =>
    this.items().filter(a => a.id !== this.activeAccount()?.id),
  );

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      accounts: this.svc.getAll(),
      movements: this.movSvc.getAll(),
      incomes: this.incomeSvc.getAll(),
    }).subscribe({
      next: ({ accounts, movements, incomes }) => {
        this.items.set(accounts);
        this.movements.set(movements);
        this.incomes.set(incomes);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // ── Modal helpers ──────────────────────────────────────

  today(): string {
    return new Date().toISOString().split('T')[0];
  }

  openCreate(): void {
    this.editForm = { type: 'bank', balance: 0 };
    this.activeAccount.set(null);
    this.modalMode.set('create');
    this.errorMsg.set(null);
  }

  openEdit(a: Account): void {
    this.editForm = { ...a };
    this.activeAccount.set(a);
    this.modalMode.set('edit');
    this.errorMsg.set(null);
  }

  openDeposit(a: Account): void {
    this.depositForm = { amount: 0, description: '', incomeSourceId: null, date: this.today() };
    this.activeAccount.set(a);
    this.modalMode.set('deposit');
    this.errorMsg.set(null);
  }

  openWithdraw(a: Account): void {
    this.withdrawForm = { amount: 0, description: '', date: this.today() };
    this.activeAccount.set(a);
    this.modalMode.set('withdraw');
    this.errorMsg.set(null);
  }

  openTransfer(a: Account): void {
    this.transferForm = { toAccountId: null, amount: 0, description: '', date: this.today() };
    this.activeAccount.set(a);
    this.modalMode.set('transfer');
    this.errorMsg.set(null);
  }

  close(): void { this.modalMode.set(null); this.errorMsg.set(null); }

  // ── Actions ────────────────────────────────────────────

  saveAccount(): void {
    const acc = this.activeAccount();
    const req = acc
      ? this.svc.update(acc.id, this.editForm)
      : this.svc.create(this.editForm);
    req.subscribe(() => { this.close(); this.load(); });
  }

  saveDeposit(): void {
    const acc = this.activeAccount();
    if (!acc || !this.depositForm.amount) return;
    this.movSvc
      .deposit(
        acc.id,
        this.depositForm.amount,
        this.depositForm.description || undefined,
        this.depositForm.incomeSourceId ?? undefined,
        this.depositForm.date || undefined,
      )
      .subscribe({
        next: () => { this.close(); this.load(); },
        error: (e) => this.errorMsg.set(e?.error?.message ?? 'Error al depositar'),
      });
  }

  saveWithdraw(): void {
    const acc = this.activeAccount();
    if (!acc || !this.withdrawForm.amount) return;
    this.movSvc
      .withdraw(
        acc.id,
        this.withdrawForm.amount,
        this.withdrawForm.description || undefined,
        this.withdrawForm.date || undefined,
      )
      .subscribe({
        next: () => { this.close(); this.load(); },
        error: (e) => this.errorMsg.set(e?.error?.message ?? 'Error al retirar'),
      });
  }

  saveTransfer(): void {
    const acc = this.activeAccount();
    if (!acc || !this.transferForm.toAccountId || !this.transferForm.amount) return;
    this.movSvc
      .transfer(
        acc.id,
        this.transferForm.toAccountId,
        this.transferForm.amount,
        this.transferForm.description || undefined,
        this.transferForm.date || undefined,
      )
      .subscribe({
        next: () => { this.close(); this.load(); },
        error: (e) => this.errorMsg.set(e?.error?.message ?? 'Error al transferir'),
      });
  }

  deleteAccount(id: number): void {
    if (!confirm('¿Eliminar esta cuenta?')) return;
    this.svc.delete(id).subscribe(() => this.load());
  }

  accountName(id: number): string {
    return this.items().find(a => a.id === id)?.name ?? `#${id}`;
  }

  incomeName(id: number): string {
    return this.incomes().find(i => i.id === id)?.name ?? `#${id}`;
  }

  fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n));
  }
}
