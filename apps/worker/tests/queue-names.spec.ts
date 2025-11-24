import { queueNames } from '../src/shared';

describe('Queue naming', () => {
  it('maps platforms to queues', () => {
    expect(queueNames.FACEBOOK).toBe('post-facebook');
    expect(queueNames.INSTAGRAM).toBe('post-instagram');
    expect(queueNames.TIKTOK).toBe('post-tiktok');
    expect(queueNames.YOUTUBE).toBe('post-youtube');
  });
});
