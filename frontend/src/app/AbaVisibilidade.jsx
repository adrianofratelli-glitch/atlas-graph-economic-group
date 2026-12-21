import { fmt, money } from './comum'
import { Saturado } from './paineis'

export function AbaVisibilidade({ s }) {
  const { group, destaque, vis, setVis, cobertura, aponta } = s
  return (
    <>
      <p className="muted small">
        Quem enxerga quais contas é um traversal, não uma lista guardada. A árvore em{' '}
        <code>advisors.reports_to</code> é a fonte da verdade, e o escopo é derivado dela na
        hora da consulta — um gerente alcança todos os assessores abaixo dele, um assessor
        alcança só a própria carteira. Uma lista de visibilidade pré-calculada desatualiza a
        cada troca de carteira; aqui o alcance é recalculado. Esta é uma simulação de perfis, sem autenticação ou autorização global: o grafo completo continua visível.
      </p>
      <div className="rows">
        {vis.roster.map((u) => (
          <button
            key={u._id}
            className={`row as-button ${vis.user === u._id ? 'hit' : ''}`}
            aria-pressed={vis.user === u._id}
            onClick={() => {
              setVis((v) => ({ ...v, user: u._id }))
              // Selecionar já esmaece o que está fora do escopo; apontar
              // mostra **quais empresas deste grupo** são desta pessoa.
              // Um assessor com 8 de 25 é uma frase; ver as 8 acesas é
              // o argumento.
              aponta(
                (group?.nodes ?? [])
                  .filter((n) => n.kind === 'company' && n.advisor_id === u._id)
                  .map((n) => n.id)
              )
            }}
          >
            <span className="grow">
              {u.nome}
              <em>
                {u.papel} · {u.matricula} · {u.regiao}
              </em>
            </span>
          </button>
        ))}
      </div>
      {vis.loading && <p role="status">Calculando o alcance…</p>}
      {vis.error && !vis.saturado && <p className="notice notice-warn">{vis.error}</p>}
      {vis.saturado && <Saturado d={vis.saturado} />}
      {vis.out && cobertura && (
        <p className={`notice ${cobertura.dentro === cobertura.total ? 'notice-ok' : 'notice-warn'}`}>
          Neste grupo econômico, <b>{cobertura.dentro} de {cobertura.total}</b> empresas
          estão no escopo deste usuário
          {cobertura.assessores > 1 && (
            <> — o grupo é atendido por {cobertura.assessores} assessores</>
          )}
          . As fora do escopo aparecem esmaecidas no grafo.
        </p>
      )}
      {vis.check && (
        <p className={`notice ${vis.check.allowed ? 'notice-ok' : 'notice-bad'}`}>
          {vis.check.allowed ? 'Visível' : 'Não visível'}: {vis.check.razao_social} —{' '}
          {vis.check.reason}. A conta é do assessor {vis.check.owner?.nome} (
          {vis.check.owner?.papel}).
        </p>
      )}
      {vis.out && (
        <div className="rows">
          <p className="notice notice-ok">
            <b>{vis.out.scope.advisors}</b>{' '}
            {vis.out.scope.advisors === 1 ? 'pessoa' : 'pessoas'} no escopo ·{' '}
            {fmt(vis.out.portfolio.companies_with_credit)} contas com crédito · limite{' '}
            {money(vis.out.portfolio.limite, vis.out.portfolio.currency)}
            {vis.out.portfolio.vencido > 0 && (
              <> · vencido {money(vis.out.portfolio.vencido, vis.out.portfolio.currency)}</>
            )}
          </p>
          {vis.out.portfolio.top.slice(0, 8).map((c) => {
            const noGrafo = (group?.nodes ?? []).some((n) => n.id === c.id)
            return (
            <button
              type="button"
              className={`row as-button ${destaque?.has(c.id) ? 'apontado' : ''}`}
              key={c.id}
              onClick={() => noGrafo && aponta([c.id])}
              title={noGrafo ? 'Apontar no grafo' : 'Esta conta não está no grupo em tela'}
            >
              <span className="grow">
                {c.razao_social}
                <em>
                  {c.cnpj} · {c.uf} · {c.rating ?? 'sem rating'}
                </em>
              </span>
              <span className="score">{money(c.utilizado, vis.out.portfolio.currency)}</span>
            </button>
            )
          })}
          <p className="muted small">
            Uma agregação: $graphLookup descendo a árvore e a carteira somada no servidor.{' '}
            {vis.out.elapsed_ms} ms
          </p>
        </div>
      )}
    </>
  )
}
