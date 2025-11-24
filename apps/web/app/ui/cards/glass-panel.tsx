import type { ReactNode } from 'react';
import styles from './glass-panel.module.css';

type GlassPanelProps = {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function GlassPanel({ title, subtitle, action, children, className }: GlassPanelProps) {
  const composed = [styles.panel, className].filter(Boolean).join(' ');

  return (
    <section className={composed}>
      {(title || subtitle || action) && (
        <header className={styles.header}>
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action && <div className={styles.action}>{action}</div>}
        </header>
      )}
      <div className={styles.body}>{children}</div>
    </section>
  );
}
