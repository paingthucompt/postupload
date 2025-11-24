import { useEffect, useState } from 'react';
import { GlassPanel } from '../cards/glass-panel';
import { MetricCard } from '../cards/metric-card';
import { api } from '../use-api';
import styles from './dashboard.module.css';

const metrics = [
  { label: 'Scheduled posts', value: '32', change: '+6 today', trend: 'up' as const },
  { label: 'Engagement rate', value: '4.8%', change: '+0.6% vs last', trend: 'up' as const },
  { label: 'Active channels', value: '7 / 8', change: '1 paused', trend: 'neutral' as const },
  { label: 'Queue latency', value: '190ms', change: '-24ms', trend: 'up' as const },
];

const queue = [
  { title: 'Teaser video · Reels + TikTok', time: 'in 12m', status: 'queued' },
  { title: 'Launch thread · Twitter + LinkedIn', time: 'in 36m', status: 'rendering' },
  { title: 'Carousel · Instagram', time: 'in 1h 10m', status: 'approved' },
  { title: 'Newsletter snippet', time: 'in 2h', status: 'draft' },
];

const signals = [
  { label: 'API uptime', value: '99.96%', tone: 'good' },
  { label: 'Worker load', value: '58%', tone: 'warn' },
  { label: 'Error rate', value: '0.12%', tone: 'good' },
  { label: 'Retrials', value: '4 pending', tone: 'warn' },
];

export function DashboardSection() {
  const [logs, setLogs] = useState<Array<{ id: string; message?: string; platform?: string }>>([]);

  useEffect(() => {
    api
      .listLogs()
      .then(setLogs)
      .catch(() => setLogs([]));
  }, []);

  return (
    <div className={styles.wrapper}>
      <div className={styles.metrics}>
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>

      <GlassPanel
        title="Realtime pulse"
        subtitle="Glass dashboard — live feel without back-end wiring."
        action={<button className={styles.action}>Refresh</button>}
      >
        <div className={styles.pulseRow}>
          {signals.map((item) => (
            <div key={item.label} className={styles.signal} data-tone={item.tone}>
              <p>{item.label}</p>
              <strong>{item.value}</strong>
              <span className={styles.spark} />
            </div>
          ))}
        </div>
        <div className={styles.progressGrid}>
          <div>
            <p className={styles.label}>Content velocity</p>
            <div className={styles.progressBar}>
              <span style={{ width: '68%' }} />
            </div>
            <small>68% of daily target</small>
          </div>
          <div>
            <p className={styles.label}>Channel sync</p>
            <div className={styles.progressBar}>
              <span style={{ width: '82%' }} />
            </div>
            <small>82% linked</small>
          </div>
          <div>
            <p className={styles.label}>Queue freshness</p>
            <div className={styles.progressBar}>
              <span style={{ width: '92%' }} />
            </div>
            <small>All items validated</small>
          </div>
        </div>
      </GlassPanel>

      <div className={styles.split}>
        <GlassPanel
          title="Upcoming queue"
          subtitle="Static demo of the immediate pipeline."
          action={<button className={styles.action}>Prioritize</button>}
        >
          <div className={styles.queueList}>
            {queue.map((item) => (
              <div key={item.title} className={styles.queueItem}>
                <div>
                  <p className={styles.queueTitle}>{item.title}</p>
                  <small>{item.status}</small>
                </div>
                <span className={styles.queueTime}>{item.time}</span>
              </div>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel title="Activity spark" subtitle="Lightweight faux activity feed for vibe.">
          <div className={styles.logList}>
            {logs.map((log) => (
              <div key={log.id} className={styles.logRow}>
                <strong>{log.platform || 'n/a'}</strong>
                <span>{log.message || 'No message'}</span>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
