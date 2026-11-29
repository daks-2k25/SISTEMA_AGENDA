import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as pdfkitModule from 'pdfkit';
import Helvetica from 'pdfkit/standard-fonts/Helvetica';
import HelveticaBold from 'pdfkit/standard-fonts/HelveticaBold';
import {
  APPOINTMENT_STATUS_LABEL,
  EXPENSE_CATEGORY_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  formatBRL,
  formatDateBR,
  type ISODate,
} from '@app/shared';
import { FinanceService } from './finance.service.js';

/*
 * pdfkit >= 0.20: quando importado como ESM (nosso caso), o Node usa a build "browser",
 * que só conhece as fontes padrão registradas explicitamente. Registramos as que o
 * relatório usa. (Sem isso: 'Standard font "Helvetica" is not registered'.)
 */
const { registerStdFonts } = pdfkitModule as unknown as { registerStdFonts?: (...fonts: unknown[]) => void };
registerStdFonts?.(Helvetica, HelveticaBold);

function csvField(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** 12345 -> "123,45" (número no formato que o Excel/Numbers em pt-BR entende) */
function csvMoney(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

@Injectable()
export class ExportService {
  constructor(private readonly finance: FinanceService) {}

  async csv(from: ISODate, to: ISODate): Promise<string> {
    const { summary, appointments, expenses } = await this.finance.data(from, to);
    const lines: string[] = [];
    const row = (...cols: Array<string | number | null | undefined>) => lines.push(cols.map(csvField).join(';'));

    row('Relatório financeiro', `${formatDateBR(from)} a ${formatDateBR(to)}`);
    row('Recebido', csvMoney(summary.receivedCents));
    row('A receber', csvMoney(summary.receivableCents));
    row('Previsto', csvMoney(summary.expectedCents));
    row('Gastos', csvMoney(summary.expensesCents));
    row('Lucro', csvMoney(summary.profitCents));
    lines.push('');

    row('ATENDIMENTOS');
    row('Data', 'Horário', 'Cliente', 'Status', 'Diária', 'Extras', 'Total', 'Pagamento', 'Forma', 'Pago em', 'Observação');
    for (const a of appointments) {
      row(
        formatDateBR(a.date),
        a.startTime,
        a.client.name,
        APPOINTMENT_STATUS_LABEL[a.status],
        csvMoney(a.priceCents),
        a.extras.map((e) => `${e.description} (${csvMoney(e.priceCents)})`).join(', '),
        csvMoney(a.totalCents),
        PAYMENT_STATUS_LABEL[a.paymentStatus],
        a.paymentMethod ? PAYMENT_METHOD_LABEL[a.paymentMethod] : '',
        a.paidAt ? formatDateBR(a.paidAt) : '',
        a.notes ?? '',
      );
    }
    lines.push('');

    row('GASTOS');
    row('Data', 'Categoria', 'Descrição', 'Valor');
    for (const e of expenses) {
      row(formatDateBR(e.date), EXPENSE_CATEGORY_LABEL[e.category], e.description ?? '', csvMoney(e.amountCents));
    }

    // BOM UTF-8 para o Excel abrir com acentos corretos.
    return '﻿' + lines.join('\r\n') + '\r\n';
  }

  async pdf(from: ISODate, to: ISODate): Promise<Buffer> {
    const { summary, appointments, expenses } = await this.finance.data(from, to);

    const doc = new PDFDocument({ size: 'A4', margin: 40, info: { Title: 'Relatório financeiro' } });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    const done = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });

    const PINK = '#d6457a';
    const BROWN = '#6b4430';
    const GRAY = '#555555';
    const left = doc.page.margins.left;
    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    doc.fillColor(PINK).font('Helvetica-Bold').fontSize(20).text('Relatório financeiro');
    doc.moveDown(0.2);
    doc.fillColor(GRAY).font('Helvetica').fontSize(11).text(`Período: ${formatDateBR(from)} a ${formatDateBR(to)}`);
    doc.moveDown(1);

    // Cards de resumo
    const cards: Array<[string, number]> = [
      ['Recebido', summary.receivedCents],
      ['A receber', summary.receivableCents],
      ['Gastos', summary.expensesCents],
      ['Lucro', summary.profitCents],
    ];
    const cardW = (width - 3 * 8) / 4;
    const cardY = doc.y;
    cards.forEach(([label, value], i) => {
      const x = left + i * (cardW + 8);
      doc.roundedRect(x, cardY, cardW, 52, 6).fillAndStroke('#fbeef3', '#f1c6d6');
      doc.fillColor(GRAY).font('Helvetica').fontSize(9).text(label, x + 8, cardY + 8, { width: cardW - 16 });
      doc.fillColor(BROWN).font('Helvetica-Bold').fontSize(13).text(formatBRL(value), x + 8, cardY + 24, { width: cardW - 16 });
    });
    doc.x = left;
    doc.y = cardY + 64;
    doc.fillColor(GRAY).font('Helvetica').fontSize(10).text(`Previsto no período: ${formatBRL(summary.expectedCents)}`);
    doc.moveDown(1);

    type Col = { title: string; width: number; align?: 'left' | 'right' };
    const table = (title: string, cols: Col[], rows: string[][]) => {
      const ensureSpace = (h: number) => {
        if (doc.y + h > doc.page.height - doc.page.margins.bottom) doc.addPage();
      };
      ensureSpace(60);
      doc.x = left;
      doc.fillColor(BROWN).font('Helvetica-Bold').fontSize(13).text(title);
      doc.moveDown(0.3);
      const header = () => {
        const y = doc.y;
        doc.rect(left, y, width, 18).fill('#f3e9e3');
        let x = left;
        doc.fillColor(BROWN).font('Helvetica-Bold').fontSize(9);
        for (const c of cols) {
          doc.text(c.title, x + 4, y + 5, { width: c.width - 8, align: c.align ?? 'left' });
          x += c.width;
        }
        doc.y = y + 20;
      };
      header();
      if (!rows.length) {
        doc.fillColor(GRAY).font('Helvetica').fontSize(9).text('Nada no período.', left + 4);
        doc.moveDown(1);
        return;
      }
      doc.font('Helvetica').fontSize(9).fillColor('#222222');
      for (const r of rows) {
        const h = Math.max(...r.map((cell, i) => doc.heightOfString(cell, { width: cols[i].width - 8 }))) + 6;
        if (doc.y + h > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          header();
          doc.font('Helvetica').fontSize(9).fillColor('#222222');
        }
        const y = doc.y;
        let x = left;
        r.forEach((cell, i) => {
          doc.text(cell, x + 4, y + 3, { width: cols[i].width - 8, align: cols[i].align ?? 'left' });
          x += cols[i].width;
        });
        doc.moveTo(left, y + h).lineTo(left + width, y + h).strokeColor('#eeeeee').lineWidth(0.5).stroke();
        doc.y = y + h;
      }
      doc.x = left;
      doc.moveDown(1);
    };

    table(
      'Atendimentos',
      [
        { title: 'Data', width: 62 },
        { title: 'Cliente', width: 140 },
        { title: 'Status', width: 70 },
        { title: 'Pagamento', width: 100 },
        { title: 'Extras', width: width - 62 - 140 - 70 - 100 - 70 },
        { title: 'Total', width: 70, align: 'right' },
      ],
      appointments.map((a) => [
        `${formatDateBR(a.date).slice(0, 5)} ${a.startTime}`,
        a.client.name,
        APPOINTMENT_STATUS_LABEL[a.status],
        a.paymentStatus === 'PAGO'
          ? `Pago${a.paymentMethod ? ` (${PAYMENT_METHOD_LABEL[a.paymentMethod]})` : ''}`
          : 'Pendente',
        a.extras.map((e) => e.description).join(', '),
        formatBRL(a.totalCents),
      ]),
    );

    table(
      'Gastos',
      [
        { title: 'Data', width: 70 },
        { title: 'Categoria', width: 100 },
        { title: 'Descrição', width: width - 70 - 100 - 80 },
        { title: 'Valor', width: 80, align: 'right' },
      ],
      expenses.map((e) => [
        formatDateBR(e.date),
        EXPENSE_CATEGORY_LABEL[e.category],
        e.description ?? '',
        formatBRL(e.amountCents),
      ]),
    );

    if (summary.byClient.length) {
      table(
        'Ganho por cliente',
        [
          { title: 'Cliente', width: width - 60 - 110 - 110 },
          { title: 'Diárias', width: 60, align: 'right' },
          { title: 'Recebido', width: 110, align: 'right' },
          { title: 'Previsto', width: 110, align: 'right' },
        ],
        summary.byClient.map((c) => [c.name, String(c.count), formatBRL(c.receivedCents), formatBRL(c.expectedCents)]),
      );
    }

    doc.end();
    return done;
  }
}
