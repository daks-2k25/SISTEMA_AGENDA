import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { endOfMonthISO, startOfMonthISO, todayISO, type ISODate } from '@app/shared';
import { optionalISODate } from '../common/http.js';
import { CreateExpenseDto, ExpensesService, UpdateExpenseDto } from './expenses.service.js';
import { FinanceService } from './finance.service.js';
import { ExportService } from './export.service.js';

function period(fromQ?: string, toQ?: string): { from: ISODate; to: ISODate } {
  const today = todayISO();
  const from = optionalISODate(fromQ, 'from') ?? startOfMonthISO(today);
  const to = optionalISODate(toQ, 'to') ?? endOfMonthISO(today);
  return to < from ? { from: to, to: from } : { from, to };
}

@Controller()
export class FinanceController {
  constructor(
    private readonly expenses: ExpensesService,
    private readonly finance: FinanceService,
    private readonly exporter: ExportService,
  ) {}

  @Get('expenses')
  listExpenses(@Query('from') from?: string, @Query('to') to?: string) {
    const p = period(from, to);
    return this.expenses.list(p.from, p.to);
  }

  @Post('expenses')
  createExpense(@Body() dto: CreateExpenseDto) {
    return this.expenses.create(dto);
  }

  @Patch('expenses/:id')
  updateExpense(@Param('id') id: string, @Body() dto: UpdateExpenseDto) {
    return this.expenses.update(id, dto);
  }

  @Delete('expenses/:id')
  removeExpense(@Param('id') id: string) {
    return this.expenses.remove(id);
  }

  @Get('finance/summary')
  summary(@Query('from') from?: string, @Query('to') to?: string) {
    const p = period(from, to);
    return this.finance.summary(p.from, p.to);
  }

  @Get('finance/export.csv')
  async exportCsv(@Query('from') from: string | undefined, @Query('to') to: string | undefined, @Res() res: FastifyReply) {
    const p = period(from, to);
    const body = await this.exporter.csv(p.from, p.to);
    res
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', `attachment; filename="financeiro_${p.from}_${p.to}.csv"`)
      .header('cache-control', 'no-store')
      .send(body);
  }

  @Get('finance/export.pdf')
  async exportPdf(@Query('from') from: string | undefined, @Query('to') to: string | undefined, @Res() res: FastifyReply) {
    const p = period(from, to);
    const body = await this.exporter.pdf(p.from, p.to);
    res
      .header('content-type', 'application/pdf')
      .header('content-disposition', `inline; filename="financeiro_${p.from}_${p.to}.pdf"`)
      .header('cache-control', 'no-store')
      .send(body);
  }
}
