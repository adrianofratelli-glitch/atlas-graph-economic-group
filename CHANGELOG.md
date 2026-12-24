# Changelog

## Unreleased

- Remove código sem uso: `scope_ids` e `team` (`portfolio` já devolve a equipe). Sem mudança de comportamento.
- Refactor (UI): `frontend/src/App.jsx` now only assembles the sections in `frontend/src/app/`: state and API calls live in the `useGrafoEconomico.jsx` hook, one file per section and tab. Same DOM and same API calls as before, compared step by step on both builds against the live cluster.
- First MongoDB × PostgreSQL comparison (`queries/compare_postgres.py`): both engines local on one machine, same fixtures and 100k background companies, correctness gate before timings, per-worker warm-up; 19/19 cells identical. The evidence page renders it (section 03) and falls back to "pending" without a valid report. ADR 0004.
- Comparison re-measured on 2026-11-13 with the machine idle (load average 4.6 → 4.1 on 12 CPUs); the preliminary label is gone. The idle threshold is now half the cores (recorded as `host_load_average.idle_threshold`) instead of a fixed 2. Same split: PostgreSQL lower p95 in 15 cells, MongoDB in the 4 largest, with 1 and 8 clients.
- CI job `compare` runs the correctness gate with `mongo:8.2` and `postgres:16` service containers, no secrets; informative (`continue-on-error`) until its first green run.
- ADR 0005: why name resolution and concentration do not use `$rankFusion`/`$scoreFusion`.
- `API_BASE`, `UI_BASE` and `GRAPH_API_TARGET` let the live and browser suites run against a copy on free ports.
- Atualiza dependências compatíveis e pisos de segurança; alinha metadados de versão entre aplicação e frontend.

## 1.1.1 (2026-10-09)

- Demo reset no longer races review writes: it holds a self-expiring lease (`demo_control/review_lock`); opening or closing a review writes to that document inside its transaction and gets 409 `reset_in_progress` while the lease is live. The reset ends by sweeping flags left without a case. Before, a review opened mid-reset left the group blocked with no case (43 companies on the small dataset). Regression: `tests/live_reset_race.py` and `ResetLeaseTests`.
- Concentration panel: the semantic example uses the seed's real activity descriptions and no longer claims the three share no word (two share "obras").
- Per-run test outputs (`live-graph-adversarial`, `http-adversarial`, `browser-large-graph`, `stress-results`) are no longer versioned.

## 1.1.0 (2026-10-06)

- UI: layout MongoDB 2026 "Dark Stage v4" (tokens mais escuros, Special Gothic / Source Code Pro locais, motivos de escada e grade, movimento escalonado).
- Alert stream is now asynchronous with a 64-connection cap: 45 open streams no longer starve the threadpool (`/health/live` went from 12 s to 5 ms).
- `GRAPH_MAX_TIME_MS` is enforced with `pymongo.timeout()`; the driver ignored per-operation `maxTimeMS` under client `timeoutMS`. Exhausted deadlines are not retried.
- Request id lists are bounded per item and refuse unknown fields; driver `DocumentTooLarge` returns 413 instead of 500. Error bodies no longer include the cluster host.
- `scripts/reset_demo.py`: one idempotent command for data, indexes, review state, embeddings and Search/Vector indexes, with a guard that refuses non-`_test` databases without `ALLOW_DEMO_DB_WRITE=1`. `run_all.sh` delegates to it (it previously generated 20 groups because `GROUPS` is a read-only bash variable).
- Dependencies: pymongo 4.18.2, python-dotenv 1.2.2 (pip-audit findings).
- New adversarial suites: offline inputs, hostile graph topologies in a throwaway database, HTTP probes against the running API and a 1,200-node browser render.

## 1.0.0 (2026-09-30)

First public release.

- Repository rebuilt with a clean, single-commit history.
- English README and repository description, with screenshots captured against a real Atlas cluster.
- MIT license.
- Internal notes, presentation decks, test-output snapshots, and tooling configuration removed from the repository.
