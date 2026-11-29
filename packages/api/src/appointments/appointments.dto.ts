import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsISODateString, IsTimeString } from '../common/validation.js';
import { ExtraInputDto } from '../clients/clients.dto.js';

const METHODS = ['PIX', 'DINHEIRO', 'TRANSFERENCIA', 'OUTRO'] as const;
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() ? value.trim() : null) : value;

export class CreateAppointmentDto {
  @IsString()
  clientId: string;

  @IsISODateString()
  date: string;

  @IsTimeString()
  startTime: string;

  @IsInt()
  @Min(0)
  @Max(100_000_00)
  priceCents: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ExtraInputDto)
  extras?: ExtraInputDto[];

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}

export class UpdateAppointmentDto {
  @IsOptional()
  @IsTimeString()
  startTime?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000_00)
  priceCents?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ExtraInputDto)
  extras?: ExtraInputDto[];

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}

export class RescheduleDto {
  @IsISODateString()
  date: string;

  @IsOptional()
  @IsTimeString()
  startTime?: string;
}

export class PaymentDto {
  @IsIn(['PAGO', 'PENDENTE'])
  status: 'PAGO' | 'PENDENTE';

  @IsOptional()
  @IsIn(METHODS)
  method?: (typeof METHODS)[number];

  @IsOptional()
  @IsISODateString()
  paidAt?: string;
}

export class DoneDto {
  @IsOptional()
  @IsIn(METHODS)
  paidWith?: (typeof METHODS)[number];
}

export class PayManyDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  ids: string[];

  @IsIn(METHODS)
  method: (typeof METHODS)[number];

  @IsOptional()
  @IsISODateString()
  paidAt?: string;
}
