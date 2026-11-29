import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { addDaysISO, endOfWeekISO, startOfWeekISO, todayISO } from '@app/shared';
import { optionalISODate } from '../common/http.js';
import { AppointmentsService } from './appointments.service.js';
import {
  CreateAppointmentDto,
  DoneDto,
  PayManyDto,
  PaymentDto,
  RescheduleDto,
  UpdateAppointmentDto,
} from './appointments.dto.js';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  list(@Query('from') fromQ?: string, @Query('to') toQ?: string) {
    const today = todayISO();
    const from = optionalISODate(fromQ, 'from') ?? startOfWeekISO(today);
    let to = optionalISODate(toQ, 'to') ?? endOfWeekISO(today);
    if (to > addDaysISO(from, 120)) to = addDaysISO(from, 120);
    return this.appointments.list(from, to);
  }

  @Get('pending')
  pending() {
    return this.appointments.pending();
  }

  @Post('pay-many')
  @HttpCode(200)
  payMany(@Body() dto: PayManyDto) {
    return this.appointments.payMany(dto);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.appointments.get(id);
  }

  @Post()
  create(@Body() dto: CreateAppointmentDto) {
    return this.appointments.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAppointmentDto) {
    return this.appointments.update(id, dto);
  }

  @Post(':id/reschedule')
  @HttpCode(200)
  reschedule(@Param('id') id: string, @Body() dto: RescheduleDto) {
    return this.appointments.reschedule(id, dto);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@Param('id') id: string) {
    return this.appointments.cancel(id);
  }

  @Post(':id/uncancel')
  @HttpCode(200)
  uncancel(@Param('id') id: string) {
    return this.appointments.uncancel(id);
  }

  @Post(':id/done')
  @HttpCode(200)
  done(@Param('id') id: string, @Body() dto: DoneDto) {
    return this.appointments.markDone(id, dto ?? {});
  }

  @Post(':id/undone')
  @HttpCode(200)
  undone(@Param('id') id: string) {
    return this.appointments.markUndone(id);
  }

  @Post(':id/payment')
  @HttpCode(200)
  payment(@Param('id') id: string, @Body() dto: PaymentDto) {
    return this.appointments.payment(id, dto);
  }

  @Post(':id/quick-pix')
  @HttpCode(200)
  quickPix(@Param('id') id: string) {
    return this.appointments.quickPix(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.appointments.remove(id);
  }
}
