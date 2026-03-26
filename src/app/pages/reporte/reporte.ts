import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { ReportsService, DailyReport } from '../../core/services/reports.service';

@Component({
  selector: 'app-reporte',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reporte.html',
  styleUrl: './reporte.scss',
})
export class Reporte {
  private svc = inject(ReportsService);

  report  = signal<DailyReport | null>(null);
  loading = signal(false);
  error   = signal<string | null>(null);

  generate(): void {
    this.loading.set(true);
    this.error.set(null);
    this.report.set(null);

    this.svc.getDaily().subscribe({
      next: (r) => { this.report.set(r); this.loading.set(false); },
      error: (e) => {
        this.error.set(e?.error?.message ?? 'Error al generar el reporte');
        this.loading.set(false);
      },
    });
  }

  async downloadPdf(): Promise<void> {
    const r = this.report();
    if (!r) return;

    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();
    let y = 0;

    const fmt = (n: number) =>
      new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n));

    const addPage = () => { doc.addPage(); y = 15; };
    const checkY = (needed = 20) => { if (y + needed > 275) addPage(); };

    // ── Cover ────────────────────────────────────────────
    doc.setFillColor(22, 163, 74);
    doc.rect(0, 0, W, 42, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('sfinancialme', 14, 16);

    doc.setFontSize(13);
    doc.setFont('helvetica', 'normal');
    doc.text('Reporte financiero diario', 14, 25);

    doc.setFontSize(10);
    doc.text(`Generado: ${new Date(r.generatedAt).toLocaleString('es-MX')}`, 14, 33);
    doc.text(`Fecha del reporte: ${r.date}`, 14, 39);

    y = 52;
    doc.setTextColor(17, 19, 24);

    // ── Section helper ───────────────────────────────────
    const sectionTitle = (title: string) => {
      checkY(14);
      doc.setFillColor(240, 253, 244);
      doc.rect(10, y - 5, W - 20, 10, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(22, 163, 74);
      doc.text(title, 14, y + 1);
      doc.setTextColor(17, 19, 24);
      y += 10;
    };

    // ── Summary cards row ────────────────────────────────
    const cards = [
      { label: 'Balance total',   value: fmt(r.data.totalBalance),    color: [22, 163, 74] as [number,number,number] },
      { label: 'Ingreso mensual', value: fmt(r.data.monthlyIncome),   color: [37, 99, 235] as [number,number,number] },
      { label: 'Gastos fijos',    value: fmt(r.data.monthlyExpenses), color: [217, 119, 6] as [number,number,number] },
      { label: 'Total deuda',     value: fmt(r.data.totalDebt),       color: [220, 38, 38] as [number,number,number] },
    ];

    const cardW = (W - 28) / 4;
    cards.forEach((c, i) => {
      const cx = 14 + i * (cardW + 2);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...c.color);
      doc.roundedRect(cx, y, cardW, 20, 2, 2, 'FD');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(107, 114, 128);
      doc.text(c.label.toUpperCase(), cx + 3, y + 6);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...c.color);
      doc.text(c.value, cx + 3, y + 15, { maxWidth: cardW - 5 });
    });
    doc.setTextColor(17, 19, 24);
    y += 28;

    // ── Flujo ────────────────────────────────────────────
    sectionTitle('Flujo del mes');
    autoTable(doc, {
      startY: y,
      head: [['Concepto', 'Monto']],
      body: [
        ['Ingresos', fmt(r.data.monthlyIncome)],
        ['Gastos fijos', `- ${fmt(r.data.monthlyExpenses)}`],
        ['Gastos variables del mes', `- ${fmt(r.data.spentThisMonth)}`],
        ['Disponible', fmt(r.data.disponible)],
      ],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [22, 163, 74] },
      didParseCell: (data) => {
        if (data.row.index === 3) {
          const color: [number, number, number] = r.data.disponible >= 0 ? [22, 163, 74] : [220, 38, 38];
          data.cell.styles.textColor = color;
          data.cell.styles.fontStyle = 'bold';
        }
      },
      margin: { left: 14, right: 14 },
    });
    y = (doc as any).lastAutoTable.finalY + 8;

    // ── Accounts ─────────────────────────────────────────
    checkY(20);
    sectionTitle('Cuentas');
    autoTable(doc, {
      startY: y,
      head: [['Cuenta', 'Tipo', 'Saldo']],
      body: r.data.accounts.map(a => [a.name, a.type, fmt(a.balance)]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [37, 99, 235] },
      margin: { left: 14, right: 14 },
    });
    y = (doc as any).lastAutoTable.finalY + 8;

    // ── Debts ─────────────────────────────────────────────
    if (r.data.debts.length) {
      checkY(20);
      sectionTitle('Deudas activas');
      autoTable(doc, {
        startY: y,
        head: [['Deuda', 'Tipo', 'Pago', 'Restante']],
        body: r.data.debts.map(d => [
          d.name, d.type, fmt(d.paymentAmount), fmt(d.remainingAmount),
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [220, 38, 38] },
        margin: { left: 14, right: 14 },
      });
      y = (doc as any).lastAutoTable.finalY + 8;
    }

    // ── Transactions this month ───────────────────────────
    if (r.data.txMonth.length) {
      checkY(20);
      sectionTitle(`Gastos del mes (${r.date.slice(0, 7)})`);
      autoTable(doc, {
        startY: y,
        head: [['Fecha', 'Descripción', 'Categoría', 'Monto']],
        body: r.data.txMonth.map(t => [
          t.date, t.description, t.category ?? '—', fmt(t.amount),
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [217, 119, 6] },
        margin: { left: 14, right: 14 },
      });
      y = (doc as any).lastAutoTable.finalY + 8;
    }

    // ── AI Analysis ───────────────────────────────────────
    checkY(20);
    sectionTitle('Análisis de DeepSeek AI');

    const lines = doc.splitTextToSize(r.analysis, W - 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);

    for (const line of lines) {
      checkY(6);
      if (line.trim().match(/^\d+\.|^[-•]/)) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(22, 163, 74);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(55, 65, 81);
      }
      doc.text(line, 14, y);
      y += 5;
    }

    // ── Footer on each page ───────────────────────────────
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175);
      doc.text(
        `sfinancialme · ${r.date} · Pág. ${p}/${pages}`,
        W / 2,
        290,
        { align: 'center' },
      );
    }

    doc.save(`reporte-financiero-${r.date}.pdf`);
  }

  fmt(n: number): string {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n));
  }

  // Split analysis into paragraphs for display
  analysisParagraphs(text: string): string[] {
    return text.split('\n').filter(l => l.trim().length > 0);
  }

  isHeading(line: string): boolean {
    return /^\*\*|^#{1,3}\s|^\d+\.\s|^###/.test(line.trim());
  }

  cleanLine(line: string): string {
    return line.replace(/\*\*(.*?)\*\*/g, '$1').replace(/^#+\s/, '');
  }
}
