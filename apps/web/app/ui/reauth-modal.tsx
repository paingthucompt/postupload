'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import styles from './reauth-modal.module.css';

type Props = {
  provider?: string | null;
  from?: string | null;
};

const providerLabels: Record<string, string> = {
  facebook: 'Facebook Pages',
  instagram: 'Instagram Business',
  tiktok: 'TikTok',
  youtube: 'YouTube',
};

function normalizeProvider(provider?: string | null) {
  return (provider || 'facebook').toLowerCase();
}

export function ReauthModal({ provider, from }: Props) {
  const router = useRouter();
  const normalized = normalizeProvider(provider);
  const label = providerLabels[normalized] || 'Account';
  const fromPath = from || '/dashboard';
  const channelPath = `/channels?reauth=${normalized}`;
  const state = encodeURIComponent(fromPath);
  const oauthUrls: Record<string, string> = {
    facebook: `${process.env.NEXT_PUBLIC_OAUTH_FACEBOOK || channelPath}?state=${state}`,
    instagram: `${process.env.NEXT_PUBLIC_OAUTH_INSTAGRAM || channelPath}?state=${state}`,
    tiktok: `${process.env.NEXT_PUBLIC_OAUTH_TIKTOK || channelPath}?state=${state}`,
    youtube: `${process.env.NEXT_PUBLIC_OAUTH_YOUTUBE || channelPath}?state=${state}`,
  };

  const steps = useMemo(
    () => [
      { title: 'Open the re-connect screen', detail: 'We take you to Channels so you can refresh tokens.' },
      { title: 'Complete provider login', detail: 'Approve required scopes so we can publish again.' },
      { title: 'Return and retry', detail: 'We will replay pending publishes after re-auth.' },
    ],
    [],
  );

  const handleReauth = () => {
    const url = oauthUrls[normalized] || channelPath;
    if (url.startsWith('http')) {
      window.location.href = url;
    } else {
      router.push(url);
    }
  };

  const handleBack = () => {
    router.push(fromPath || '/dashboard');
  };

  return (
    <div className={styles.modal}>
      <div className={styles.glow} />
      <div className={styles.header}>
        <div>
          <span className={styles.badge}>Token expired</span>
          <h1 className={styles.title}>Re-authenticate {label}</h1>
          <p className={styles.subtitle}>
            Your {label} session lapsed. Reconnect to keep scheduled and bulk posts flowing without interruption.
          </p>
        </div>
      </div>

      <div className={styles.timeline}>
        {steps.map((step) => (
          <div key={step.title} className={styles.step}>
            <span className={styles.dot} />
            <div className={styles.copy}>
              <p>{step.title}</p>
              <small>{step.detail}</small>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.actions}>
        <button className={styles.primary} onClick={handleReauth}>
          Re-auth {label}
        </button>
        <button className={styles.ghost} onClick={handleBack}>
          Back to {fromPath === '/' ? 'home' : fromPath}
        </button>
      </div>

      <div className={styles.meta}>
        <div className={styles.pill}>Provider: {label}</div>
        <span className={styles.hint}>We will resume queued jobs once credentials are refreshed.</span>
      </div>
    </div>
  );
}
