import { fmt, money } from './comum'


/**
 * A decisão de crédito, na coluna onde a ação foi disparada.
 *
 * Manchete sempre visível; o resto atrás de blocos recolhidos. Com tudo aberto o
 * trilho passa da altura do viewport e o apresentador precisa rolar para achar
 * "Close review" — que é justamente o que não pode acontecer numa demo.
 */
export function CaseCard({ info, detail, exposure }) {
  const empresas = detail?.companies ?? []
  return (
    <div className="case-card">
      <p className="case-line">
        <span className="badge badge-bad">revisão aberta</span> <code>{info.case_id}</code>
      </p>
      <dl className="case-grid">
        <div><dt>Empresas bloqueadas</dt><dd>{fmt(detail?.stats?.total ?? info.companies_blocked)}</dd></div>
        <div><dt>Exposições marcadas</dt><dd>{fmt(info.exposures_flagged)}</dd></div>
        <div><dt>Commit</dt><dd>{info.elapsed_ms} ms</dd></div>
        <div><dt>Garantia</dt><dd>{info.read_concern} / {info.write_concern}</dd></div>
      </dl>

      {empresas.length > 0 && (
        <details className="case-compliance">
          <summary>O que a transação mudou</summary>
          <div className="case-diff">
            {empresas.slice(0, 4).map((c) => (
              <p key={c._id} className="case-diff-row">
                <span className="grow">
                  {c.razao_social}
                  <em>{c.cnpj}{c.is_holding ? ' · holding' : ''}</em>
                </span>
                <s>ativa</s> <b>bloqueada</b>
              </p>
            ))}
            {empresas.length > 4 && (
              <p className="muted small">e mais {fmt(empresas.length - 4)} empresas</p>
            )}
            <p className="muted small">
              As três escritas — <code>companies.credit_status</code>,{' '}
              <code>credit_exposure.review_flag</code> e o registro da decisão — commitam juntas.
              Metade do grupo bloqueada com a outra metade liberada é pior do que não decidir: a mesa
              aprova pela porta que ficou aberta, e a auditoria não consegue reconstruir o que foi
              decidido.
            </p>
          </div>
        </details>
      )}

      {exposure && (
        <details className="case-compliance">
          <summary>Quanto vale esta decisão</summary>
          <div className="rows">
            <div className="row compliance">
              <span className="grow">
                <strong>Medido — a exposição do grupo</strong>
                <em>limite {money(exposure.limite, exposure.currency)} em {fmt(exposure.companies_with_credit)} empresas</em>
                <em>utilizado {money(exposure.utilizado, exposure.currency)}</em>
                <em className={exposure.vencido > 0 ? 'bad' : ''}>
                  vencido {money(exposure.vencido, exposure.currency)}
                </em>
                <em>de `credit_exposure`, não é projeção</em>
              </span>
            </div>
            <p className="muted small">
              A exposição é medida. Quanto vale pegar isso antes de aprovar é número do próprio
              banco — não estimamos perda evitada de propósito, pelo mesmo motivo que nenhum
              benchmark aqui é estimado.
            </p>
          </div>
        </details>
      )}
    </div>
  )
}

