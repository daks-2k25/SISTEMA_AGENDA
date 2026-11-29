const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 12345 -> "R$ 123,45" */
export function formatBRL(cents: number): string {
  return brl.format((cents || 0) / 100).replace(/\u00a0/g, ' ');
}

/** Igual a formatBRL, mas sem ",00" quando o valor é inteiro (bom para a Siri falar). */
export function formatBRLShort(cents: number): string {
  const s = formatBRL(cents);
  return s.endsWith(',00') ? s.slice(0, -3) : s;
}

/**
 * Converte texto digitado em centavos.
 * Aceita "1.234,56", "1234,5", "R$ 80", "80" (inteiro = reais).
 */
export function parseBRLToCents(input: string): number {
  if (!input) return 0;
  const clean = input.replace(/[^\d,.-]/g, '');
  if (!clean) return 0;
  let normalized = clean;
  if (clean.includes(',')) {
    normalized = clean.replace(/\./g, '').replace(',', '.');
  } else if ((clean.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(clean)) {
    normalized = clean.replace(/\./g, '');
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

/**
 * Máscara de digitação estilo "caixa de banco": cada dígito empurra da direita.
 * "8000" -> 8000 centavos (R$ 80,00).
 */
export function centsFromDigits(input: string): number {
  const digits = input.replace(/\D/g, '').slice(0, 11);
  return digits ? Number(digits) : 0;
}

export function sumCents(values: Array<number | null | undefined>): number {
  return values.reduce<number>((acc, v) => acc + (v || 0), 0);
}
