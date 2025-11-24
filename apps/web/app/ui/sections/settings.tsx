import { GlassPanel } from '../cards/glass-panel';
import styles from './settings.module.css';

const toggles = [
  { label: 'Glass theme', detail: 'Keeps the neon glassmorphism enabled.', enabled: true },
  { label: 'Auto approval', detail: 'Skip review for trusted channels.', enabled: false },
  { label: 'Realtime sync', detail: 'Broadcast queue changes live.', enabled: true },
  { label: 'Anomaly alerts', detail: 'Notify when latency spikes.', enabled: true },
];

export function SettingsSection() {
  return (
    <div className={styles.grid}>
      <GlassPanel title="Interface" subtitle="Toggles are visual only in this phase." action={<button className={styles.action}>Reset</button>}>
        <div className={styles.list}>
          {toggles.map((item) => (
            <div key={item.label} className={styles.row}>
              <div>
                <p className={styles.label}>{item.label}</p>
                <small>{item.detail}</small>
              </div>
              <button className={styles.switch} data-enabled={item.enabled}>
                <span />
              </button>
            </div>
          ))}
        </div>
      </GlassPanel>

      <GlassPanel title="Danger zone" subtitle="Illustrative controls to match the prototype vibe.">
        <div className={styles.danger}>
          <div>
            <p className={styles.label}>Purge queue</p>
            <small>Removes pending posts — not wired.</small>
          </div>
          <button className={styles.dangerBtn}>Purge</button>
        </div>
        <div className={styles.danger}>
          <div>
            <p className={styles.label}>Reset channels</p>
            <small>Clears linked accounts — UI only.</small>
          </div>
          <button className={styles.dangerBtn}>Reset</button>
        </div>
      </GlassPanel>
    </div>
  );
}
