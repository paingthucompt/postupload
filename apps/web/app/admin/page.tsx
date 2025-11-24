'use client';

import { useEffect, useMemo, useState } from 'react';
import styles from './admin.module.css';
import { api } from '../ui/use-api';

type Job = {
  id: string;
  status: string;
  queueJobId?: string | null;
  queueName?: string | null;
  createdAt: string;
  updatedAt: string;
};

type ErrorLog = {
  id: string;
  platform: string;
  message?: string | null;
  postTargetId?: string | null;
  executedAt: string;
};

const platforms: Array<{ key: string; label: string }> = [
  { key: 'FACEBOOK', label: 'Facebook' },
  { key: 'INSTAGRAM', label: 'Instagram' },
  { key: 'TIKTOK', label: 'TikTok' },
  { key: 'YOUTUBE', label: 'YouTube' },
];

function formatTime(date: string) {
  return new Date(date).toLocaleString();
}

export default function AdminPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const failedJobs = useMemo(() => jobs.filter((j) => j.status === 'FAILED'), [jobs]);

  const load = async () => {
    setLoading(true);
    try {
      const [jobsRes, errorsRes] = await Promise.all([api.admin.listJobs(), api.admin.listErrors()]);
      setJobs(jobsRes as Job[]);
      setErrors(errorsRes as ErrorLog[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const rerun = async (id: string) => {
    setMessage('Re-running job…');
    await api.admin.rerunJob(id);
    await load();
    setMessage('Job requeued');
  };

  const pause = async (platform: string) => {
    setMessage(`Pausing ${platform}…`);
    await api.admin.pauseQueue(platform);
    setMessage(`${platform} paused`);
  };

  const resume = async (platform: string) => {
    setMessage(`Resuming ${platform}…`);
    await api.admin.resumeQueue(platform);
    setMessage(`${platform} resumed`);
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Admin Control</h1>
          <p className={styles.muted}>Failed jobs, re-runs, and queue controls</p>
        </div>
        <div className={styles.actions}>
          <button className={styles.button} onClick={load} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          {message && <span className={styles.muted}>{message}</span>}
        </div>
      </div>

      <div className={styles.grid}>
        <div className={styles.card}>
          <div className={styles.cardTitle}>
            <h3>Failed jobs</h3>
            <span className={`${styles.tag} ${styles.tagFail}`}>{failedJobs.length} failed</span>
          </div>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Status</th>
                <th>Updated</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {failedJobs.map((job) => (
                <tr key={job.id}>
                  <td>{job.id.slice(0, 8)}</td>
                  <td>
                    <span className={`${styles.tag} ${styles.tagFail}`}>{job.status}</span>
                  </td>
                  <td>{formatTime(job.updatedAt)}</td>
                  <td>
                    <button className={styles.smallBtn} onClick={() => rerun(job.id)}>
                      Re-run
                    </button>
                  </td>
                </tr>
              ))}
              {!failedJobs.length && (
                <tr>
                  <td colSpan={4} className={styles.muted}>
                    No failed jobs
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.card}>
          <div className={styles.cardTitle}>
            <h3>Queue controls</h3>
            <span className={`${styles.tag} ${styles.tagPending}`}>Live</span>
          </div>
          <div>
            {platforms.map((p) => (
              <div key={p.key} className={styles.queueRow}>
                <div>
                  <strong>{p.label}</strong>
                  <div className={styles.status}>Pause/resume for bursts or incidents</div>
                </div>
                <div className={styles.actions}>
                  <button className={styles.smallBtn} onClick={() => pause(p.key)}>
                    Pause
                  </button>
                  <button className={styles.smallBtn} onClick={() => resume(p.key)}>
                    Resume
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardTitle}>
          <h3>Recent failures</h3>
          <span className={`${styles.tag} ${styles.tagFail}`}>{errors.length}</span>
        </div>
        <div className={styles.errorList}>
          {errors.map((err) => (
            <div key={err.id} className={styles.errorItem}>
              <div className={styles.errorMeta}>
                <span className={`${styles.tag} ${styles.tagFail}`}>{err.platform}</span>
                <span>{formatTime(err.executedAt)}</span>
                {err.postTargetId && <span>Target: {err.postTargetId.slice(0, 8)}</span>}
              </div>
              <div>{err.message || 'No message provided'}</div>
            </div>
          ))}
          {!errors.length && <p className={styles.muted}>No recent failures</p>}
        </div>
      </div>
    </div>
  );
}
