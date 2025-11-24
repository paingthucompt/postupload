'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ReauthModal } from '../ui/reauth-modal';
import styles from './reauth.module.css';

export default function ReauthPage() {
  const params = useSearchParams();
  const provider = params.get('provider');
  const from = params.get('from');
  const status = params.get('status');
  const router = useRouter();

  useEffect(() => {
    if (status === 'success' && from) {
      const pending = window.sessionStorage.getItem('pending-request');
      if (pending) {
        try {
          const parsed = JSON.parse(pending);
          const opts = parsed.options || {};
          opts.headers = {
            ...(opts.headers || {}),
          };
          fetch(parsed.path.startsWith('http') ? parsed.path : `${process.env.NEXT_PUBLIC_API_URL || ''}${parsed.path}`, {
            method: opts.method || 'POST',
            body: opts.body,
            headers: opts.headers,
          }).finally(() => {
            window.sessionStorage.removeItem('pending-request');
            router.replace(from);
          });
          return;
        } catch {
          window.sessionStorage.removeItem('pending-request');
        }
      }
      router.replace(from);
    }
  }, [status, from, router]);

  return (
    <div className={styles.wrap}>
      <div className={styles.backdrop} />
      <div className={styles.content}>
        <ReauthModal provider={provider} from={from} />
      </div>
    </div>
  );
}
