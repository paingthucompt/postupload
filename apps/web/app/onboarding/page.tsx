import styles from './onboarding.module.css';

const steps = [
  'Connect your social accounts (FB, IG, TikTok, YouTube)',
  'Invite teammates and assign roles',
  'Create a post and upload media',
  'Schedule or publish via the queue',
  'Monitor logs and health',
];

export default function OnboardingPage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Welcome to Automatic Posting</p>
        <h1>Onboard in minutes</h1>
        <p className={styles.sub}>Follow these steps to connect channels, schedule content, and ship.</p>
      </section>
      <ol className={styles.list}>
        {steps.map((step, idx) => (
          <li key={step}>
            <span className={styles.badge}>{idx + 1}</span>
            <div>
              <strong>{step}</strong>
              <p className={styles.desc}>Complete this step to unlock the next milestone.</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}
