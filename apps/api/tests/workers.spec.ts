import { queueNames } from '../../worker/src/shared';

describe('Worker queue naming', () => {
  it('has queues per platform', () => {
    expect(queueNames.FACEBOOK).toBe('post-facebook');
    expect(queueNames.INSTAGRAM).toBe('post-instagram');
    expect(queueNames.TIKTOK).toBe('post-tiktok');
    expect(queueNames.YOUTUBE).toBe('post-youtube');
  });
});
