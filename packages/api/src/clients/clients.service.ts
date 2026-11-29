import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { ClientDTO } from '@app/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { GenerationService } from '../scheduling/generation.service.js';
import { clientInclude, toClientDTO } from './client.mapper.js';
import type { CreateClientDto, UpdateClientDto } from './clients.dto.js';

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generation: GenerationService,
  ) {}

  async list(search?: string, status: 'active' | 'inactive' | 'all' = 'active'): Promise<ClientDTO[]> {
    const rows = await this.prisma.client.findMany({
      where: {
        ...(status === 'all' ? {} : { active: status === 'active' }),
        ...(search?.trim() ? { name: { contains: search.trim(), mode: 'insensitive' as const } } : {}),
      },
      include: clientInclude,
      orderBy: { name: 'asc' },
    });
    return rows.map(toClientDTO);
  }

  async get(id: string): Promise<ClientDTO> {
    const row = await this.prisma.client.findUnique({ where: { id }, include: clientInclude });
    if (!row) throw new NotFoundException('Cliente não encontrada');
    return toClientDTO(row);
  }

  async create(dto: CreateClientDto): Promise<ClientDTO> {
    const row = await this.prisma.client.create({
      data: {
        name: dto.name,
        phone: dto.phone ?? null,
        address: dto.address ?? null,
        notes: dto.notes ?? null,
        active: dto.active ?? true,
      },
      include: clientInclude,
    });
    return toClientDTO(row);
  }

  async update(id: string, dto: UpdateClientDto): Promise<ClientDTO> {
    const before = await this.prisma.client.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Cliente não encontrada');
    await this.prisma.client.update({ where: { id }, data: dto });
    if (dto.active !== undefined && dto.active !== before.active) {
      // Ativar/desativar: remove ou recria os atendimentos futuros das regras dela.
      await this.generation.regenerateClient(id);
    }
    return this.get(id);
  }

  async remove(id: string): Promise<{ ok: true }> {
    const history = await this.prisma.appointment.count({
      where: { clientId: id, OR: [{ status: 'FEITO' }, { paymentStatus: 'PAGO' }] },
    });
    if (history > 0) {
      throw new BadRequestException(
        'Essa cliente tem atendimentos concluídos ou pagos. Para não perder o histórico, desative em vez de excluir.',
      );
    }
    await this.prisma.client.delete({ where: { id } }).catch(() => {
      throw new NotFoundException('Cliente não encontrada');
    });
    return { ok: true };
  }
}
