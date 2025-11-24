import { GlassPanel } from '../cards/glass-panel';
import styles from './scheduler.module.css';

const scheduled = [
  { name: 'Product teaser', channel: 'Reels + TikTok', time: 'Today · 7:30 PM', status: 'Queued' },
  { name: 'Changelog drop', channel: 'Twitter thread', time: 'Today · 9:10 PM', status: 'Draft' },
  { name: 'Launch AMA', channel: 'YouTube + Twitter', time: 'Tomorrow · 1:00 PM', status: 'Approved' },
  { name: 'Partner shoutout', channel: 'LinkedIn', time: 'Tomorrow · 6:00 PM', status: 'Queued' },
];

const cadence = [
  { day: 'Mon', value: 72 },
  { day: 'Tue', value: 64 },
  { day: 'Wed', value: 90 },
  { day: 'Thu', value: 78 },
  { day: 'Fri', value: 85 },
  { day: 'Sat', value: 52 },
  { day: 'Sun', value: 48 },
];

export function SchedulerSection() {
  return (
    <div className={styles.grid}>
      <GlassPanel title="Scheduler" subtitle="Static timeline showing queued items." action={<button className={styles.action}>Auto-slot</button>}>
        <div className={styles.list}>
          {scheduled.map((item) => (
            <div key={item.name} className={styles.item}>
              <div>
                <p className={styles.name}>{item.name}</p>
                <small>{item.channel}</small>
              </div>
              <div className={styles.meta}>
                <span className={styles.time}>{item.time}</span>
                <span className={styles.status}>{item.status}</span>
              </div>
            </div>
          ))}
        </div>
      </GlassPanel>

      <GlassPanel title="Cadence" subtitle="Weekly rhythm heat.">
        <div className={styles.cadence}>
          {cadence.map((slot) => (
            <div key={slot.day} className={styles.bar}>
              <div className={styles.barFill} style={{ height: `${slot.value}%` }} />
              <span>{slot.day}</span>
            </div>
          ))}
        </div>
        <p className={styles.hint}>Higher bars = denser schedules · purely visual.</p>
      </GlassPanel>
    </div>
  );
}
