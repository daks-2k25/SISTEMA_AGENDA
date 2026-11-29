import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import { RulesService } from './rules.service.js';
import { CreateRuleDto, UpdateRuleDto } from './clients.dto.js';

@Controller()
export class RulesController {
  constructor(private readonly rules: RulesService) {}

  @Post('clients/:clientId/rules')
  create(@Param('clientId') clientId: string, @Body() dto: CreateRuleDto) {
    return this.rules.create(clientId, dto);
  }

  @Patch('rules/:id')
  update(@Param('id') id: string, @Body() dto: UpdateRuleDto) {
    return this.rules.update(id, dto);
  }

  @Delete('rules/:id')
  remove(@Param('id') id: string) {
    return this.rules.remove(id);
  }
}
