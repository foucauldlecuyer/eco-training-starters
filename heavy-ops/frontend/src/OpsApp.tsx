import { useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { startVisibleRefresh } from './visibleRefresh';

type SummaryCard = { label: string; value: string };
type DashboardPayload = {
  summary: SummaryCard[];
  charts: Array<{ label: string; points: number[] }>;
  logs: Array<{ level: string; message: string; source: string }>;
  statusCounts: Record<string, number>;
  teams: TeamSummary[];
  urgentRecords: UrgentRecord[];
  generatedAt: string;
};
type RecordRow = {
  id: string;
  team: string;
  owner: string;
  status: string;
  score: number;
  createdAt: string;
  notes: string;
  history: Array<{ timestamp: string; message: string }>;
};
type RecordsPayload = { total: number; records: RecordRow[] };
type UrgentRecord = {
  id: string;
  team: string;
  owner: string;
  status: string;
  score: number;
  excerpt: string;
  historyCount: number;
};
type TeamSummary = {
  key: string;
  total: number;
  average: number;
  warningCount: number;
  reviewCount: number;
};
type SettingsPayload = {
  autoRefresh: boolean;
  retainedWidgets: string[];
};
const TEAM_LABELS: Record<string, string> = {
  support: 'Support premium',
  ops: 'Exploitation',
  sales: 'Activation commerciale',
  legal: 'Conformite'
};

const STATUS_META: Record<string, { label: string; tone: string }> = {
  ok: { label: 'Stable', tone: 'stable' },
  warning: { label: 'Sous surveillance', tone: 'warning' },
  review: { label: 'A arbitrer', tone: 'review' }
};

const REFRESH_INTERVAL_MS = 60_000;
const FIRST_RECORD_NUMBER = 1204;

const CHART_TITLES = [
  'Flux support',
  'Escalades grands comptes',
  'Validation metier',
  'Conformite documentaire',
  'Traitement prioritaire',
  'Rappels terrain'
];

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error('Echec sur ' + url);
  }
  return response.json() as Promise<T>;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value));
}

// The number comes from the record itself, so it is the same on every screen and page.
function formatRecordId(record: { id: string; team: string }) {
  const rowNumber = Number(record.id.replace('row-', ''));
  return record.team.slice(0, 3).toUpperCase() + '-' + String(rowNumber - 1 + FIRST_RECORD_NUMBER);
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }
  return Math.round(values.reduce((total, value) => total + value, 0) / values.length);
}

function statusInfo(status: string) {
  return STATUS_META[status] ?? { label: status, tone: 'neutral' };
}

function teamLabel(team: string) {
  return TEAM_LABELS[team] ?? team;
}

