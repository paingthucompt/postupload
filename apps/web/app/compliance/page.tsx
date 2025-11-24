'use client';

import { useMemo, useState } from 'react';
import styles from './compliance.module.css';
import { api } from '../ui/use-api';

type ExportPreview = {
  posts?: number;
  channels?: number;
  logs?: number;
};

export default function CompliancePage() {
  const [userId, setUserId] = useState('demo-user');
  const [workspaceId, setWorkspaceId] = useState('demo-workspace');
  const [status, setStatus] = useState<string | null>(null);
  const [exportData, setExportData] = useState<ExportPreview | null>(null);

  const endpoints = useMemo(
    () => [
      { method: 'POST', path: '/compliance/export', desc: 'Export user data' },
      { method: 'DELETE', path: '/compliance/user', desc: 'Delete user data' },
      { method: 'DELETE', path: '/compliance/workspace', desc: 'Delete workspace data' },
    ],
    [],
  );

  const handleExport = async () => {
    setStatus('Exporting data…');
    const res = await api.compliance.exportUser(userId);
    setExportData({
      posts: res?.posts?.length || 0,
      channels: res?.channels?.length || 0,
      logs: res?.logs?.length || 0,
    });
    setStatus('Export ready');
  };

  const handleDeleteUser = async () => {
    setStatus('Submitting user deletion…');
    await api.compliance.deleteUser(userId);
    setStatus('User deletion requested');
  };

  const handleDeleteWorkspace = async () => {
    setStatus('Submitting workspace deletion…');
    await api.compliance.deleteWorkspace(workspaceId);
    setStatus('Workspace deletion requested');
  };

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Compliance · GDPR · Platform erasure</p>
        <h1 className={styles.title}>Manage data deletion & exports</h1>
        <p className={styles.sub}>
          Use these controls to export user data, request deletion, or wipe workspace content. Backend endpoints are
          linked for platform reviews.
        </p>
        {status && <p className={styles.status}>{status}</p>}
      </section>

      <section className={styles.grid}>
        <article className={styles.card}>
          <h3>Export user data</h3>
          <label className={styles.label}>User ID</label>
          <input className={styles.input} value={userId} onChange={(e) => setUserId(e.target.value)} />
          <div className={styles.actions}>
            <button className={styles.primary} onClick={handleExport}>
              Export account/data
            </button>
          </div>
          {exportData && (
            <div className={styles.json}>
              <strong>Export summary</strong>
              <pre>{JSON.stringify(exportData, null, 2)}</pre>
            </div>
          )}
        </article>

        <article className={styles.card}>
          <h3>Data deletion</h3>
          <label className={styles.label}>User ID</label>
          <input className={styles.input} value={userId} onChange={(e) => setUserId(e.target.value)} />
          <label className={styles.label}>Workspace ID</label>
          <input className={styles.input} value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} />
          <div className={styles.actions}>
            <button className={`${styles.primary} ${styles.danger}`} onClick={handleDeleteUser}>
              Delete user data
            </button>
            <button className={`${styles.primary} ${styles.danger}`} onClick={handleDeleteWorkspace}>
              Delete workspace data
            </button>
          </div>
          <p className={styles.muted}>Deletion cascades media, posts, targets, channels, tokens, and logs.</p>
        </article>

        <article className={styles.card}>
          <h3>API endpoints</h3>
          <p className={styles.muted}>These endpoints power the buttons above and can be shared for audits.</p>
          <div className={styles.endpointList}>
            {endpoints.map((ep) => (
              <div key={ep.path} className={styles.pill}>
                <span>{ep.method}</span>
                <code>{ep.path}</code>
                <span className={styles.muted}>{ep.desc}</span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
