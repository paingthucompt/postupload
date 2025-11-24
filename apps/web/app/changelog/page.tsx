import styles from './changelog.module.css';

const entries = [
  {
    version: '0.9.0-beta',
    date: '2024-05-01',
    items: [
      'Added Stripe billing, quotas, and admin rerun/pause controls.',
      'Implemented token encryption and compliance deletion/export endpoints.',
      'Rate-limit aware queue limiters and configurable worker concurrency.',
    ],
  },
  {
    version: '0.8.0-beta',
    date: '2024-04-20',
    items: [
      'Facebook/Instagram/TikTok/YouTube connectors with workers.',
      'Dashboard + logs UI and onboarding flow.',
    ],
  },
];

export default function ChangelogPage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Changelog</p>
        <h1>What’s new</h1>
        <p className={styles.sub}>Track releases and fixes as we march toward GA.</p>
      </section>
      <section className={styles.list}>
        {entries.map((entry) => (
          <article key={entry.version} className={styles.card}>
            <div className={styles.header}>
              <strong>{entry.version}</strong>
              <span>{entry.date}</span>
            </div>
            <ul>
              {entry.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </main>
  );
}
