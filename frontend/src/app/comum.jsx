
export const DEPTHS = [1, 2, 3, 4, 5, 6]
export const TABS = [
  ['evidence', 'Resumo'],
  ['company', 'Empresa'],
  ['search', 'Busca'],
  ['semantic', 'Concentração'],
  ['visibility', 'Visibilidade'],
  ['alerts', 'Alertas'],
]

export const fmt = (n) => (n == null ? '—' : n.toLocaleString('pt-BR'))
export const money = (n, cur = 'R$') => `${cur} ${fmt(Math.round(n ?? 0))}`
// Valor compacto para a barra de métricas: numa tela de projetor "96M" é lido de
// relance e "96,326,588" não é. O número exato fica no cartão.
export const compact = (n) =>
  n == null ? '—' : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : Math.round(n)
