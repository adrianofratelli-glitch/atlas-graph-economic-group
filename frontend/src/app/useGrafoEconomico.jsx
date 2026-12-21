import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { api } from '../api'

// Estado, cargas e ações da tela, sem mudança: as seções leem daqui.
export function useGrafoEconomico() {
  const groupRequest = useRef(0)
  const searchRequest = useRef(0)
  const mutationLock = useRef(false)
  const [writing, setWriting] = useState(false)
  const [startupError, setStartupError] = useState(null)
  const [startupVersion, setStartupVersion] = useState(0)
  const [streamState, setStreamState] = useState('conectando')
  const [health, setHealth] = useState(null)
  const [entry, setEntry] = useState(null)
  const [cnpj, setCnpj] = useState('')
  const [depth, setDepth] = useState(3)
  const [group, setGroup] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [caseInfo, setCaseInfo] = useState(null)
  const [caseDetail, setCaseDetail] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [search, setSearch] = useState({ q: '', out: null, degraded: null, todaBase: false })
  const [conc, setConc] = useState({ out: null, degraded: null, saturado: null, loading: false })
  const [tab, setTab] = useState('evidence')
  const [picked, setPicked] = useState(null)
  // O que uma aba lateral está apontando no grafo.
  //
  // Clicar num resultado tinha de fazer o apresentador procurar o nó com o dedo
  // na tela. Agora a lista aponta: o conjunto destacado ganha borda, o resto
  // apaga, e o canvas enquadra o que foi apontado.
  const [destaque, setDestaque] = useState(null)
  // Hierarquia comercial. `vis.user` é quem está olhando; tudo o mais é derivado
  // disso no servidor — a tela nunca monta a lista de contas visíveis.
  const [vis, setVis] = useState({ roster: [], user: null, out: null, check: null })
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    let active = true
    setStartupError(null)
    api.health().then(h => active && setHealth(h)).catch(() => active && setHealth({ status: 'offline' }))
    api.entryPoints().then(e => {
      if (!active) return
      setEntry(e)
      if (!e.applicants?.length) setStartupError('Nenhum caso preparado está disponível.')
    }).catch(() => active && setStartupError('Não foi possível carregar as empresas. Confira a conexão e tente novamente.'))
    api.roster().then(r => active && setVis(v => ({ ...v, roster: r.users })))
      .catch(() => active && setVis(v => ({ ...v, error: 'Não foi possível carregar os perfis de demonstração.' })))
    return () => { active = false }
  }, [startupVersion])

  useEffect(() => {
    if (!entry?.applicants?.length || cnpj) return
    // A lista vem do raso ao fundo, mas a demo abre no grupo **mais fundo**: é
    // nele que cada passo do controle de profundidade revela empresa nova, e é o
    // passo 3 do roteiro. Quem quiser o caso raso escolhe na lista.
    const maisFundo = entry.applicants.reduce(
      (a, b) => ((b.group_levels ?? 0) > (a.group_levels ?? 0) ? b : a),
      entry.applicants[0]
    )
    setCnpj(maisFundo.cnpj)
  }, [entry, cnpj])

  // Destaque é sempre relativo ao grafo que está na tela: trocar de empresa, de
  // profundidade ou de aba desfaz o apontamento em vez de deixá-lo mentindo.
  useEffect(() => setDestaque(null), [cnpj, depth, tab])

  useEffect(() => {
    if (!vis.user) return
    let vivo = true
    setVis(v => ({ ...v, out: null, saturado: null, error: null, loading: true }))
    api
      .portfolio(vis.user)
      .then((out) => vivo && setVis((v) => ({ ...v, out, saturado: null, loading: false })))
      .catch((err) => vivo && setVis((v) => ({ ...v, out: null, loading: false, error: err.message, saturado: err.saturado ?? null })))
    return () => {
      vivo = false
    }
  }, [vis.user])

  useEffect(() => {
    if (!vis.user || !cnpj) return
    let vivo = true
    setVis(v => ({ ...v, check: null }))
    api
      .canSee(vis.user, cnpj)
      .then((check) => vivo && setVis((v) => ({ ...v, check })))
      .catch(() => vivo && setVis((v) => ({ ...v, check: null })))
    return () => {
      vivo = false
    }
  }, [vis.user, cnpj])

  useEffect(() => {
    const es = new EventSource('/api/alerts/stream')
    es.onopen = () => setStreamState('conectado')
    // Um 503 (limite de conexões) fecha o EventSource sem nova tentativa:
    // dizer "reconectando" ali seria mentira.
    es.onerror = () => setStreamState(es.readyState === EventSource.CLOSED ? 'indisponível' : 'reconectando')
    es.onmessage = (ev) => {
      let evento
      try { evento = JSON.parse(ev.data) } catch { setStreamState('evento inválido'); return }
      if (!['review_opened', 'review_closed'].includes(evento.type) || !evento.case_id) return
      setAlerts((prev) => [evento, ...prev.filter(a => a.case_id !== evento.case_id || a.type !== evento.type)].slice(0, 20))
      // Nenhum evento troca a aba: trocar sozinho tirava o apresentador da caixa de busca no
      // meio de um update grande (ver ui-flows). Abertura e encerramento só entram na lista.
    }
    return () => es.close()
  }, [])

  const solicitanteNiveis =
    (entry?.applicants ?? []).find((a) => a.cnpj === cnpj)?.group_levels ?? null

  // Quais empresas do grupo na tela o usuário selecionado alcança.
  //
  // Não precisa de endpoint novo: a carteira já devolve o escopo (o usuário mais
  // todo mundo abaixo dele) e cada nó do grafo já carrega o assessor responsável.
  // O cruzamento é local, e é ele que transforma a fronteira de visibilidade em
  // algo que se **vê** no grafo em vez de se ler numa frase.
  const escopoIds = useMemo(
    () => new Set(vis.out ? [vis.out.user.id, ...vis.out.team.map((t) => t.id)] : []),
    [vis.out]
  )
  const foraDoEscopo = useMemo(() => {
    if (!vis.out || !group?.nodes) return null
    return new Set(
      group.nodes
        .filter((n) => n.kind === 'company' && !escopoIds.has(n.advisor_id))
        .map((n) => n.id)
    )
  }, [vis.out, group, escopoIds])
  const cobertura = useMemo(() => {
    if (!foraDoEscopo || !group?.nodes) return null
    const empresas = group.nodes.filter((n) => n.kind === 'company')
    return {
      total: empresas.length,
      dentro: empresas.length - foraDoEscopo.size,
      assessores: new Set(empresas.map((n) => n.advisor_id).filter(Boolean)).size,
    }
  }, [foraDoEscopo, group])

  /** Aponta um conjunto de nós no grafo; clicar de novo no mesmo conjunto desfaz. */
  const aponta = useCallback((ids) => {
    const alvo = new Set((ids ?? []).filter(Boolean))
    setDestaque((atual) => {
      if (!alvo.size) return null
      const igual =
        atual && atual.size === alvo.size && [...alvo].every((i) => atual.has(i))
      return igual ? null : alvo
    })
  }, [])

  const carrega = useCallback(async (c, d) => {
    if (!c) return
    const request = ++groupRequest.current
    ++searchRequest.current
    setBusy(true)
    setError(null)
    setGroup(null)
    setPicked(null)
    setSearch(p => ({ ...p, out: null, degraded: null, loading: false }))
    try {
      const next = await api.group(c, d)
      if (request === groupRequest.current) setGroup(next)
    } catch (e) {
      if (request === groupRequest.current) { setError(e.message); setGroup(null) }
    } finally {
      if (request === groupRequest.current) setBusy(false)
    }
  }, [])

  useEffect(() => {
    setCaseInfo(null)
    setCaseDetail(null)
    if (cnpj) carrega(cnpj, depth)
    return () => { ++groupRequest.current; ++searchRequest.current }
  }, [cnpj, depth, carrega])

  const companyIds = useMemo(
    () => (group?.nodes ?? []).filter((n) => n.kind === 'company').map((n) => n.id),
    [group]
  )
  const byId = useMemo(() => new Map((group?.nodes ?? []).map((n) => [n.id, n])), [group])
  const neighbours = useMemo(() => {
    const m = new Map()
    for (const e of group?.edges ?? []) {
      if (!m.has(e.from)) m.set(e.from, new Set())
      if (!m.has(e.to)) m.set(e.to, new Set())
      m.get(e.from).add(e.to)
      m.get(e.to).add(e.from)
    }
    return m
  }, [group])

  // O nó fixado manda no painel; o hover só preenche quando nada está fixado.
  const detail = byId.get(picked ?? hovered)
  const pinned = Boolean(picked && byId.has(picked))
  const stats = group?.stats
  const exposure = group?.group_exposure
  const subject = group?.subject

  // Recupera uma revisão já aberta quando a tela recarrega: o `case_id` viaja
  // junto com a empresa, então a tela se reconcilia com o servidor sozinha.
  useEffect(() => {
    if (caseInfo) return
    const aberta = (group?.nodes ?? []).find((n) => n.credit_status === 'under_review' && n.case_id)
    if (!aberta) return
    let vivo = true
    api
      .caseDetail(aberta.case_id)
      .then((d) => {
        if (!vivo) return
        setCaseDetail(d)
        setCaseInfo({
          case_id: aberta.case_id,
          companies_blocked: d.stats?.total ?? d.companies.length,
          exposures_flagged: d.case.exposures_flagged,
          elapsed_ms: '—',
          read_concern: 'snapshot',
          write_concern: 'majority',
        })
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [group, caseInfo])

  const doReview = async () => {
    if (!group?.investigation?.review_allowed || mutationLock.current) return
    mutationLock.current = true
    setWriting(true)
    setBusy(true)
    setError(null)
    try {
      const info = await api.openReview(
        group.investigation.token,
        `grupo econômico alcançado em ${depth} níveis a partir do CNPJ ${cnpj}`
      )
      setCaseInfo(info)
      setCaseDetail(await api.caseDetail(info.case_id).catch(() => null))
      await carrega(cnpj, depth)
    } catch (e) {
      if (e.detail?.already_open && e.detail.case_id) {
        const d = await api.caseDetail(e.detail.case_id).catch(() => null)
        setCaseDetail(d)
        setCaseInfo({
          case_id: e.detail.case_id,
          companies_blocked: d?.stats?.total ?? d?.companies.length,
          exposures_flagged: d?.case?.exposures_flagged,
          elapsed_ms: '—',
          read_concern: 'snapshot',
          write_concern: 'majority',
        })
        setError('Já existe uma revisão sobre este grupo. Encerre-a antes de abrir outra.')
      } else {
        setError(e.message)
      }
    } finally {
      mutationLock.current = false
      setWriting(false)
      setBusy(false)
    }
  }

  const doClose = async () => {
    if (!caseInfo?.case_id || mutationLock.current) return
    mutationLock.current = true
    setWriting(true)
    setError(null)
    setBusy(true)
    try {
      await api.closeReview(caseInfo.case_id)
      setCaseInfo(null)
      setCaseDetail(null)
      await carrega(cnpj, depth)
    } catch (e) {
      setError(e.message)
    } finally {
      mutationLock.current = false
      setWriting(false)
      setBusy(false)
    }
  }

  const doReset = async () => {
    if (mutationLock.current) return
    mutationLock.current = true
    setWriting(true)
    setError(null)
    setBusy(true)
    try {
      await api.reset()
      setCaseInfo(null)
      setCaseDetail(null)
      setAlerts([])
      await carrega(cnpj, depth)
    } catch (e) {
      setError(e.message)
    } finally {
      mutationLock.current = false
      setWriting(false)
      setBusy(false)
    }
  }

  const doSearch = async (e) => {
    e?.preventDefault()
    const request = ++searchRequest.current
    setSearch(p => ({ ...p, loading: true, out: null, degraded: null }))
    try {
      const out = await api.searchCompanies(search.q, {
        companyIds,
        nodeIds: (group?.nodes ?? []).map((n) => n.id),
        scopeOnly: !search.todaBase,
      })
      if (request === searchRequest.current) setSearch((p) => ({ ...p, out, degraded: null, loading: false }))
    } catch (err) {
      if (request === searchRequest.current) setSearch((p) => ({ ...p, out: null, loading: false, degraded: err.degraded ?? { status: err.message } }))
    }
  }

  // Análise de concentração: automática, disparada quando o grupo muda. Não há
  // caixa de texto — a pergunta é do grafo, não do apresentador.
  useEffect(() => {
    if (!companyIds.length) {
      setConc({ out: null, degraded: null, saturado: null, loading: false })
      return
    }
    let vivo = true
    setConc({ out: null, degraded: null, saturado: null, loading: true })
    api
      .concentration(companyIds)
      .then((out) => vivo && setConc({ out, degraded: null, saturado: null, loading: false }))
      .catch((err) =>
        vivo &&
          setConc({
            out: null,
            saturado: err.saturado ?? null,
            degraded: err.saturado ? null : err.degraded ?? { status: err.message },
            loading: false,
          })
      )
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group])

  const technicalResult = tab === 'semantic' ? conc.out : tab === 'search' ? search.out : tab === 'visibility' ? vis.out : group
  const technical = technicalResult?.query_details
  const idx = health?.checks?.search_index ?? {}
  const searchReady = Object.values(idx).length >= 2 && Object.values(idx).slice(0, 2).every((v) => v === 'READY')
  const vectorReady = Object.values(idx)[2] === 'READY'

  return {
    searchRequest,
    writing,
    startupError,
    setStartupVersion,
    streamState,
    health,
    entry,
    cnpj,
    setCnpj,
    depth,
    setDepth,
    group,
    busy,
    error,
    caseInfo,
    caseDetail,
    alerts,
    search,
    setSearch,
    conc,
    tab,
    setTab,
    picked,
    setPicked,
    destaque,
    vis,
    setVis,
    setHovered,
    solicitanteNiveis,
    foraDoEscopo,
    cobertura,
    aponta,
    carrega,
    companyIds,
    byId,
    neighbours,
    detail,
    pinned,
    stats,
    exposure,
    subject,
    doReview,
    doClose,
    doReset,
    doSearch,
    technicalResult,
    technical,
    idx,
    searchReady,
    vectorReady,
  }
}