function LoginPage({ onAuthenticate }: { onAuthenticate: (token: string) => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setPending(true);
    setError(null);

    try {
      const session = await fetchJson<{ token: string }>('/api/session', { method: 'POST' });
      window.localStorage.setItem('ops-session', session.token);
      onAuthenticate(session.token);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Connexion impossible');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="ops-login-shell">
      <section className="ops-login-card">
        <p className="ops-eyebrow">Poste de supervision</p>
        <h1>NorthStar Desk</h1>
        <p>
          Un cockpit pour suivre les files, arbitrages et signaux faibles sur l'ensemble des flux metier.
        </p>
        <div className="ops-chip-row">
          <span>Flux centralises</span>
          <span>Journal live</span>
          <span>Supervision continue</span>
        </div>
        <button type="button" onClick={handleLogin} disabled={pending}>
          {pending ? 'Connexion en cours...' : 'Ouvrir le cockpit'}
        </button>
        {error ? <p className="ops-inline-error">{error}</p> : null}
      </section>
    </main>
  );
}

function Sidebar({ summary, statusCounts }: { summary: SummaryCard[]; statusCounts: Record<string, number> }) {
  return (
    <aside className="ops-sidebar">
      <div className="ops-sidebar-block">
        <p className="ops-eyebrow">Pilotage</p>
        <strong>NorthStar Desk</strong>
        <p className="ops-sidebar-copy">Centre de controle pour les arbitrages quotidiens et le suivi des files actives.</p>
      </div>

      <nav className="ops-nav">
        <NavLink to="/" end>
          Vue generale
        </NavLink>
        <NavLink to="/table">File active</NavLink>
        <NavLink to="/analytics">Analyse</NavLink>
        <NavLink to="/settings">Reglages</NavLink>
      </nav>

      <div className="ops-sidebar-block">
        <p className="ops-eyebrow">Repere rapide</p>
        <div className="ops-sidebar-metrics">
          {summary.slice(0, 3).map((item) => (
            <article key={item.label} className="ops-sidebar-card">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </article>
          ))}
        </div>
      </div>

      <div className="ops-sidebar-block">
        <p className="ops-eyebrow">Etat des files</p>
        <div className="ops-status-stack">
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <div key={key} className="ops-status-row">
              <span className={'ops-status-pill ' + meta.tone}>{meta.label}</span>
              <strong>{statusCounts[key] ?? 0}</strong>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

function DashboardPage({ dashboard }: { dashboard: DashboardPayload }) {
  return (
    <div className="ops-stack">
      <section className="ops-hero-panel">
        <div>
          <p className="ops-eyebrow">Vue generale</p>
          <h1>Suivi temps reel des operations</h1>
          <p>
            Supervision des demandes, capacite des equipes et signaux a arbitrer dans une seule vue.
          </p>
        </div>
        <div className="ops-generated-at">Actualise le {formatDateTime(dashboard.generatedAt)}</div>
      </section>

      <section className="ops-summary-grid">
        {dashboard.summary.map((item) => (
          <article key={item.label} className="ops-summary-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className="ops-main-grid">
        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Cadence</p>
              <h2>Flux surveilles</h2>
            </div>
          </div>
          <div className="ops-chart-grid">
            {dashboard.charts.map((chart, index) => (
              <article key={chart.label} className="ops-trend-card">
                <div className="ops-card-header">
                  <h3>{CHART_TITLES[index] ?? chart.label}</h3>
                  <span>{average(chart.points)} pts</span>
                </div>
                <div className="ops-bar-row">
                  {chart.points.slice(-12).map((point, pointIndex) => (
                    <span key={chart.label + '-' + pointIndex} style={{ height: point + '%' }} />
                  ))}
                </div>
              </article>
            ))}
          </div>
        </article>

        <aside className="ops-panel ops-log-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Journal live</p>
              <h2>Derniers evenements</h2>
            </div>
          </div>
          <div className="ops-log-list">
            {dashboard.logs.map((log, index) => (
              <article key={log.message + '-' + index} className="ops-log-entry">
                <div className="ops-card-header">
                  <span className={'ops-status-pill ' + (log.level === 'high' ? 'warning' : 'neutral')}>{log.level}</span>
                  <small>{log.source}</small>
                </div>
                <p>{log.message}</p>
              </article>
            ))}
          </div>
        </aside>
      </section>

      <section className="ops-health-layout">
        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Etat des files</p>
              <h2>Distribution instantanee</h2>
            </div>
          </div>
          <div className="ops-summary-grid compact">
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <article key={key} className="ops-summary-card compact">
                <span>{meta.label}</span>
                <strong>{dashboard.statusCounts[key] ?? 0}</strong>
              </article>
            ))}
          </div>
          <div className="ops-team-list">
            {dashboard.teams.map((team) => (
              <div key={team.key} className="ops-team-row">
                <div>
                  <strong>{teamLabel(team.key)}</strong>
                  <span>{team.total} dossiers actifs</span>
                </div>
                <div className="ops-team-meta">
                  <span>{team.average} pts</span>
                  <small>{team.warningCount + team.reviewCount} a surveiller</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">A arbitrer</p>
              <h2>Points chauds du moment</h2>
            </div>
          </div>
          <div className="ops-watch-list">
            {dashboard.urgentRecords.map((record) => {
              const meta = statusInfo(record.status);
              return (
                <article key={record.id} className="ops-watch-card">
                  <div className="ops-card-header">
                    <strong>{formatRecordId(record)}</strong>
                    <span className={'ops-status-pill ' + meta.tone}>{meta.label}</span>
                  </div>
                  <p>{teamLabel(record.team)} · {record.owner}</p>
                  <small>{record.excerpt}...</small>
                </article>
              );
            })}
          </div>
        </article>
      </section>
    </div>
  );
}

function TablePage() {
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadMore(offset: number, signal?: AbortSignal) {
    setPending(true);
    setError(null);
    try {
      const page = await fetchJson<RecordsPayload>('/api/records?offset=' + offset, { signal });
      setRecords((current) => [...current.slice(0, offset), ...page.records]);
      setTotal(page.total);
      setPending(false);
    } catch (loadError) {
      if (signal?.aborted) {
        return;
      }
      setError(loadError instanceof Error ? loadError.message : 'Chargement impossible');
      setPending(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadMore(0, controller.signal);
    return () => controller.abort();
  }, []);

  const selectedRecord = records.find((record) => record.id === selectedId) ?? records[0];
  const remaining = total === null ? 0 : total - records.length;

  return (
    <div className="ops-stack">
      <section className="ops-hero-panel compact">
        <div>
          <p className="ops-eyebrow">File active</p>
          <h1>Vue dossier par dossier</h1>
          <p>Selectionnez une ligne pour consulter l'historique, le contexte et le score de suivi associe.</p>
        </div>
      </section>

      <section className="ops-records-grid">
        <article className="ops-panel ops-record-list">
          {records.map((record) => {
            const meta = statusInfo(record.status);
            const isSelected = record.id === selectedRecord?.id;
            return (
              <button
                key={record.id}
                type="button"
                className={isSelected ? 'ops-record-button selected' : 'ops-record-button'}
                onClick={() => setSelectedId(record.id)}
              >
                <div className="ops-card-header">
                  <strong>{formatRecordId(record)}</strong>
                  <span className={'ops-status-pill ' + meta.tone}>{meta.label}</span>
                </div>
                <div className="ops-record-meta">
                  <span>{teamLabel(record.team)}</span>
                  <span>{record.owner}</span>
                  <span>{formatDateTime(record.createdAt)}</span>
                </div>
                <div className="ops-progress-bar">
                  <span style={{ width: record.score + '%' }} />
                </div>
              </button>
            );
          })}
          {error ? <p className="ops-inline-error">{error}</p> : null}
          {remaining > 0 || error ? (
            <button type="button" className="ops-load-more" onClick={() => loadMore(records.length)} disabled={pending}>
              {pending ? 'Chargement...' : error ? 'Reessayer' : 'Afficher plus (' + remaining + ' restants)'}
            </button>
          ) : null}
        </article>

        <aside className="ops-panel ops-record-detail">
          {selectedRecord ? (
            <>
              <div className="ops-section-header">
                <div>
                  <p className="ops-eyebrow">Detail</p>
                  <h2>{formatRecordId(selectedRecord)}</h2>
                </div>
                <span className={'ops-status-pill ' + statusInfo(selectedRecord.status).tone}>
                  {statusInfo(selectedRecord.status).label}
                </span>
              </div>

              <div className="ops-detail-grid">
                <article className="ops-detail-card">
                  <span>Equipe</span>
                  <strong>{teamLabel(selectedRecord.team)}</strong>
                </article>
                <article className="ops-detail-card">
                  <span>Referent</span>
                  <strong>{selectedRecord.owner}</strong>
                </article>
                <article className="ops-detail-card">
                  <span>Score de suivi</span>
                  <strong>{selectedRecord.score} pts</strong>
                </article>
                <article className="ops-detail-card">
                  <span>Creation</span>
                  <strong>{formatDateTime(selectedRecord.createdAt)}</strong>
                </article>
              </div>

              <article className="ops-narrative-panel">
                <p className="ops-eyebrow">Contexte</p>
                <p>{selectedRecord.notes}</p>
              </article>

              <article className="ops-narrative-panel">
                <p className="ops-eyebrow">Historique recent</p>
                <div className="ops-history-list">
                  {selectedRecord.history.map((entry) => (
                    <div key={entry.timestamp + entry.message} className="ops-history-row">
                      <strong>{formatDateTime(entry.timestamp)}</strong>
                      <p>{entry.message}</p>
                    </div>
                  ))}
                </div>
              </article>
            </>
          ) : null}
        </aside>
      </section>
    </div>
  );
}

function AnalyticsPage({ dashboard }: { dashboard: DashboardPayload }) {
  return (
    <div className="ops-stack">
      <section className="ops-hero-panel compact">
        <div>
          <p className="ops-eyebrow">Analyse</p>
          <h1>Tendances et niveaux d'attention</h1>
          <p>Lecture croisee des volumes, des equipes les plus sollicitees et des dossiers a arbitrer.</p>
        </div>
      </section>

      <section className="ops-analytics-grid">
        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Equipes</p>
              <h2>Charge moyenne</h2>
            </div>
          </div>
          <div className="ops-ranking-list">
            {dashboard.teams.map((team) => (
              <div key={team.key} className="ops-ranking-row">
                <div>
                  <strong>{teamLabel(team.key)}</strong>
                  <small>{team.total} dossiers</small>
                </div>
                <div className="ops-ranking-bar">
                  <span style={{ width: team.average + '%' }} />
                </div>
                <strong>{team.average}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Signaux</p>
              <h2>Rythmes de flux</h2>
            </div>
          </div>
          <div className="ops-signal-list">
            {dashboard.charts.slice(0, 4).map((chart, index) => (
              <div key={chart.label} className="ops-signal-row">
                <div className="ops-card-header">
                  <strong>{CHART_TITLES[index] ?? chart.label}</strong>
                  <span>{average(chart.points)} pts</span>
                </div>
                <div className="ops-mini-bars">
                  {chart.points.slice(-18).map((point, pointIndex) => (
                    <span key={chart.label + '-' + pointIndex} style={{ height: point + '%' }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="ops-main-grid">
        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Resume</p>
              <h2>Indicateurs de supervision</h2>
            </div>
          </div>
          <div className="ops-summary-grid compact">
            {dashboard.summary.map((item) => (
              <article key={item.label} className="ops-summary-card compact">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </article>
            ))}
          </div>
        </article>

        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Priorites</p>
              <h2>Dossiers les plus exposes</h2>
            </div>
          </div>
          <div className="ops-watch-list">
            {dashboard.urgentRecords.map((record) => (
              <article key={record.id} className="ops-watch-card compact">
                <div className="ops-card-header">
                  <strong>{formatRecordId(record)}</strong>
                  <span>{teamLabel(record.team)}</span>
                </div>
                <small>{record.historyCount} evenement(s) · {record.score} pts</small>
              </article>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}

function SettingsPage() {
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchJson<SettingsPayload>('/api/settings', { signal: controller.signal })
      .then(setSettings)
      .catch((loadError: Error) => {
        if (!controller.signal.aborted) {
          setError(loadError.message);
        }
      });
    return () => controller.abort();
  }, []);

  if (!settings) {
    return <p className={error ? 'ops-inline-error' : undefined}>{error ?? 'Chargement des reglages...'}</p>;
  }

  return (
    <div className="ops-stack">
      <section className="ops-hero-panel compact">
        <div>
          <p className="ops-eyebrow">Reglages</p>
          <h1>Configuration du poste</h1>
          <p>Parametres de rafraichissement et widgets retenus pour les equipes de supervision.</p>
        </div>
      </section>

      <section className="ops-settings-grid">
        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Cadence</p>
              <h2>Parametres clefs</h2>
            </div>
          </div>
          <div className="ops-summary-grid compact">
            <article className="ops-summary-card compact">
              <span>Rafraichissement</span>
              <strong>{REFRESH_INTERVAL_MS / 1000} s</strong>
            </article>
            <article className="ops-summary-card compact">
              <span>Auto refresh</span>
              <strong>{settings.autoRefresh ? 'Actif' : 'Desactive'}</strong>
            </article>
            <article className="ops-summary-card compact">
              <span>Widgets conserves</span>
              <strong>{settings.retainedWidgets.length}</strong>
            </article>
          </div>
        </article>

        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Widgets</p>
              <h2>Elements affiches</h2>
            </div>
          </div>
          <div className="ops-bullet-stack">
            {settings.retainedWidgets.map((widget) => (
              <div key={widget} className="ops-bullet-row">
                <strong>{widget}</strong>
                <small>Visible dans la colonne de pilotage</small>
              </div>
            ))}
          </div>
        </article>

        <article className="ops-panel">
          <div className="ops-section-header">
            <div>
              <p className="ops-eyebrow">Routines</p>
              <h2>Cadre de supervision</h2>
            </div>
          </div>
          <div className="ops-bullet-stack">
            <div className="ops-bullet-row">
              <strong>Relecture des alertes toutes les 15 minutes</strong>
              <small>Verifier les niveaux warning et review avant la prochaine bascule.</small>
            </div>
            <div className="ops-bullet-row">
              <strong>Partage des arbitrages en fin de cycle</strong>
              <small>Centraliser les decisions pour le tour de table suivant.</small>
            </div>
            <div className="ops-bullet-row">
              <strong>Controle des pics de charge</strong>
              <small>Surveiller les equipes dont la moyenne depasse 70 pts.</small>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

export default function OpsApp() {
  const [sessionToken, setSessionToken] = useState<string | null>(() => window.localStorage.getItem('ops-session'));
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!sessionToken) {
      return;
    }

    const controller = new AbortController();
    const stop = startVisibleRefresh(() => {
      fetchJson<DashboardPayload>('/api/dashboard', { signal: controller.signal })
        .then((payload) => {
          setDashboard(payload);
          setLoadError(null);
        })
        .catch((error: Error) => {
          if (!controller.signal.aborted) {
            setLoadError(error.message);
          }
        });
    }, REFRESH_INTERVAL_MS);

    return () => {
      stop();
      controller.abort();
    };
  }, [sessionToken, attempt]);

  if (!sessionToken) {
    return <LoginPage onAuthenticate={setSessionToken} />;
  }

  if (!dashboard) {
    return (
      <main className="ops-loading-shell">
        {loadError ? (
          <div>
            <p className="ops-inline-error">{loadError}</p>
            <button type="button" className="ops-load-more" onClick={() => setAttempt(attempt + 1)}>
              Reessayer
            </button>
          </div>
        ) : (
          <p>Chargement du cockpit...</p>
        )}
      </main>
    );
  }

  return (
    <div className="ops-app">
      <Sidebar summary={dashboard.summary} statusCounts={dashboard.statusCounts} />
      <main className="ops-content">
        <Routes>
          <Route path="/" element={<DashboardPage dashboard={dashboard} />} />
          <Route path="/table" element={<TablePage />} />
          <Route path="/analytics" element={<AnalyticsPage dashboard={dashboard} />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}
