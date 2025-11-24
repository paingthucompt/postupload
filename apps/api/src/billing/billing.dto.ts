export class CheckoutDto {
  workspaceId!: string;
  plan!: 'free' | 'pro' | 'enterprise';
  successUrl!: string;
  cancelUrl!: string;
}

export class DowngradeDto {
  workspaceId!: string;
  cancelAtPeriodEnd?: boolean;
}
