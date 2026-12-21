import GraphCanvas from '../GraphCanvas'
import { fmt, compact } from './comum'
import { Metric, metricTone } from './paineis'

export function Palco({ s }) {
  const { group, busy, error, tab, picked, setPicked, destaque, setHovered, foraDoEscopo, stats, exposure } = s
  return (
    <section className="stage">
      <div className="metrics" role="group" aria-label="Métricas do grupo">
        <Metric k="Empresas" v={fmt(stats?.companies)} />
        <Metric k="Sócios" v={fmt(stats?.partners)} />
        <Metric k="Holdings" v={fmt((group?.nodes ?? []).filter((n) => n.is_holding).length)} />
        <Metric
          k="Limite do grupo"
          v={exposure ? `${exposure.currency} ${compact(exposure.limite)}` : '—'}
        />
        <Metric
          k="Vencido"
          v={exposure ? `${exposure.currency} ${compact(exposure.vencido)}` : '—'}
          tone={exposure?.vencido > 0 ? 'bad' : undefined}
        />
        <Metric k="Tempo" v={stats ? `${stats.elapsed_ms} ms` : '—'} tone={metricTone(stats?.elapsed_ms)} />
        <Metric k="Níveis" v={group?.depth ?? '—'} />
        <span className="spacer" />
        <span className="legend">
          <span><i className="dot" style={{ background: '#00ed64' }} /> solicitante</span>
          <span><i className="dot" style={{ background: 'rgba(4,152,236,.6)' }} /> holding</span>
          <span><i className="dot" style={{ background: '#ff6960' }} /> vencido</span>
          <span><i className="dot" style={{ background: 'rgba(255,192,16,.6)' }} /> sócio PF</span>
          <span><i className="dot dot-flagged" /> em revisão</span>
        </span>
      </div>

      <div className="canvas-wrap">
        {group?.nodes?.length ? (
          <GraphCanvas
            data={group}
            pinned={picked}
            onSelect={setPicked}
            onHover={setHovered}
            foraDoEscopo={tab === 'visibility' ? foraDoEscopo : null}
            destaque={destaque}
          />
        ) : (
          <div className="canvas empty">
            {busy ? 'resolvendo a cadeia…' : error ? error : 'Esta empresa não tem cadeia societária.'}
          </div>
        )}
        {stats?.truncated && (
          <p className="canvas-note">
            truncado em {fmt(stats.max_nodes)} nós — ver <code>LIMITATIONS.md</code>
          </p>
        )}
      </div>
    </section>
  )
}
