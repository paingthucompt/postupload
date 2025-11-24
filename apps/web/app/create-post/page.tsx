'use client';

import { useState } from 'react';
import { CreatePostSection } from '../ui/sections/create-post';
import { api } from '../ui/use-api';

export default function CreatePostPage() {
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (payload: {
    title?: string;
    content: string;
    type: string;
    scheduledAt?: string;
  }) => {
    setStatus('Saving…');
    try {
      const post = await api.createPost(payload);
      setStatus(`Post created: ${post.id}`);
      return post;
    } catch (err: any) {
      setStatus(err?.message || 'Failed to save post');
      throw err;
    }
  };

  const handlePublish = async (postId: string) => {
    setStatus('Enqueuing…');
    try {
      const res = await api.publishPost(postId);
      setStatus(`Publish jobs queued: ${res.jobs?.length || 0}`);
    } catch (err: any) {
      setStatus(err?.message || 'Failed to publish');
      throw err;
    }
  };

  return <CreatePostSection onSubmit={handleSubmit} onPublish={handlePublish} status={status} />;
}
