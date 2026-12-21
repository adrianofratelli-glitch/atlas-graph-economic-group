import { HealthBadge } from './app/paineis'
import { useGrafoEconomico } from './app/useGrafoEconomico'
import { Trilho } from './app/Trilho'
import { Palco } from './app/Palco'
import { Inspetor } from './app/Inspetor'

export default function App() {
  const s = useGrafoEconomico()
  const { health } = s

  return (
    <div className="app" data-pov-shell>
      <a className="pov-skip-link" href="#conteudo-principal">Pular para o conteúdo</a>

      <header className="topbar">
        <span className="brand"><svg className="mongo-mark" aria-hidden="true" viewBox="0 0 32 32" width="22" height="22"><path d="M16 5c4 5 6 8.4 6 12.1 0 3.6-2.4 6.4-5.2 7.2l-.8 2.7-.8-2.7C12.4 23.5 10 20.7 10 17.1 10 13.4 12 10 16 5z" fill="currentColor" /></svg> Grupo econômico &amp; risco de crédito</span>
        <span className="thesis">
          A empresa parece pequena sozinha. <em>O grupo econômico dela não.</em>
        </span>
        <span className="spacer" />
        <span className="hint">$graphLookup · Atlas Search · ACID · Change Streams</span>
        <a className="evidence-link" href="/evidence">Evidências técnicas</a>
        <HealthBadge health={health} />
      </header>

      <main className="body" id="conteudo-principal" tabIndex={-1}>
        <Trilho s={s} />

        <Palco s={s} />

        <Inspetor s={s} />
      </main>
    </div>
  )
}
