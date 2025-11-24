import styles from './metric-card.module.css';

type MetricCardProps = {
  label: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  badge?: string;
};

export function MetricCard({ label, value, change, trend = 'neutral', badge }: MetricCardProps) {
  return (
    <div className={styles.card} data-trend={trend}>
      <div className={styles.topRow}>
        <p className={styles.label}>{label}</p>
        {badge && <span className={styles.badge}>{badge}</span>}
      </div>
      <p className={styles.value}>{value}</p>
      {change && <p className={styles.change}>{change}</p>}
    </div>
  );
}
