import { Injectable, NotFoundException } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import type { ExpenseDTO, ISODate } from '@app/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { fromDbDate, toDbDate } from '../common/dates.js';
import { IsISODateString } from '../common/validation.js';

const CATEGORIES = ['GASOLINA', 'PRODUTOS', 'ALIMENTACAO', 'TRANSPORTE', 'OUTROS'] as const;
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() ? value.trim() : null) : value;

export class CreateExpenseDto {
  @IsIn(CATEGORIES)
  category: (typeof CATEGORIES)[number];

  @IsISODateString()
  date: string;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @IsInt()
  @Min(1, { message: 'Digite o valor do gasto' })
  @Max(100_000_00)
  amountCents: number;
}

export class UpdateExpenseDto {
  @IsOptional()
  @IsIn(CATEGORIES)
  category?: (typeof CATEGORIES)[number];

  @IsOptional()
  @IsISODateString()
  date?: string;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100_000_00)
  amountCents?: number;
}

export function toExpenseDTO(e: {
  id: string;
  category: ExpenseDTO['category'];
  date: Date;
  description: string | null;
  amountCents: number;
}): ExpenseDTO {
  return {
    id: e.id,
    category: e.category,
    date: fromDbDate(e.date),
    description: e.description,
    amountCents: e.amountCents,
  };
}

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(from: ISODate, to: ISODate): Promise<ExpenseDTO[]> {
    const rows = await this.prisma.expense.findMany({
      where: { date: { gte: toDbDate(from), lte: toDbDate(to) } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map(toExpenseDTO);
  }

  async create(dto: CreateExpenseDto): Promise<ExpenseDTO> {
    const row = await this.prisma.expense.create({
      data: {
        category: dto.category,
        date: toDbDate(dto.date),
        description: dto.description ?? null,
        amountCents: dto.amountCents,
      },
    });
    return toExpenseDTO(row);
  }

  async update(id: string, dto: UpdateExpenseDto): Promise<ExpenseDTO> {
    const exists = await this.prisma.expense.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Gasto não encontrado');
    const row = await this.prisma.expense.update({
      where: { id },
      data: {
        category: dto.category,
        date: dto.date ? toDbDate(dto.date) : undefined,
        description: dto.description,
        amountCents: dto.amountCents,
      },
    });
    return toExpenseDTO(row);
  }

  async remove(id: string): Promise<{ ok: true }> {
    await this.prisma.expense.delete({ where: { id } }).catch(() => {
      throw new NotFoundException('Gasto não encontrado');
    });
    return { ok: true };
  }
}
