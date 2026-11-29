import { Controller, Get } from '@nestjs/common';
import { todayISO } from '@app/shared';
import { Public } from '../common/public.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async health() {
    let database: 'ok' | 'erro' = 'ok';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'erro';
    }
    const g = globalThis as unknown as { __nestBootedAt?: string };
    return {
      status: 'ok',
      database,
      today: todayISO(),
      timezone: 'America/Sao_Paulo',
      bootedAt: g.__nestBootedAt ?? null,
    };
  }
}
