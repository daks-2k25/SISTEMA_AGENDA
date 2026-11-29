'use client';

import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type {
  AgendaResponse,
  AppointmentDTO,
  ClientDTO,
  ExpenseDTO,
  FinanceSummary,
  HolidayDTO,
  PaymentMethod,
  PendingResponse,
  RuleDTO,
  TimeOffDTO,
  TimeOffPreview,
} from '@app/shared';
import { toast } from 'sonner';
import { api, errorMessage } from './api';

export const keys = {
  appointments: ['appointments'] as const,
  agenda: (from: string, to: string) => ['appointments', from, to] as const,
  pending: ['pending'] as const,
  clients: ['clients'] as const,
  clientList: (search: string, status: string) => ['clients', 'list', search, status] as const,
  client: (id: string) => ['clients', id] as const,
  timeOffs: ['time-offs'] as const,
  finance: ['finance'] as const,
  summary: (from: string, to: string) => ['finance', 'summary', from, to] as const,
  expenses: (from: string, to: string) => ['finance', 'expenses', from, to] as const,
  integrations: ['integrations'] as const,
  holidays: (from: string, to: string) => ['holidays', from, to] as const,
};

// ---------- Queries ----------

export const useAgenda = (from: string, to: string) =>
  useQuery({ queryKey: keys.agenda(from, to), queryFn: () => api<AgendaResponse>(`/appointments?from=${from}&to=${to}`) });

export const usePending = () =>
  useQuery({ queryKey: keys.pending, queryFn: () => api<PendingResponse>('/appointments/pending') });

export const useClients = (search = '', status: 'active' | 'inactive' | 'all' = 'active') =>
  useQuery({
    queryKey: keys.clientList(search, status),
    queryFn: () => api<ClientDTO[]>(`/clients?status=${status}&search=${encodeURIComponent(search)}`),
  });

export const useClient = (id: string) =>
  useQuery({ queryKey: keys.client(id), queryFn: () => api<ClientDTO>(`/clients/${id}`), enabled: !!id });

export const useTimeOffs = () =>
  useQuery({ queryKey: keys.timeOffs, queryFn: () => api<TimeOffDTO[]>('/time-offs') });

export const useFinanceSummary = (from: string, to: string) =>
  useQuery({ queryKey: keys.summary(from, to), queryFn: () => api<FinanceSummary>(`/finance/summary?from=${from}&to=${to}`) });

export const useExpenses = (from: string, to: string) =>
  useQuery({ queryKey: keys.expenses(from, to), queryFn: () => api<ExpenseDTO[]>(`/expenses?from=${from}&to=${to}`) });

export const useHolidays = (from: string, to: string) =>
  useQuery({ queryKey: keys.holidays(from, to), queryFn: () => api<HolidayDTO[]>(`/holidays?from=${from}&to=${to}`) });

export interface IntegrationsInfo {
  calendar: { configured: boolean; httpsUrl: string | null; webcalUrl: string | null };
  push: { configured: boolean; publicKey: string | null; devices: number };
  shortcuts: {
    configured: boolean;
    apiKey: string | null;
    resumoMesUrl: string;
    resumoSemanaUrl: string;
    agendaHojeUrl: string;
    agendaAmanhaUrl: string;
  };
}

export const useIntegrations = () =>
  useQuery({ queryKey: keys.integrations, queryFn: () => api<IntegrationsInfo>('/integrations') });

// ---------- Helpers de cache ----------

export function invalidateMoney(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: keys.appointments });
  qc.invalidateQueries({ queryKey: keys.pending });
  qc.invalidateQueries({ queryKey: keys.finance });
}

function totalOf(a: Pick<AppointmentDTO, 'priceCents' | 'extras'>) {
  return a.priceCents + a.extras.reduce((acc, e) => acc + e.priceCents, 0);
}

/** Atualização otimista: aplica o patch em todas as agendas em cache. */
function patchAppointmentInCache(qc: QueryClient, id: string, patch: Partial<AppointmentDTO>) {
  qc.setQueriesData<AgendaResponse>({ queryKey: keys.appointments }, (old) =>
    old
      ? {
          ...old,
          appointments: old.appointments.map((a) => {
            if (a.id !== id) return a;
            const next = { ...a, ...patch };
            return { ...next, totalCents: totalOf(next) };
          }),
        }
      : old,
  );
  qc.setQueryData<PendingResponse>(keys.pending, (old) => {
    if (!old || patch.paymentStatus !== 'PAGO') return old;
    const groups = old.groups
      .map((g) => {
        const appointments = g.appointments.filter((a) => a.id !== id);
        return { ...g, appointments, totalCents: appointments.reduce((acc, a) => acc + a.totalCents, 0) };
      })
      .filter((g) => g.appointments.length);
    return { groups, totalCents: groups.reduce((acc, g) => acc + g.totalCents, 0) };
  });
}

