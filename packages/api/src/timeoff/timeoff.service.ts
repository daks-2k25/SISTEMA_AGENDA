import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AppointmentDTO, TimeOffDTO, TimeOffPreview } from '@app/shared';
import { IsArray, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service.js';
import { GenerationService } from '../scheduling/generation.service.js';
import { fromDbDate, toDbDate } from '../common/dates.js';
import { IsISODateString } from '../common/validation.js';
import { appointmentInclude, toAppointmentDTO } from '../appointments/appointment.mapper.js';

export class CreateTimeOffDto {
  @IsISODateString()
  startDate: string;

  @IsISODateString()
  endDate: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() ? value.trim() : null))
  @IsString()
  @MaxLength(200)
  reason?: string | null;
}

export class CancelInTimeOffDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ids?: string[];
}

function toDTO(t: { id: string; startDate: Date; endDate: Date; reason: string | null }): TimeOffDTO {
  return { id: t.id, startDate: fromDbDate(t.startDate), endDate: fromDbDate(t.endDate), reason: t.reason };
}

@Injectable()
export class TimeOffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generation: GenerationService,
  ) {}

  async list(): Promise<TimeOffDTO[]> {
    const rows = await this.prisma.timeOff.findMany({ orderBy: { startDate: 'desc' } });
    return rows.map(toDTO);
  }

  /** Atendimentos AGENDADOS que já existem dentro da folga. */
  private async appointmentsIn(t: TimeOffDTO): Promise<AppointmentDTO[]> {
    const rows = await this.prisma.appointment.findMany({
      where: {
        date: { gte: toDbDate(t.startDate), lte: toDbDate(t.endDate) },
        status: 'AGENDADO',
      },
      include: appointmentInclude,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
    return rows.map((r) => toAppointmentDTO(r, new Map(), [t]));
  }

  async create(dto: CreateTimeOffDto): Promise<TimeOffPreview> {
    if (dto.endDate < dto.startDate) throw new BadRequestException('A data final precisa ser depois da inicial');
    const row = await this.prisma.timeOff.create({
      data: { startDate: toDbDate(dto.startDate), endDate: toDbDate(dto.endDate), reason: dto.reason ?? null },
    });
    const timeOff = toDTO(row);
    return { timeOff, appointments: await this.appointmentsIn(timeOff) };
  }

  async preview(id: string): Promise<TimeOffPreview> {
    const row = await this.prisma.timeOff.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Folga não encontrada');
    const timeOff = toDTO(row);
    return { timeOff, appointments: await this.appointmentsIn(timeOff) };
  }

  /** Cancela em lote os atendimentos agendados dentro da folga (todos ou só os ids informados). */
  async cancelAppointments(id: string, ids?: string[]): Promise<{ cancelled: number }> {
    const { timeOff } = await this.preview(id);
    const result = await this.prisma.appointment.updateMany({
      where: {
        date: { gte: toDbDate(timeOff.startDate), lte: toDbDate(timeOff.endDate) },
        status: 'AGENDADO',
        ...(ids?.length ? { id: { in: ids } } : {}),
      },
      data: { status: 'CANCELADO' },
    });
    return { cancelled: result.count };
  }

  async remove(id: string): Promise<{ ok: true }> {
    await this.prisma.timeOff.delete({ where: { id } }).catch(() => {
      throw new NotFoundException('Folga não encontrada');
    });
    // Sem a folga, as datas voltam a ser geradas.
    await this.generation.ensureAppointmentsUntil(undefined, { force: true });
    return { ok: true };
  }
}
