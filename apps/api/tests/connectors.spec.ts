import { Platform } from '@prisma/client';

describe('Connector scaffolds', () => {
  it('supports facebook/instagram/tiktok/youtube enum wiring', () => {
    expect(Platform.FACEBOOK).toBeDefined();
    expect(Platform.INSTAGRAM).toBeDefined();
    expect(Platform.TIKTOK).toBeDefined();
    expect(Platform.YOUTUBE).toBeDefined();
  });
});
