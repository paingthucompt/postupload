'use client';

import { useMemo, useState } from 'react';
import styles from './pricing.module.css';
import { api } from '../ui/use-api';

const tiers = [
  {
    name: 'Free',
    price: '$0',
    desc: 'Kick the tires with limited posts.',
    limits: '10 posts/day, 2 channels',
    cta: 'Stay on Free',
    action: 'free',
  },
  {
    name: 'Pro',
    price: '$49',
    desc: 'For growing teams shipping daily content.',
    limits: '100 posts/day, 10 channels, priority queues',
    cta: 'Upgrade to Pro',
    featured: true,
    action: 'pro',
  },
  {
    name: 'Enterprise',
    price: 'Talk to us',
    desc: 'Custom limits, SSO, and white-glove support.',
    limits: 'Custom posts/day, custom channels',
    cta: 'Contact sales',
    action: 'enterprise',
  },
];

export default function PricingPage() {
  const [status, setStatus] = useState<string | null>(null);
  const origin = useMemo(() => (typeof window === 'undefined' ? '' : window.location.origin), []);
  const workspaceId = 'default-workspace';

  const handleAction = async (action: string) => {
    if (action === 'free') {
      setStatus('Downgrading to Free…');
      await api.billing.downgrade({ workspaceId, cancelAtPeriodEnd: true });
      setStatus('Downgrade scheduled at period end.');
      return;
    }
    if (action === 'pro' || action === 'enterprise') {
      setStatus(`Redirecting to Stripe for ${action}…`);
      const res = await api.billing.checkout({
        plan: action as 'pro' | 'enterprise',
        workspaceId,
        successUrl: `${origin}/pricing?status=success`,
        cancelUrl: `${origin}/pricing?status=cancel`,
      });
      if (res?.url) {
        window.location.href = res.url;
      } else {
        setStatus('Checkout session missing URL');
      }
    }
  };

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Automatic Posting · Pricing</p>
        <h1>Pick a plan, stay on schedule.</h1>
        <p className={styles.sub}>Scale from solo creator to enterprise without switching tools.</p>
        {status && <p className={styles.sub}>{status}</p>}
      </section>
      <section className={styles.grid}>
        {tiers.map((tier) => (
          <article key={tier.name} className={styles.card} data-featured={tier.featured || false}>
            <div>
              <p className={styles.name}>{tier.name}</p>
              <p className={styles.price}>{tier.price}</p>
              <p className={styles.desc}>{tier.desc}</p>
            </div>
            <p className={styles.limits}>{tier.limits}</p>
            <button className={styles.cta} onClick={() => handleAction(tier.action)}>
              {tier.cta}
            </button>
          </article>
        ))}
      </section>
    </main>
  );
}
