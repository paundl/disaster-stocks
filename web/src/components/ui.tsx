import { useEffect, type ReactNode } from 'react';

export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <header className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Schließen">
            ✕
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function Ring({ value, size = 132, label, sub }: { value: number; size?: number; label: string; sub?: string }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const tone = v >= 0.9 ? 'var(--ok)' : v >= 0.5 ? 'var(--warn)' : 'var(--danger)';
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray .6s ease' }}
        />
      </svg>
      <div className="ring-label">
        <strong>{label}</strong>
        {sub && <span>{sub}</span>}
      </div>
    </div>
  );
}

export function Bar({ value, tone }: { value: number; tone?: string }) {
  const v = Math.max(0, Math.min(1, value));
  const t = tone ?? (v >= 0.9 ? 'ok' : v >= 0.5 ? 'warning' : 'danger');
  return (
    <div className="bar">
      <div className={`bar-fill tone-${t}`} style={{ width: `${v * 100}%` }} />
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Badge({ tone = 'muted', children }: { tone?: string; children: ReactNode }) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}

export function Empty({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function NumberInput({
  value,
  onChange,
  step = 'any',
  min = 0,
  ...rest
}: {
  value: string;
  onChange: (v: string) => void;
  step?: string;
  min?: number;
  placeholder?: string;
  autoFocus?: boolean;
  required?: boolean;
}) {
  return (
    // Textfeld statt type=number, damit auch das österreichische Komma (0,5) funktioniert
    <input
      type="text"
      inputMode={step === '1' ? 'numeric' : 'decimal'}
      data-min={min}
      value={value}
      onChange={(e) => {
        const v = e.target.value.replace(/[^0-9.,]/g, '');
        if (/^\d*([.,]\d*)?$/.test(v)) onChange(v);
      }}
      {...rest}
    />
  );
}
