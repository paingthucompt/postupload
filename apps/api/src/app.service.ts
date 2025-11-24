import { Injectable } from '@nestjs/common';
import { sharedSummary } from '@packages/shared';

@Injectable()
export class AppService {
  health() {
    const timestamp = new Date();
    return {
      status: 'ok',
      updated: timestamp.toISOString(),
      summary: sharedSummary(timestamp),
    };
  }
}
