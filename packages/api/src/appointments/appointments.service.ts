import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  todayISO,
  type AgendaResponse,
  type AppointmentDTO,
  type HolidayDTO,
  type ISODate,
  type PendingResponse,
  type TimeOffDTO,
} from '@app/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { GenerationService } from '../scheduling/generation.service.js';
import { HolidaysService } from '../holidays/holidays.service.js';
import { fromDbDate, toDbDate } from '../common/dates.js';
import { appointmentInclude, toAppointmentDTO } from './appointment.mapper.js';
import type {
  CreateAppointmentDto,
  DoneDto,
  PayManyDto,
  PaymentDto,
  RescheduleDto,
  UpdateAppointmentDto,
} from './appointments.dto.js';

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generation: GenerationService,
    private readonly holidays: HolidaysService,
  ) {}

  private async context(from: ISODate, to: ISODate) {
    const [holidays, timeOffRows] = await Promise.all([
      this.holidays.list(from, to),
      this.prisma.timeOff.findMany({
        where: { startDate: { lte: toDbDate(to) }, endDate: { gte: toDbDate(from) } },
        orderBy: { startDate: 'asc' },
      }),
    ]);
    const timeOffs: TimeOffDTO[] = timeOffRows.map((t) => ({
      id: t.id,
      startDate: fromDbDate(t.startDate),
      endDate: fromDbDate(t.endDate),
      reason: t.reason,
    }));
    const holidayMap = new Map<string, HolidayDTO>(holidays.map((h) => [h.date, h]));
    return { holidays, holidayMap, timeOffs };
  }

  async list(from: ISODate, to: ISODate): Promise<AgendaResponse> {
    if (to < from) throw new BadRequestException('Período inválido');
    // Gera sob demanda se o período pedido ainda não foi materializado.
    if (to >= todayISO()) await this.generation.ensureAppointmentsUntil(to);

    const [rows, ctx] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { date: { gte: toDbDate(from), lte: toDbDate(to) } },
        include: appointmentInclude,
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      }),
      this.context(from, to),
    ]);
    return {
      from,
      to,
      appointments: rows.map((r) => toAppointmentDTO(r, ctx.holidayMap, ctx.timeOffs)),
      holidays: ctx.holidays,
      timeOffs: ctx.timeOffs,
    };
  }

  async get(id: string): Promise<AppointmentDTO> {
    const row = await this.prisma.appointment.findUnique({ where: { id }, include: appointmentInclude });
    if (!row) throw new NotFoundException('Atendimento não encontrado');
    const date = fromDbDate(row.date);
    const ctx = await this.context(date, date);
    return toAppointmentDTO(row, ctx.holidayMap, ctx.timeOffs);
  }

  async pending(): Promise<PendingResponse> {
    const rows = await this.prisma.appointment.findMany({
      where: { status: 'FEITO', paymentStatus: 'PENDENTE' },
      include: appointmentInclude,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
    const groups = new Map<string, PendingResponse['groups'][number]>();
    for (const row of rows) {
      const dto = toAppointmentDTO(row);
      let g = groups.get(row.clientId);
      if (!g) {
        g = { client: { id: row.client.id, name: row.client.name, phone: row.client.phone }, totalCents: 0, appointments: [] };
        groups.set(row.clientId, g);
      }
      g.appointments.push(dto);
      g.totalCents += dto.totalCents;
    }
    const list = [...groups.values()].sort((a, b) => b.totalCents - a.totalCents);
    return { totalCents: list.reduce((acc, g) => acc + g.totalCents, 0), groups: list };
  }

  async create(dto: CreateAppointmentDto): Promise<AppointmentDTO> {
    const client = await this.prisma.client.findUnique({ where: { id: dto.clientId } });
    if (!client) throw new NotFoundException('Cliente não encontrada');
    const row = await this.prisma.appointment.create({
      data: {
        clientId: dto.clientId,
        date: toDbDate(dto.date),
        startTime: dto.startTime,
        priceCents: dto.priceCents,
        notes: dto.notes ?? null,
        modifiedManually: true,
        extras: { create: (dto.extras ?? []).map((e) => ({ description: e.description, priceCents: e.priceCents })) },
      },
    });
    return this.get(row.id);
  }

  private async ensureExists(id: string) {
    const row = await this.prisma.appointment.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Atendimento não encontrado');
    return row;
  }

  async update(id: string, dto: UpdateAppointmentDto): Promise<AppointmentDTO> {
    await this.ensureExists(id);
    await this.prisma.$transaction(async (tx) => {
      await tx.appointment.update({
        where: { id },
        data: {
          startTime: dto.startTime,
          priceCents: dto.priceCents,
          notes: dto.notes,
          modifiedManually: true,
        },
      });
      if (dto.extras) {
        await tx.appointmentExtra.deleteMany({ where: { appointmentId: id } });
        if (dto.extras.length) {
          await tx.appointmentExtra.createMany({
            data: dto.extras.map((e) => ({ appointmentId: id, description: e.description, priceCents: e.priceCents })),
          });
        }
      }
    });
    return this.get(id);
  }

  /** Muda data/horário só desta ocorrência (originalDate continua igual). */
  async reschedule(id: string, dto: RescheduleDto): Promise<AppointmentDTO> {
    const row = await this.ensureExists(id);
    await this.prisma.appointment.update({
      where: { id },
      data: {
        date: toDbDate(dto.date),
        startTime: dto.startTime ?? row.startTime,
        modifiedManually: true,
        status: row.status === 'CANCELADO' ? 'AGENDADO' : row.status,
      },
    });
    return this.get(id);
  }

  async cancel(id: string): Promise<AppointmentDTO> {
    await this.ensureExists(id);
    await this.prisma.appointment.update({ where: { id }, data: { status: 'CANCELADO' } });
    return this.get(id);
  }

  async uncancel(id: string): Promise<AppointmentDTO> {
    const row = await this.ensureExists(id);
    if (row.status !== 'CANCELADO') return this.get(id);
    await this.prisma.appointment.update({ where: { id }, data: { status: 'AGENDADO' } });
    return this.get(id);
  }

  async markDone(id: string, dto: DoneDto = {}): Promise<AppointmentDTO> {
    await this.ensureExists(id);
    await this.prisma.appointment.update({
      where: { id },
      data: {
        status: 'FEITO',
        ...(dto.paidWith ? { paymentStatus: 'PAGO', paymentMethod: dto.paidWith, paidAt: toDbDate(todayISO()) } : {}),
      },
    });
    return this.get(id);
  }

  async markUndone(id: string): Promise<AppointmentDTO> {
    await this.ensureExists(id);
    await this.prisma.appointment.update({ where: { id }, data: { status: 'AGENDADO' } });
    return this.get(id);
  }

  async payment(id: string, dto: PaymentDto): Promise<AppointmentDTO> {
    const row = await this.ensureExists(id);
    if (dto.status === 'PAGO') {
      await this.prisma.appointment.update({
        where: { id },
        data: {
          paymentStatus: 'PAGO',
          paymentMethod: dto.method ?? row.paymentMethod ?? 'PIX',
          paidAt: toDbDate(dto.paidAt ?? todayISO()),
          // Se recebeu, o atendimento foi feito.
          status: row.status === 'AGENDADO' ? 'FEITO' : row.status,
        },
      });
    } else {
      await this.prisma.appointment.update({
        where: { id },
        data: { paymentStatus: 'PENDENTE', paymentMethod: null, paidAt: null },
      });
    }
    return this.get(id);
  }

  /** Ação rápida: "Feito e pago no Pix". */
  async quickPix(id: string): Promise<AppointmentDTO> {
    return this.markDone(id, { paidWith: 'PIX' });
  }

  async payMany(dto: PayManyDto): Promise<{ updated: number }> {
    const result = await this.prisma.appointment.updateMany({
      where: { id: { in: dto.ids }, status: { not: 'CANCELADO' } },
      data: {
        status: 'FEITO',
        paymentStatus: 'PAGO',
        paymentMethod: dto.method,
        paidAt: toDbDate(dto.paidAt ?? todayISO()),
      },
    });
    return { updated: result.count };
  }

  async remove(id: string): Promise<{ ok: true }> {
    const row = await this.ensureExists(id);
    if (row.ruleId) {
      throw new BadRequestException('Atendimentos da agenda fixa não podem ser excluídos. Use "Cancelar".');
    }
    await this.prisma.appointment.delete({ where: { id } });
    return { ok: true };
  }
}
