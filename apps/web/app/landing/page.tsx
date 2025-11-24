import Link from 'next/link';
import styles from './landing.module.css';

const highlights = [
  { title: 'Unified publishing', desc: 'Ship to FB, IG, TikTok, and YouTube from one queue.' },
  { title: 'Team roles', desc: 'Owner, Editor, Publisher with audit-friendly controls.' },
  { title: 'Reliability', desc: 'Retries, rate-limit aware workers, and detailed logs.' },
  { title: 'Billing-ready', desc: 'Stripe subscriptions, quotas, and admin pause/resume.' },
];

export default function LandingPage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Automatic Posting</p>
        <h1>Launch everywhere without the chaos.</h1>
        <p className={styles.sub}>
          A dark-glass control room for social teams: schedule, publish, and observe across platforms with
          confidence.
        </p>
        <div className={styles.ctaRow}>
          <Link href="/pricing" className={styles.primary}>View pricing</Link>
          <Link href="/onboarding" className={styles.secondary}>Get started</Link>
        </div>
      </section>
      <section className={styles.grid}>
        {highlights.map((item) => (
          <article key={item.title} className={styles.card}>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
