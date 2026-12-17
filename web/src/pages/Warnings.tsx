import { useEffect, useState } from 'react';
import { api, fmtDate, type Warning } from '../api';
import { useStore } from '../store';
import { Empty, Icon, Sheet, type IconName } from '../components/ui';

const ICON: Record<Warning['type'], IconName> = { expired: 'error', expiring: 'hourglass_bottom', rotation: 'autorenew', maintenance: 'build' };

/** Bestätigungsdialog: bei MHD-Aufgaben kann die Charge gleich ausgebucht werden. */
function DoneSheet({ task, onClose }: { task: Warning; onClose: () => void }) {
  const { refresh, toast } = useStore();
  const isExpiry = task.type === 'expired' || task.type === 'expiring';
  const [removeBatch, setRemoveBatch] = useState(isExpiry);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await api.completeTask(task.id, { removeBatch, note });
      await refresh();
      toast('Erledigt ✓');
      onClose();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const label = {
    expired: 'Ware entsorgt bzw. verbraucht und ersetzt',
    expiring: 'Ware verbraucht bzw. ausgetauscht',
    rotation: 'Rotation durchgeführt',
    maintenance: 'Überprüfung durchgeführt',
  }[task.type];
  return (
    <Sheet title="Aufgabe erledigt?" onClose={onClose}>
      <div className="form">
        <div className={`warn tone-${task.severity}`}>
          <span className="warn-icon">
            <Icon name={ICON[task.type]} />
          </span>
          <div>
            <strong>{task.title}</strong>
            <div className="small">{task.text}</div>
          </div>
        </div>
        <p className="muted small">Bestätige: {label}. Bis du abhakst, erinnert dich die App jede Woche per E-Mail.</p>
        {isExpiry && task.batchId && (
          <label className="switch-row">
            <input type="checkbox" role="switch" className="switch" checked={removeBatch} onChange={(e) => setRemoveBatch(e.target.checked)} />
            <span>Betroffene Charge aus dem Bestand ausbuchen</span>
          </label>
        )}
        {task.type === 'maintenance' && <p className="muted small">Die nächste Überprüfung wird ab heute neu berechnet.</p>}
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Notiz (optional), z. B. Batterien getauscht" />
        <button className="btn primary block" onClick={submit} disabled={busy}>
          <Icon name="check" /> Als erledigt abhaken
        </button>
      </div>
    </Sheet>
  );
}

export function WarningList({ warnings, openArticle }: { warnings: Warning[]; openArticle: (id: number) => void }) {
  const [done, setDone] = useState<Warning | null>(null);
  return (
    <>
      <ul className="warn-list">
        {warnings.map((w) => (
          <li key={w.key} className={`warn tone-${w.severity}`}>
            <span className="warn-icon">
              <Icon name={ICON[w.type]} />
            </span>
            <div onClick={() => openArticle(w.articleId)} className="warn-main">
              <strong>{w.title}</strong>
              <div className="small muted">{w.text}</div>
            </div>
            <button className="check" aria-label="Als erledigt abhaken" title="Als erledigt abhaken" onClick={() => setDone(w)}>
              <Icon name="check" />
            </button>
          </li>
        ))}
      </ul>
      {done && <DoneSheet task={done} onClose={() => setDone(null)} />}
    </>
  );
}

export function Warnings({ openArticle }: { openArticle: (id: number) => void }) {
  const { overview, refresh, toast } = useStore();
  const list = overview?.warnings ?? [];
  const [doneList, setDoneList] = useState<Warning[]>([]);
  const [showDone, setShowDone] = useState(false);
  useEffect(() => {
    api.tasks().then((t) => setDoneList(t.done)).catch(() => undefined);
  }, [overview]);

  const groups: [string, Warning[]][] = [
    ['Abgelaufen', list.filter((w) => w.type === 'expired')],
    ['MHD läuft bald ab', list.filter((w) => w.type === 'expiring')],
    ['Wartung & Überprüfung', list.filter((w) => w.type === 'maintenance')],
    ['Rotation fällig', list.filter((w) => w.type === 'rotation')],
  ];
  const reopen = async (id: number) => {
    await api.reopenTask(id);
    await refresh();
    toast('Aufgabe wieder geöffnet');
  };
  return (
    <div className="page">
      <h1 className="page-title">Aufgaben</h1>
      <p className="muted">
        Aus MHD-Warnungen ({overview?.settings.warnDays ?? 30} Tage vorher), fälligen Rotationen und Wartungsintervallen (z. B. Kurbelradio prüfen)
        entstehen Aufgaben. Hake sie mit dem Häkchen ab, sobald du sie erledigt hast. Bis dahin erinnert dich die App alle{' '}
        {overview?.settings.renotifyDays ?? 7} Tage per E-Mail.
      </p>
      {list.length === 0 && (
        <Empty icon="task_alt" title="Alles erledigt">
          <p className="muted">Keine offenen Aufgaben. Nichts läuft bald ab, und keine Wartung ist fällig.</p>
        </Empty>
      )}
      {groups
        .filter(([, l]) => l.length)
        .map(([title, l]) => (
          <section key={title} className="card">
            <div className="card-head">
              <h2>{title}</h2>
              <span className="count">{l.length}</span>
            </div>
            <WarningList warnings={l} openArticle={openArticle} />
          </section>
        ))}
      {doneList.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>Erledigt</h2>
            <button className="btn ghost" onClick={() => setShowDone(!showDone)}>
              {showDone ? 'ausblenden' : `anzeigen (${doneList.length})`}
            </button>
          </div>
          {showDone && (
            <ul className="done-list">
              {doneList.map((t) => (
                <li key={t.id}>
                  <span className="done-icon">
                    <Icon name="check_circle" filled />
                  </span>
                  <div>
                    <div>{t.title}</div>
                    <div className="muted small">
                      {t.status === 'done' ? `abgehakt${t.doneBy ? ` von ${t.doneBy}` : ''}` : 'automatisch erledigt'} am {fmtDate(t.doneAt)}
                      {t.doneNote && t.status === 'done' ? ` · ${t.doneNote}` : ''}
                    </div>
                  </div>
                  {t.status === 'done' && (
                    <button className="btn ghost small-btn" onClick={() => reopen(t.id)}>
                      <Icon name="undo" size={18} /> Rückgängig
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
