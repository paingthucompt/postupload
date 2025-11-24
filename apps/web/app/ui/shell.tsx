'use client';

import type { ReactNode } from 'react';
import styles from './shell.module.css';
import { Topbar } from './topbar';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.surface}>
        <Topbar />
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
