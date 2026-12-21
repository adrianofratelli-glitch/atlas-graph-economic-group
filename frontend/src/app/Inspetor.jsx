import EvidencePanel from '../EvidencePanel'
import QueryDetails from '../QueryDetails'
import { TABS } from './comum'
import { NodePanel } from './paineis'
import { AbaBusca } from './AbaBusca'
import { AbaSemantica } from './AbaSemantica'
import { AbaVisibilidade } from './AbaVisibilidade'
import { AbaAlertas } from './AbaAlertas'

export function Inspetor({ s }) {
  const { group, caseInfo, alerts, conc, tab, setTab, setPicked, aponta, byId, neighbours, detail, pinned, exposure, technicalResult, technical } = s
  return (
    <aside className="inspector" aria-label="Detalhe e evidência">
      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-controls="painel-evidencias" id={`tab-${key}`} className="tab" aria-selected={tab === key} tabIndex={tab === key ? 0 : -1}
            onKeyDown={e => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
              e.preventDefault()
              const i = TABS.findIndex(t => t[0] === key)
              const next = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length
              setTab(TABS[next][0]); document.getElementById(`tab-${TABS[next][0]}`)?.focus()
            }} onClick={() => setTab(key)}>
            {label}
            {key === 'alerts' && alerts.length > 0 && <span className="tab-count">{alerts.length}</span>}
          </button>
        ))}
      </div>

      <div className="tab-body" role="tabpanel" id="painel-evidencias" aria-labelledby={`tab-${tab}`}>
        {tab === 'evidence' && <EvidencePanel group={group} concentration={conc} caseInfo={caseInfo} alerts={alerts} onPoint={aponta} />}
        {tab === 'company' && (
          <NodePanel
            node={detail}
            neighbours={neighbours}
            byId={byId}
            pinned={pinned}
            currency={exposure?.currency}
            onPick={setPicked}
            onUnpin={() => setPicked(null)}
          />
        )}

        {tab === 'search' && <AbaBusca s={s} />}

        {tab === 'semantic' && <AbaSemantica s={s} />}

        {tab === 'visibility' && <AbaVisibilidade s={s} />}

        {tab === 'alerts' && <AbaAlertas s={s} />}
      </div>

      <QueryDetails
        operation={technical?.operation}
        namespace={technical?.namespace}
        query={technical?.pipeline}
        note={technical?.note}
        metrics={tab !== 'evidence' && tab !== 'company' ? {elapsed_ms: technicalResult?.elapsed_ms, note: 'Tempo da aplicação; não é explain.'} : {
          round_trips: group?.stats?.round_trips,
          elapsed_ms: group?.stats?.elapsed_ms,
          truncated: group?.stats?.truncated,
          note: 'Tempo da aplicação, incluindo rede. Não é explain nem comprovação do índice escolhido.',
        }}
      />
    </aside>
  )
}
