export const AppointmentStatus = {
  AGENDADO: 'AGENDADO',
  FEITO: 'FEITO',
  CANCELADO: 'CANCELADO',
} as const;
export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const PaymentStatus = {
  PENDENTE: 'PENDENTE',
  PAGO: 'PAGO',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  PIX: 'PIX',
  DINHEIRO: 'DINHEIRO',
  TRANSFERENCIA: 'TRANSFERENCIA',
  OUTRO: 'OUTRO',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const ExpenseCategory = {
  GASOLINA: 'GASOLINA',
  PRODUTOS: 'PRODUTOS',
  ALIMENTACAO: 'ALIMENTACAO',
  TRANSPORTE: 'TRANSPORTE',
  OUTROS: 'OUTROS',
} as const;
export type ExpenseCategory = (typeof ExpenseCategory)[keyof typeof ExpenseCategory];

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  AGENDADO: 'Agendado',
  FEITO: 'Concluído',
  CANCELADO: 'Cancelado',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDENTE: 'Pendente',
  PAGO: 'Pago',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  PIX: 'Pix',
  DINHEIRO: 'Dinheiro',
  TRANSFERENCIA: 'Transferência',
  OUTRO: 'Outro',
};

export const EXPENSE_CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  GASOLINA: 'Gasolina',
  PRODUTOS: 'Produtos',
  ALIMENTACAO: 'Alimentação',
  TRANSPORTE: 'Transporte',
  OUTROS: 'Outros',
};