export function NodePanel({ node, neighbours, byId, pinned, currency, onPick, onUnpin }) {
  if (!node) {
    return (
      <p className="muted small">
        Passe o mouse num nó para isolar os vínculos dele, ou clique para fixar o detalhe aqui.
        Caixa é empresa, círculo é sócio pessoa física; a seta aponta de quem controla para quem é
        controlado.
      </p>
    )
  }
  const vizinhos = [...(neighbours.get(node.id) ?? [])]
  const empresa = node.kind === 'company'
  return (
    <div className="node-detail">
      <div className="node-head">
        <h3>{node.label}</h3>
        {pinned && (
          <button className="pin-chip" onClick={onUnpin} title="Soltar o nó">fixado ✕</button>
        )}
      </div>
      {empresa ? (
        <>
          {node.is_subject && <span className="badge badge-ok">solicitante</span>}
          {node.is_holding && <span className="badge badge-warn">holding</span>}
          {node.vencido > 0 && <span className="badge badge-bad">vencido</span>}
          {node.credit_status === 'under_review' && (
            <span className="badge badge-warn">em revisão · {node.case_id}</span>
          )}
          <dl>
            <div><dt>CNPJ</dt><dd>{node.cnpj}</dd></div>
            <div><dt>UF</dt><dd>{node.uf}</dd></div>
            <div><dt>Situação</dt><dd>{node.situacao}</dd></div>
            <div><dt>Porte</dt><dd>{node.porte}</dd></div>
            <div><dt>Atividade</dt><dd className="wrap">{node.activity}</dd></div>
            {/* "R$ 0" e "não tem crédito conosco" são coisas diferentes, e a
                distinção é a que o analista precisa: uma empresa sem relação de
                crédito não entra na exposição do grupo; uma com limite zerado
                entra. Mostrar zero nos dois casos confunde as duas. */}
            {/* Quem responde pela conta. É a pergunta que um gerente faz antes
                de qualquer número, e é o campo que liga os dois cenários da POV:
                a cadeia societária e a hierarquia comercial. */}
            {node.advisor && (
              <div>
                <dt>Assessor</dt>
                <dd>
                  {node.advisor.nome} <em className="muted">· {node.advisor.matricula}</em>
                </dd>
              </div>
            )}
            {node.rating ? (
              <>
                <div><dt>Rating</dt><dd>{node.rating}</dd></div>
                <div><dt>Limite</dt><dd>{money(node.limite, currency)}</dd></div>
                <div><dt>Utilizado</dt><dd>{money(node.utilizado, currency)}</dd></div>
                <div>
                  <dt>Vencido</dt>
                  <dd className={node.vencido > 0 ? 'bad' : ''}>{money(node.vencido, currency)}</dd>
                </div>
              </>
            ) : (
              <div><dt>Crédito</dt><dd>sem relação com este banco</dd></div>
            )}
          </dl>
        </>
      ) : (
        <>
          <span className="badge badge-warn">sócio pessoa física</span>
          <dl>
            <div><dt>Ocupação</dt><dd>{node.occupation ?? '—'}</dd></div>
            <div><dt>Faixa etária</dt><dd>{node.age_band ?? '—'}</dd></div>
            <div><dt>Faixa de renda</dt><dd>{node.income_band ?? '—'}</dd></div>
          </dl>
          <p className="muted small">
            Uma pessoa com participação em empresas de grupos diferentes é como um grupo oculto
            aparece — a cadeia societária chega nela, o cadastro da empresa não.
          </p>
        </>
      )}

      {vizinhos.length > 0 && (
        <>
          <h4>Vínculos diretos</h4>
          <div className="chips">
            {vizinhos.map((id) => {
              const v = byId.get(id)
              return (
                <button key={id} className={`chip ${v?.vencido > 0 ? 'chip-ring' : ''}`} onClick={() => onPick(id)}>
                  {v?.label ?? id.slice(0, 12)}
                </button>
              )
            })}
          </div>
        </>
      )}
      <code className="id">{node.id}</code>
      {pinned && (
        <p className="muted small">
          Nó fixado: passar o mouse no grafo continua isolando vínculos, mas não troca mais este
          painel.
        </p>
      )}
    </div>
  )
}

export function Metric({ k, v, tone }) {
  return (
    <div className={`metric ${tone ?? ''}`}>
      <span className="k">{k}</span>
      <span className="v">{v}</span>
    </div>
  )
}

export function metricTone(ms) {
  if (ms == null) return undefined
  if (ms < 500) return 'good'
  if (ms < 2000) return 'warn'
  return 'bad'
}

export function HealthBadge({ health }) {
  if (!health) return <span className="badge badge-warn">verificando…</span>
  if (health.status === 'ok') return <span className="badge badge-ok">✓ tudo pronto</span>
  if (health.status === 'offline') return <span className="badge badge-bad">✕ backend fora do ar</span>
  return <span className="badge badge-warn">⚠ degradado</span>
}

export function StatusLine({ ready, label, status }) {
  return (
    <p className="status-line">
      <span className={`badge ${ready ? 'badge-ok' : 'badge-warn'}`}>{label} {status ?? '—'}</span>
    </p>
  )
}

/**
 * Saturação, que não é indisponibilidade.
 *
 * O backend limita quantas consultas analíticas rodam ao mesmo tempo e recusa o
 * excedente com 429 em vez de enfileirar. Medido: sem esse limite, 64 clientes
 * simultâneos levavam a p95 da consulta da tela de 308 ms para 2 s. A tela diz o
 * que aconteceu, porque "tente de novo" e "está fora do ar" pedem reações
 * diferentes de quem está apresentando.
 */
export function Saturado({ d }) {
  return (
    <p className="notice notice-warn">
      Consulta analítica saturada — {d.hint ?? 'tente de novo em instantes.'} Recusar cedo é
      deliberado: preserva a latência da consulta interativa.
    </p>
  )
}

export function Degraded({ d, feature }) {
  return (
    <p className="notice notice-warn">
      {feature} indisponível (<code>{d.index ?? '—'}</code>: {d.status}). O traversal continua
      funcionando — a degradação é por recurso, não por tela.
    </p>
  )
}
