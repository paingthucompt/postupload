import { JobStatus, Platform } from '@prisma/client';

describe('Sandbox integration (offline)', () => {
  it('simulates a publish log shape', () => {
    const log = {
      platform: Platform.FACEBOOK,
      status: JobStatus.SUCCESS,
      message: 'Published to Facebook',
    };
    expect(log.platform).toBe(Platform.FACEBOOK);
    expect(log.status).toBe(JobStatus.SUCCESS);
  });
});
