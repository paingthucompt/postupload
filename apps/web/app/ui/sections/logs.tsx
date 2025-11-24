import { GlassPanel } from '../cards/glass-panel';
import styles from './logs.module.css';

const entries = [
  { label: 'Webhook delivered', time: '2m ago', detail: 'YouTube premiere scheduled', tone: 'good' },
  { label: 'Render queued', time: '14m ago', detail: 'Instagram reel render kicked off', tone: 'warn' },
  { label: 'Post approved', time: '22m ago', detail: 'Launch thread ready', tone: 'good' },
  { label: 'Channel paused', time: '38m ago', detail: 'LinkedIn paused by admin', tone: 'warn' },
  { label: 'Health check', time: '54m ago', detail: 'Worker latency within target', tone: 'good' },
];

export function LogsSection() {
  return (
    <GlassPanel title="Activity logs" subtitle="Purely visual breadcrumbs for the prototype." action={<button className={styles.action}>Export</button>}>
      <div className={styles.timeline}>
        {entries.map((entry) => (
          <div key={entry.label + entry.time} className={styles.row}>
            <div className={styles.dot} data-tone={entry.tone} />
            <div className={styles.copy}>
              <p>{entry.label}</p>
              <small>{entry.detail}</small>
            </div>
            <span className={styles.time}>{entry.time}</span>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}
