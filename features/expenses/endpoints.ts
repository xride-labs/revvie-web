export const EXPENSE_ENDPOINTS = {
  list: '/expenses',
  create: '/expenses',
  splits: '/expenses/splits',
  settleSplit: (id: string) => `/expenses/splits/${id}/settle`,
  /** PATCH (creator only; amount locked once the expense has splits) / DELETE (splits cascade). */
  detail: (id: string) => `/expenses/${id}`,
} as const
