import { useState } from 'react';
import { GlassPanel } from '../cards/glass-panel';
import styles from './create-post.module.css';

type Props = {
  onSubmit: (payload: { title?: string; content: string; type: string; scheduledAt?: string }) => Promise<{ id: string }>;
  onPublish: (postId: string) => Promise<void>;
  status?: string | null;
};

export function CreatePostSection({ onSubmit, onPublish, status }: Props) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState('TEXT');
  const [scheduledAt, setScheduledAt] = useState('');
  const [lastPostId, setLastPostId] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const post = await onSubmit({ title, content, type, scheduledAt });
    setLastPostId(post.id);
  };

  const handlePublish = async () => {
    if (lastPostId) {
      await onPublish(lastPostId);
    }
  };

  return (
    <div className={styles.grid}>
      <GlassPanel
        title="Compose"
        subtitle="Create a post and queue it for publishing via workers."
        action={<button className={styles.action} onClick={handlePublish}>Publish</button>}
      >
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            <span>Title</span>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Launch teaser with neon vibe" />
          </label>
          <label>
            <span>Primary message</span>
            <textarea rows={5} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write the core caption or thread" />
          </label>
          <div className={styles.row}>
            <label>
              <span>Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="TEXT">Text</option>
                <option value="IMAGE">Image</option>
                <option value="VIDEO">Video</option>
              </select>
            </label>
            <label>
              <span>Schedule</span>
              <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
            </label>
          </div>
          <div className={styles.actionsRow}>
            <button type="submit" className={styles.primary}>
              Save & queue
            </button>
            {status && <span className={styles.statusText}>{status}</span>}
          </div>
        </form>
      </GlassPanel>

      <GlassPanel title="Preview" subtitle="Glass mock of the outgoing post.">
        <div className={styles.preview}>
          <div className={styles.previewHeader}>
            <div className={styles.avatar}>AP</div>
            <div>
              <p className={styles.previewTitle}>Automatic Posting</p>
              <small>{lastPostId ? `Queued #${lastPostId}` : 'Draft · neon mode'}</small>
            </div>
            <span className={styles.status}>{type}</span>
          </div>
          <div className={styles.previewBody}>
            <p>{content || 'Your caption will appear here.'}</p>
            <div className={styles.previewMedia}>
              <div className={styles.mediaGlow} />
              <span>{type === 'VIDEO' ? 'Video' : type === 'IMAGE' ? 'Image' : 'Text only'}</span>
            </div>
          </div>
          <div className={styles.previewFooter}>
            <div>
              <small>Schedule</small>
              <strong>{scheduledAt || 'Now'}</strong>
            </div>
            <div>
              <small>Type</small>
              <strong>{type}</strong>
            </div>
            <div>
              <small>Status</small>
              <strong>{status || 'Draft'}</strong>
            </div>
          </div>
        </div>
      </GlassPanel>
    </div>
  );
}
