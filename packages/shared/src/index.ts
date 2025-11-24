export type HealthSummary = {
  status: 'ok';
  timestamp: string;
  environment: 'development' | 'production' | 'test';
};

export function formatGreeting(target: string) {
  return `Hello, ${target}. Your monorepo is ready.`;
}

export function sharedSummary(timestamp: Date): HealthSummary {
  return {
    status: 'ok',
    timestamp: timestamp.toISOString(),
    environment: (process.env.NODE_ENV as HealthSummary['environment']) || 'development',
  };
}