// ---------- Ações de atendimento ----------

export type AppointmentAction =
  | { type: 'done' }
  | { type: 'undone' }
  | { type: 'quick-pix' }
  | { type: 'pay'; method: PaymentMethod; paidAt?: string }
  | { type: 'unpay' }
  | { type: 'cancel' }
  | { type: 'uncancel' };

const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

function optimisticPatch(a: AppointmentAction): Partial<AppointmentDTO> {
  switch (a.type) {
    case 'done':
      return { status: 'FEITO' };
    case 'undone':
      return { status: 'AGENDADO' };
    case 'quick-pix':
      return { status: 'FEITO', paymentStatus: 'PAGO', paymentMethod: 'PIX', paidAt: today() };
    case 'pay':
      return { status: 'FEITO', paymentStatus: 'PAGO', paymentMethod: a.method, paidAt: a.paidAt ?? today() };
    case 'unpay':
      return { paymentStatus: 'PENDENTE', paymentMethod: null, paidAt: null };
    case 'cancel':
      return { status: 'CANCELADO' };
    case 'uncancel':
      return { status: 'AGENDADO' };
  }
}

function request(id: string, a: AppointmentAction) {
  switch (a.type) {
    case 'done':
      return api<AppointmentDTO>(`/appointments/${id}/done`, { method: 'POST', body: {} });
    case 'undone':
      return api<AppointmentDTO>(`/appointments/${id}/undone`, { method: 'POST' });
    case 'quick-pix':
      return api<AppointmentDTO>(`/appointments/${id}/quick-pix`, { method: 'POST' });
    case 'pay':
      return api<AppointmentDTO>(`/appointments/${id}/payment`, {
        method: 'POST',
        body: { status: 'PAGO', method: a.method, paidAt: a.paidAt },
      });
    case 'unpay':
      return api<AppointmentDTO>(`/appointments/${id}/payment`, { method: 'POST', body: { status: 'PENDENTE' } });
    case 'cancel':
      return api<AppointmentDTO>(`/appointments/${id}/cancel`, { method: 'POST' });
    case 'uncancel':
      return api<AppointmentDTO>(`/appointments/${id}/uncancel`, { method: 'POST' });
  }
}

const SUCCESS: Record<AppointmentAction['type'], string> = {
  done: 'Marcado como concluído',
  undone: 'Voltou para agendado',
  'quick-pix': 'Concluído e pago no Pix',
  pay: 'Pagamento registrado',
  unpay: 'Pagamento desfeito',
  cancel: 'Atendimento cancelado',
  uncancel: 'Cancelamento desfeito',
};

export function useAppointmentAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: AppointmentAction }) => request(id, action),
    onMutate: async ({ id, action }) => {
      await qc.cancelQueries({ queryKey: keys.appointments });
      const snapshot = qc.getQueriesData({ queryKey: keys.appointments });
      const pendingSnapshot = qc.getQueryData(keys.pending);
      patchAppointmentInCache(qc, id, optimisticPatch(action));
      return { snapshot, pendingSnapshot };
    },
    onError: (err, _vars, ctx) => {
      ctx?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
      if (ctx?.pendingSnapshot) qc.setQueryData(keys.pending, ctx.pendingSnapshot);
      toast.error(errorMessage(err));
    },
    onSuccess: (_data, { action }) => toast.success(SUCCESS[action.type]),
    onSettled: () => invalidateMoney(qc),
  });
}

/** Mutação genérica com toast e invalidação. */
export function useApiMutation<TVars, TResult = unknown>(
  fn: (vars: TVars) => Promise<TResult>,
  opts: { success?: string | ((r: TResult) => string | null); invalidate?: ReadonlyArray<readonly unknown[]> } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (result) => {
      const msg = typeof opts.success === 'function' ? opts.success(result) : opts.success;
      if (msg) toast.success(msg);
      (opts.invalidate ?? [keys.appointments, keys.pending, keys.finance, keys.clients]).forEach((queryKey) =>
        qc.invalidateQueries({ queryKey }),
      );
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export type RuleMutationResult = {
  rule: RuleDTO | null;
  regeneration: { created: number; deleted: number; skipped: Array<{ ruleId: string; date: string }> };
};

export type { TimeOffPreview };
