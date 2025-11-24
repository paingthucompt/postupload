'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './sidebar.module.css';

const navLinks = [
  { href: '/dashboard', label: 'Dashboard', hint: 'Command center' },
  { href: '/create-post', label: 'Create Post', hint: 'Craft & preview' },
  { href: '/scheduler', label: 'Scheduler', hint: 'Queue & cadence' },
  { href: '/channels', label: 'Channels', hint: 'Destinations' },
  { href: '/logs', label: 'Logs', hint: 'Activity trail' },
  { href: '/settings', label: 'Settings', hint: 'Controls' },
  { href: '/compliance', label: 'Compliance', hint: 'Data & privacy' },
  { href: '/admin', label: 'Admin', hint: 'Queues & jobs' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <div className={styles.logo}>AP</div>
        <div>
          <p className={styles.title}>Automatic Posting</p>
          <p className={styles.subtitle}>Dark neon control room</p>
        </div>
      </div>

      <nav className={styles.nav}>
        {navLinks.map((item) => {
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} className={styles.link} data-active={active}>
              <span className={styles.bullet} aria-hidden>
                {active ? '◆' : '◇'}
              </span>
              <div className={styles.linkText}>
                <span>{item.label}</span>
                <small>{item.hint}</small>
              </div>
              <span className={styles.pill}>Live</span>
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <div>
          <p className={styles.statLabel}>Queue health</p>
          <div className={styles.progress}>
            <span className={styles.progressFill} style={{ width: '72%' }} />
          </div>
          <p className={styles.statValue}>72% stable · neon mode</p>
        </div>
        <div className={styles.badge}>v0.0.1 · UI only</div>
      </div>
    </aside>
  );
}
