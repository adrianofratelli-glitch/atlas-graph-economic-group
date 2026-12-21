import { money } from './comum'
import { StatusLine, Saturado, Degraded } from './paineis'

export function AbaSemantica({ s }) {
  const { group, conc, destaque, aponta, idx, vectorReady } = s
  return (
    <>
      <StatusLine
        ready={vectorReady}
        label="Vector Search"
        status={Object.values(idx)[2]}
      />
      <p className="muted small">
        Vários CNAEs diferentes parecem diversificação, e diversificação é o que dilui
        risco de crédito. Mas &quot;construção de edifícios residenciais&quot;, &quot;obras
        de alvenaria e acabamento&quot; e &quot;serviços de engenharia e projeto de obras&quot;
        são três códigos e um negócio só. Comparar código não pega isso. Comparar palavra
        também falha: a primeira não divide termo nenhum com as outras duas. Comparar
        significado pega.
      </p>
      {conc.saturado && <Saturado d={conc.saturado} />}
      {conc.degraded && <Degraded d={conc.degraded} feature="Vector Search" />}
      {conc.loading && <p className="muted small">lendo o grupo…</p>}
      {conc.out?.empty && <p className="muted small">{conc.out.reason}</p>}
      {conc.out && !conc.out.empty && (
        <div className="rows">
          <p
            className={
              conc.out.dominant_block_share > 0.5 ? 'notice notice-bad' : 'notice notice-ok'
            }
          >
            <b>{Math.round(conc.out.dominant_block_share * 100)}% do limite</b> no bloco semelhante à atividade principal, entre {conc.out.cnae_count} descrições de atividade.

          </p>
          {conc.out.activities.map((a) => {
            const equivalente = conc.out.equivalent_to_dominant.find(
              (e) => e.activity === a.activity
            )
            // As empresas daquela atividade, no grafo em tela.
            const dela = (group?.nodes ?? [])
              .filter((n) => n.kind === 'company' && n.activity === a.activity)
              .map((n) => n.id)
            const apontado = dela.length > 0 && dela.every((id) => destaque?.has(id))
            return (
              <button
                type="button"
                className={`row as-button ${equivalente ? 'hit' : ''} ${
                  apontado ? 'apontado' : ''
                }`}
                key={a.activity}
                onClick={() => aponta(dela)}
              >
                <span className="grow">
                  {a.activity}
                  <em>
                    {equivalente && (
                      <span className="tag tag-in">semelhante à principal</span>
                    )}
                    {a.companies} {a.companies === 1 ? 'empresa' : 'empresas'} ·{' '}
                    {Math.round(a.share * 100)}% do limite
                  </em>
                  <em className={a.vencido > 0 ? 'bad' : ''}>
                    limite {money(a.limite, conc.out.currency)}
                    {a.vencido > 0 ? ` · vencido ${money(a.vencido, conc.out.currency)}` : ''}
                  </em>
                </span>
                {equivalente?.score != null && (
                  <span className="score">{equivalente.score.toFixed(2)}</span>
                )}
              </button>
            )
          })}
          <p className="muted small">
            Similaridade ≥ {conc.out.threshold} inclui a atividade neste bloco.
            Calibrado neste dado, não é um limiar universal — o score de cada par aparece
            para o número não virar caixa-preta. Não estima todos os negócios nem o maior bloco global. {conc.out.elapsed_ms} ms · {conc.out.model}
          </p>
        </div>
      )}
    </>
  )
}
