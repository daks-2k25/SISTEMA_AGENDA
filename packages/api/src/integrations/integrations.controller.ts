import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Type } from 'class-transformer';
import { IsOptional, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';
import type { FastifyRequest } from 'fastify';
import { formatBRLShort } from '@app/shared';
import { Public } from '../common/public.decorator.js';
import { publicOrigin } from '../common/http.js';
import type { Env } from '../config/env.js';
import { GenerationService } from '../scheduling/generation.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { PushService } from './push.service.js';
import { MessagesService } from './messages.service.js';
import { safeEqual } from './calendar.controller.js';

class PushKeysDto {
  @IsString()
  @MaxLength(200)
  p256dh: string;

  @IsString()
  @MaxLength(100)
  auth: string;
}

class SubscribeDto {
  @IsUrl({ require_tld: false })
  @MaxLength(1000)
  endpoint: string;

  @ValidateNested()
  @Type(() => PushKeysDto)
  keys: PushKeysDto;
}

class UnsubscribeDto {
  @IsOptional()
  @IsString()
  endpoint?: string;
}

@Controller()
export class IntegrationsController {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly push: PushService,
    private readonly messages: MessagesService,
    private readonly generation: GenerationService,
    private readonly appointments: AppointmentsService,
  ) {}

  /** Informações para as telas "Mais > Calendário / Lembretes / Siri" (precisa estar logada). */
  @Get('integrations')
  async info(@Req() req: FastifyRequest) {
    const origin = publicOrigin(req);
    const calendarToken = this.config.get('CALENDAR_TOKEN', { infer: true });
    const apiKey = this.config.get('SHORTCUTS_API_KEY', { infer: true });
    const calendarUrl = calendarToken ? `${origin}/api/calendar/${calendarToken}.ics` : null;
    return {
      calendar: {
        configured: !!calendarToken,
        httpsUrl: calendarUrl,
        webcalUrl: calendarUrl ? calendarUrl.replace(/^https?:\/\//, 'webcal://') : null,
      },
      push: {
        configured: this.push.isConfigured,
        publicKey: this.push.publicKey,
        devices: await this.push.count(),
      },
      shortcuts: {
        configured: !!apiKey,
        apiKey: apiKey ?? null,
        resumoMesUrl: `${origin}/api/shortcuts/resumo?periodo=mes`,
        resumoSemanaUrl: `${origin}/api/shortcuts/resumo?periodo=semana`,
        agendaHojeUrl: `${origin}/api/shortcuts/agenda?dia=hoje`,
        agendaAmanhaUrl: `${origin}/api/shortcuts/agenda?dia=amanha`,
      },
    };
  }

  // ---------- Web Push ----------

  @Post('push/subscribe')
  @HttpCode(200)
  async subscribe(@Body() dto: SubscribeDto, @Req() req: FastifyRequest) {
    await this.push.subscribe({
      endpoint: dto.endpoint,
      p256dh: dto.keys.p256dh,
      auth: dto.keys.auth,
      userAgent: (req.headers['user-agent'] as string | undefined)?.slice(0, 300) ?? null,
    });
    return { ok: true };
  }

  @Post('push/unsubscribe')
  @HttpCode(200)
  async unsubscribe(@Body() dto: UnsubscribeDto) {
    if (dto.endpoint) await this.push.unsubscribe(dto.endpoint);
    return { ok: true };
  }

  @Post('push/test')
  @HttpCode(200)
  async test() {
    const result = await this.push.sendToAll({
      title: 'Teste de lembrete',
      body: 'Tudo certo! Os lembretes estão funcionando. 🎉',
      tag: 'teste',
    });
    if (result.sent === 0) {
      throw new ServiceUnavailableException('Nenhum aparelho com lembretes ativos. Toque em "Ativar lembretes".');
    }
    return result;
  }

  // ---------- Vercel Cron (todo dia às 23:00 UTC = 20h em Brasília) ----------

  @Public()
  @Get('cron/daily')
  async daily(@Req() req: FastifyRequest) {
    const secret = this.config.get('CRON_SECRET', { infer: true });
    const auth = req.headers.authorization ?? '';
    if (!secret || !safeEqual(auth, `Bearer ${secret}`)) throw new UnauthorizedException();

    const generation = await this.generation.ensureAppointmentsUntil(undefined, { force: true });
    const notifications: string[] = [];
    if (this.push.isConfigured) {
      const reminder = await this.messages.tomorrowReminder();
      await this.push.sendToAll({ ...reminder, tag: 'amanha', url: '/agenda' });
      notifications.push(reminder.body);

      const pending = await this.appointments.pending();
      if (pending.totalCents > 0) {
        const body = `Você tem ${formatBRLShort(pending.totalCents)} a receber.`;
        await this.push.sendToAll({ title: 'A receber', body, tag: 'a-receber', url: '/a-receber' });
        notifications.push(body);
      }
    }
    return { ok: true, generated: generation.created, notifications };
  }

  // ---------- Siri / app Atalhos (texto simples) ----------

  private checkApiKey(req: FastifyRequest) {
    const expected = this.config.get('SHORTCUTS_API_KEY', { infer: true });
    const got = (req.headers['x-api-key'] as string | undefined) ?? '';
    if (!expected || !safeEqual(got, expected)) throw new UnauthorizedException('Chave inválida');
  }

  @Public()
  @Get('shortcuts/resumo')
  @Header('content-type', 'text/plain; charset=utf-8')
  async resumo(@Req() req: FastifyRequest, @Query('periodo') periodo?: string) {
    this.checkApiKey(req);
    return this.messages.summarySpeech(periodo === 'semana' ? 'semana' : 'mes');
  }

  @Public()
  @Get('shortcuts/agenda')
  @Header('content-type', 'text/plain; charset=utf-8')
  async agenda(@Req() req: FastifyRequest, @Query('dia') dia?: string) {
    this.checkApiKey(req);
    return this.messages.agendaSpeech(dia === 'hoje' ? 'hoje' : 'amanha');
  }
}
