import styles from './help.module.css';

const faqs = [
  {
    q: 'How do I connect my channels?',
    a: 'Use Settings → Channels to authenticate Facebook, Instagram, TikTok, and YouTube with the correct scopes.',
  },
  {
    q: 'Why did my post fail?',
    a: 'Check Logs for platform error codes, ensure media meets format/size requirements, and re-run from Admin.',
  },
  {
    q: 'How are tokens stored?',
    a: 'Tokens are encrypted at rest using AES-GCM with your SECURITY_KEY; refresh or re-auth if expired.',
  },
  {
    q: 'How do I delete my data?',
    a: 'Use compliance endpoints or contact support; we provide user/workspace deletion and export flows.',
  },
];

export default function HelpPage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Help & FAQ</p>
        <h1>Answers for your launch.</h1>
        <p className={styles.sub}>Common setup, troubleshooting, and compliance questions.</p>
      </section>
      <section className={styles.list}>
        {faqs.map((item) => (
          <article key={item.q} className={styles.card}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
