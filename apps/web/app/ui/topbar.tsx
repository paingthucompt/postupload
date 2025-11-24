'use client';

import { usePathname } from 'next/navigation';
import styles from './topbar.module.css';

const titles: Record<string, string> = {
  '/dashboard': 'Mission Control',
  '/create-post': 'Create Post',
  '/scheduler': 'Scheduler',
  '/channels': 'Channels',
  '/logs': 'Logs',
  '/settings': 'Settings',
  '/reauth': 'Reconnect Accounts',
  '/compliance': 'Compliance',
  '/admin': 'Admin',
};

export function Topbar() {
  const pathname = usePathname();
  const title = titles[pathname] ?? 'Automatic Posting';

  return (
    <header className={styles.topbar}>
      <div className={styles.heading}>
        <p className={styles.eyebrow}>Dark neon glass · UI prototype</p>
        <h1>{title}</h1>
      </div>
      <div className={styles.actions}>
        <div className={styles.search}>
          <span className={styles.searchIcon}>⌕</span>
          <input placeholder="Search dashboards, posts, channels" />
        </div>
        <button className={styles.ghost}>New pulse</button>
        <button className={styles.primary}>Create</button>
        <div className={styles.avatar}>AP</div>
      </div>
    </header>
  );
}
