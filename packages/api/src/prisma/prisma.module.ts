import { Global, Module } from '@nestjs/common';
import { PrismaService, getPrismaClient } from './prisma.service.js';

@Global()
@Module({
  providers: [{ provide: PrismaService, useFactory: () => getPrismaClient() }],
  exports: [PrismaService],
})
export class PrismaModule {}
