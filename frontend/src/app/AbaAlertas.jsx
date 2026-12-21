import { money } from './comum'
import { StatusLine } from './paineis'

export function AbaAlertas({ s }) {
  const { streamState, health, group, alerts, aponta, exposure } = s
  return (
    <>
      <p className="small muted" role="status">Canal de eventos: {streamState}. Após reconexão, atualize a consulta para conferir o estado do caso.</p>
      <StatusLine
        ready={health?.checks?.change_stream?.running}
        label="Change Stream"
        status={health?.checks?.change_stream?.running ? 'READY' : 'stopped'}
      />
      {alerts.length === 0 ? (
        <p className="muted small">
          Nada ainda. Abra uma revisão de crédito sobre o grupo: a transação marca as
          empresas, o change stream acorda e o evento chega aqui sem polling — e encerrar
          a revisão devolve a contrapartida pelo mesmo caminho.
        </p>
      ) : (
        alerts.map((a) =>
          a.type === 'review_closed' ? (
            <div className="alert alert-check" key={`${a.case_id}-closed-${a.at}`}>
              <strong>Revisão encerrada</strong> — {a.companies} empresas voltaram a ativo
              <em>
                caso {a.case_id} · evento em {a.stream_ms} ms ·{' '}
                {new Date(a.at).toLocaleTimeString('pt-BR')}
              </em>
            </div>
          ) : (
            <button
              type="button"
              className="alert as-button"
              key={`${a.case_id}-open-${a.at}`}
              onClick={() => aponta((group?.nodes ?? []).filter(n => n.case_id === a.case_id).map(n => n.id))}
            >
              <strong>{a.companies} empresas</strong> entraram sob revisão de crédito
              <em>
                exposição sob revisão: limite{' '}
                {money(a.under_review_limite, exposure?.currency)}
                {a.under_review_vencido > 0
                  ? ` · vencido ${money(a.under_review_vencido, exposure?.currency)}`
                  : ''}
              </em>
              <em>
                caso {a.case_id} · evento em {a.stream_ms} ms, soma em {a.lookup_ms} ms ·{' '}
                {new Date(a.at).toLocaleTimeString('pt-BR')}
              </em>
            </button>
          )
        )
      )}
    </>
  )
}
