import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { IsISODateString, IsTimeString } from '../common/validation.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() ? value.trim() : null) : value;

export class CreateClientDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Digite o nome' })
  @MaxLength(120)
  name: string;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  address?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(4000)
  notes?: string | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateClientDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Digite o nome' })
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  address?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(4000)
  notes?: string | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ExtraInputDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Digite o nome do extra' })
  @MaxLength(80)
  description: string;

  @IsInt()
  @Min(0)
  @Max(100_000_00)
  priceCents: number;
}

export class CreateRuleDto {
  @IsInt()
  @Min(0)
  @Max(6)
  weekday: number;

  @IsInt()
  @IsIn([1, 2, 3, 4], { message: 'intervalWeeks deve ser 1, 2, 3 ou 4' })
  intervalWeeks: number;

  @IsOptional()
  @IsISODateString()
  anchorDate?: string;

  @IsTimeString()
  startTime: string;

  @IsInt()
  @Min(0)
  @Max(100_000_00)
  priceCents: number;

  @IsOptional()
  @IsISODateString()
  startDate?: string;

  @IsOptional()
  @Transform(emptyToNull)
  @IsISODateString()
  endDate?: string | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ExtraInputDto)
  extras?: ExtraInputDto[];
}

export class UpdateRuleDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(6)
  weekday?: number;

  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4])
  intervalWeeks?: number;

  @IsOptional()
  @IsISODateString()
  anchorDate?: string;

  @IsOptional()
  @IsTimeString()
  startTime?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000_00)
  priceCents?: number;

  @IsOptional()
  @IsISODateString()
  startDate?: string;

  @IsOptional()
  @Transform(emptyToNull)
  @IsISODateString()
  endDate?: string | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ExtraInputDto)
  extras?: ExtraInputDto[];
}
