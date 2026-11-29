import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { HealthController } from './health/health.controller.js';
import { GenerationService } from './scheduling/generation.service.js';
import { HolidaysService } from './holidays/holidays.service.js';
import { HolidaysController } from './holidays/holidays.controller.js';
import { ClientsService } from './clients/clients.service.js';
import { ClientsController } from './clients/clients.controller.js';
import { RulesService } from './clients/rules.service.js';
import { RulesController } from './clients/rules.controller.js';
import { TimeOffService } from './timeoff/timeoff.service.js';
import { TimeOffController } from './timeoff/timeoff.controller.js';
import { AppointmentsService } from './appointments/appointments.service.js';
import { AppointmentsController } from './appointments/appointments.controller.js';
import { ExpensesService } from './finance/expenses.service.js';
import { FinanceService } from './finance/finance.service.js';
import { ExportService } from './finance/export.service.js';
import { FinanceController } from './finance/finance.controller.js';
import { CalendarController } from './integrations/calendar.controller.js';
import { PushService } from './integrations/push.service.js';
import { MessagesService } from './integrations/messages.service.js';
import { IntegrationsController } from './integrations/integrations.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // As envs já são carregadas pelo Next (apps/web/.env) ou pela Vercel.
      ignoreEnvFile: true,
      cache: true,
      validate: validateEnv,
    }),
    PrismaModule,
    AuthModule,
  ],
  controllers: [
    HealthController,
    HolidaysController,
    ClientsController,
    RulesController,
    TimeOffController,
    AppointmentsController,
    FinanceController,
    CalendarController,
    IntegrationsController,
  ],
  providers: [
    GenerationService,
    HolidaysService,
    ClientsService,
    RulesService,
    TimeOffService,
    AppointmentsService,
    ExpensesService,
    FinanceService,
    ExportService,
    PushService,
    MessagesService,
  ],
})
export class AppModule {}
