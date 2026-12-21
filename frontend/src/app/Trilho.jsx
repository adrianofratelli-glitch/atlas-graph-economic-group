import { DEPTHS, money } from './comum'
import { CaseCard } from './paineis'

export function Trilho({ s }) {
  const { writing, startupError, setStartupVersion, entry, cnpj, setCnpj, depth, setDepth, group, busy, error, caseInfo, caseDetail, solicitanteNiveis, carrega, companyIds, exposure, subject, doReview, doClose, doReset } = s
  return (
    <aside className="rail" aria-label="Controles">
      {(startupError || error) && <div className="block" role="alert"><p className="notice notice-bad">{startupError || error}</p><button className="btn btn-ghost" disabled={busy || writing} onClick={() => { setStartupVersion(v => v + 1); carrega(cnpj, depth) }}>Tentar novamente</button></div>}
      <section className="block">
        <h2>Solicitante de crédito</h2>
        <select disabled={writing} value={cnpj} onChange={(e) => setCnpj(e.target.value)} aria-label="Empresa em análise">
          <optgroup label="Pedidos de crédito">
            {(entry?.applicants ?? []).map((a) => (
              <option key={a.cnpj} value={a.cnpj}>
                {a.razao_social}
                {a.group_levels ? ` — ${a.group_levels} ${a.group_levels === 1 ? 'nível' : 'níveis'}` : ''}
              </option>
            ))}
          </optgroup>
          <optgroup label="Sem grupo econômico (controle)">
            {(entry?.control ?? []).map((c) => (
              <option key={c.cnpj} value={c.cnpj}>{c.razao_social}</option>
            ))}
          </optgroup>
        </select>
        {subject && (
          <p className="muted small">
            CNPJ <code>{subject.cnpj}</code> · sozinha: rating {subject.rating ?? '—'} ·
            limite {money(subject.limite, exposure?.currency)} · vencido{' '}
            <b className={subject.vencido > 0 ? 'bad' : ''}>{money(subject.vencido, exposure?.currency)}</b>
          </p>
        )}
      </section>

      <section className="block">
        <h2>Níveis societários</h2>
        <div className="depth-row" role="group" aria-label="Profundidade do traversal">
          {DEPTHS.map((d) => (
            <button key={d} disabled={writing} className="depth-btn" aria-pressed={depth === d} onClick={() => setDepth(d)}>
              {d}
            </button>
          ))}
        </div>
        <p className="muted small">
          Cada solicitante da lista pertence a um grupo com profundidade diferente
          {solicitanteNiveis ? ` — este tem ${solicitanteNiveis}` : ''}. Subir além do fundo da
          árvore devolve o mesmo grupo: é o traversal terminando, não a consulta falhando. A
          maioria das consultas reais resolve entre 2 e 4.
        </p>
      </section>

      <section className="block block-action">
        <h2>Decisão de crédito</h2>
        {!caseInfo && (
          <button
            className="btn btn-primary btn-block"
            onClick={doReview}
            disabled={busy || writing || !group?.investigation?.review_allowed}
          >
            Abrir revisão sobre {companyIds.length || 0} empresas
          </button>
        )}

        {!caseInfo && group && !group.investigation?.review_allowed && <p className="small notice notice-warn">Alcance parcial. Amplie os níveis para habilitar a revisão.</p>}
        <button className="btn btn-ghost btn-block" disabled={busy || writing || !cnpj} onClick={() => carrega(cnpj, depth)}>Atualizar consulta</button>
        {caseInfo && <CaseCard info={caseInfo} detail={caseDetail} exposure={caseDetail?.case?.group_exposure ?? caseInfo.group_exposure ?? exposure} />}

        <div className="btn-row">
          <button className="btn btn-ghost" disabled={busy || writing || !caseInfo} onClick={doClose}>
            Encerrar revisão
          </button>
          <button className="btn btn-ghost" disabled={busy || writing} onClick={doReset}>
            Reiniciar demo
          </button>
        </div>
      </section>
    </aside>
  )
}
