import { fmt, money } from './comum'
import { StatusLine, Degraded } from './paineis'

export function AbaBusca({ s }) {
  const { searchRequest, health, busy, search, setSearch, destaque, aponta, exposure, doSearch, searchReady } = s
  return (
    <>
      <StatusLine
        ready={searchReady}
        label="Atlas Search"
        status={Object.values(health?.checks?.search_index ?? {})[0]}
      />
      <p className="muted small">
        Razão social se escreve de muitos jeitos, e igualdade exata trata as variações
        como empresas diferentes — é assim que um grupo passa despercebido. Sócios pessoa
        física também entram na busca: descobrir um grupo costuma começar pelo nome de uma
        pessoa, não por um CNPJ. Cada resultado diz se já está no grupo que está na tela.
      </p>
      <form onSubmit={doSearch} className="inline-form">
        <input
          type="text"
          value={search.q}
          onChange={(e) => { ++searchRequest.current; setSearch((p) => ({ ...p, q: e.target.value, out: null, loading: false })) }}
          aria-label="Razão social"
          placeholder="ex.: parte do nome do solicitante"
        />
        <button className="btn btn-ghost" disabled={busy || search.loading || !searchReady || !search.q.trim()}>Buscar</button>
      </form>
      {/* Escopo é o padrão. Abrir para a base inteira é o gesto de
          entity resolution — procurar uma empresa que **ainda não** está
          no grafo e talvez pertença ao grupo. Deixar isso ligado por
          padrão enchia a lista de homônimos sem relação com a tela. */}
      <label className="check-line">
        <input
          type="checkbox"
          checked={search.todaBase}
          onChange={(e) => { ++searchRequest.current; setSearch((p) => ({ ...p, todaBase: e.target.checked, out: null, loading: false })) }}
        />
        procurar em toda a base (fora do grupo em tela)
      </label>
      {search.loading && <p role="status" className="muted small">Buscando…</p>}
      {search.degraded && <Degraded d={search.degraded} feature="Atlas Search" />}
      {search.out && (
        <div className="rows">
          {search.out.warnings?.length > 0 && <p className="notice notice-warn">A busca de sócios está indisponível. Os resultados de empresas continuam disponíveis.</p>}
          <p className="muted small">{search.out.score_note}</p>
          {search.out.results.length === 0 && (
            <p className="muted small">
              Nada com esse nome no grupo em tela.{' '}
              {!search.todaBase && 'Marque "procurar em toda a base" para olhar fora dele.'}
            </p>
          )}
          {search.out.results.map((r) => (
            <button
              type="button"
              className={`row as-button ${r.in_group ? 'hit' : ''} ${
                destaque?.has(r._id) ? 'apontado' : ''
              }`}
              key={r._id}
              // Fora do grupo não existe no grafo: não há o que apontar,
              // e piscar o grafo inteiro seria pior do que não reagir.
              onClick={() => r.in_group && aponta([r._id])}
            >
              <span className="grow">
                {r.label}
                <em>
                  <span className={r.in_group ? 'tag tag-in' : 'tag'}>
                    {r.in_group ? 'no grupo' : 'fora'}
                  </span>
                  <span className="tag">{r.kind === 'person' ? 'sócio' : 'empresa'}</span>
                  {r.kind === 'company' ? `${r.cnpj} · ${r.uf} · ${r.situacao}` : r.occupation}
                </em>
                {r.kind === 'company' ? (
                  <em>
                    {r.rating ? `rating ${r.rating} · ` : 'sem crédito no banco · '}
                    limite {money(r.limite, exposure?.currency)}
                    {r.vencido > 0 ? ` · vencido ${money(r.vencido, exposure?.currency)}` : ''}
                  </em>
                ) : (
                  // Quantas empresas o sócio controla é o número que diz
                  // se vale olhar: sete em grupos diferentes é uma
                  // pergunta, uma é cadastro.
                  <em>
                    participa de {fmt(r.companies)}{' '}
                    {r.companies === 1 ? 'empresa' : 'empresas'} · {r.age_band} ·{' '}
                    {r.income_band}
                  </em>
                )}
              </span>
              <span className="score">{r.score?.toFixed(2)}</span>
            </button>
          ))}
          <p className="muted small">
            {search.out.companies_found} empresas · {search.out.people_found} sócios ·{' '}
            {search.out.elapsed_ms} ms
          </p>
        </div>
      )}
    </>
  )
}
