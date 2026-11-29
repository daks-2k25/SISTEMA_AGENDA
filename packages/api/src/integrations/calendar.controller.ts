import { timingSafeEqual } from 'node:crypto';
import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { FastifyReply } from 'fastify';
import ical, { ICalAlarmType } from 'ical-generator';
import { addDaysISO, formatBRL, todayISO, zonedDateTimeToUtc } from '@app/shared';
import { Public } from '../common/public.decorator.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { GenerationService } from '../scheduling/generation.service.js';
import { fromDbDate, toDbDate } from '../common/dates.js';
import { appointmentInclude, appointmentTotal } from '../appointments/appointment.mapper.js';

const EVENT_DURATION_HOURS = 8;

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

@Controller('calendar')
export class CalendarController {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
    private readonly generation: GenerationService,
  ) {}

  /** GET /api/calendar/{token}.ics — feed para assinar no Calendário do iPhone. */
  @Public()
  @Get(':file')
  async feed(@Param('file') file: string, @Res() res: FastifyReply) {
    const expected = this.config.get('CALENDAR_TOKEN', { infer: true });
    const token = file.replace(/\.ics$/i, '');
    if (!expected || !file.toLowerCase().endsWith('.ics') || !safeEqual(token, expected)) {
      throw new NotFoundException();
    }

    const today = todayISO();
    const until = this.generation.defaultHorizon(today);
    await this.generation.ensureAppointmentsUntil(until);
    const rows = await this.prisma.appointment.findMany({
      where: {
        date: { gte: toDbDate(addDaysISO(today, -30)), lte: toDbDate(until) },
        status: { in: ['AGENDADO', 'FEITO'] },
      },
      include: appointmentInclude,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });

    const cal = ical({
      name: 'Diárias',
      description: 'Agenda de diárias',
      prodId: { company: 'agenda-diarista', product: 'agenda', language: 'PT-BR' },
      ttl: 60 * 60,
      x: { 'X-WR-TIMEZONE': 'America/Sao_Paulo' },
    });

    for (const a of rows) {
      const date = fromDbDate(a.date);
      const start = zonedDateTimeToUtc(date, a.startTime);
      const end = new Date(start.getTime() + EVENT_DURATION_HOURS * 3600_000);
      const lines = [`Valor: ${formatBRL(appointmentTotal(a))}`];
      if (a.extras.length) lines.push(`Extras: ${a.extras.map((e) => e.description).join(', ')}`);
      if (a.status === 'FEITO') lines.push(a.paymentStatus === 'PAGO' ? 'Concluído e pago' : 'Concluído (falta receber)');
      if (a.client.notes) lines.push('', a.client.notes);
      if (a.notes) lines.push('', a.notes);

      const event = cal.createEvent({
        id: `${a.id}@agenda-diarista`,
        start,
        end,
        summary: `Diária - ${a.client.name}`,
        location: a.client.address ?? undefined,
        description: lines.join('\n'),
      });
      event.createAlarm({ type: ICalAlarmType.display, triggerBefore: 3600, description: `Diária - ${a.client.name}` });
    }

    res
      .header('content-type', 'text/calendar; charset=utf-8')
      .header('content-disposition', 'inline; filename="diarias.ics"')
      .header('cache-control', 'no-cache')
      .send(cal.toString());
  }
}
