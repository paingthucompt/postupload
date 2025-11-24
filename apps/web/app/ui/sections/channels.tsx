import { GlassPanel } from '../cards/glass-panel';
import styles from './channels.module.css';

const channels = [
  { name: 'Instagram', status: 'Live', mode: 'Auto-publish', accent: '#c084fc' },
  { name: 'TikTok', status: 'Live', mode: 'Auto-publish', accent: '#5de0ff' },
  { name: 'Twitter / X', status: 'Live', mode: 'Thread mode', accent: '#22d3ee' },
  { name: 'LinkedIn', status: 'Paused', mode: 'Manual approve', accent: '#fcd34d' },
  { name: 'YouTube', status: 'Live', mode: 'Premieres', accent: '#fb7185' },
];

export function ChannelsSection() {
  return (
    <GlassPanel
      title="Channels"
      subtitle="Toggle states, modes, and neon accents for each destination."
      action={<button className={styles.action}>Sync all</button>}
    >
      <div className={styles.list}>
        {channels.map((channel) => (
          <div key={channel.name} className={styles.item}>
            <div className={styles.dot} style={{ backgroundColor: channel.accent }} />
            <div className={styles.copy}>
              <p>{channel.name}</p>
              <small>{channel.mode}</small>
            </div>
            <span className={styles.status} data-state={channel.status.toLowerCase()}>
              {channel.status}
            </span>
            <button className={styles.toggle}>Toggle</button>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}
