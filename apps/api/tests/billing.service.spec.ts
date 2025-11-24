import { BillingService } from '../src/billing/billing.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { stripeClient } from '../src/billing/billing.service';

describe('BillingService webhook sync', () => {
  let service: BillingService;
  let workspace: any;
  let prismaMock: Partial<PrismaService>;

  beforeEach(() => {
    workspace = {
      id: 'ws_1',
      name: 'Test',
      slug: 'test',
      plan: 'pro',
      status: 'active',
      stripeSubscriptionId: 'sub_123',
      stripeCustomerId: 'cus_123',
    };

    prismaMock = {
      workspace: {
        findUnique: jest.fn(async ({ where }: any) => (where.id === workspace.id ? workspace : null)),
        findFirst: jest.fn(async ({ where }: any = {}) => {
          if (!where) return workspace;
          if (where.stripeSubscriptionId === workspace.stripeSubscriptionId) return workspace;
          if (where.stripeCustomerId === workspace.stripeCustomerId) return workspace;
          return workspace;
        }),
        create: jest.fn(async ({ data }: any) => {
          workspace = { ...data, id: 'ws_new' };
          return workspace;
        }),
        update: jest.fn(async ({ data }: any) => {
          workspace = { ...workspace, ...data };
          return workspace;
        }),
        updateMany: jest.fn(async ({ data }: any) => {
          workspace = { ...workspace, ...data };
          return { count: 1 };
        }),
      },
    } as any;

    jest.spyOn(stripeClient.subscriptions, 'update').mockResolvedValue({ id: 'sub_123' } as any);
    service = new BillingService(prismaMock as PrismaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('handles checkout completion', async () => {
    await service.handleWebhook({
      type: 'checkout.session.completed',
      data: {
        object: {
          metadata: { workspaceId: workspace.id, plan: 'pro' },
          subscription: 'sub_new',
          customer: 'cus_new',
        },
      },
    } as any);

    expect(prismaMock.workspace.update).toHaveBeenCalled();
    expect(workspace.plan).toBe('pro');
    expect(workspace.stripeSubscriptionId).toBe('sub_new');
    expect(workspace.status).toBe('active');
  });

  it('handles payment failure', async () => {
    await service.handleWebhook({
      type: 'invoice.payment_failed',
      data: { object: { customer: workspace.stripeCustomerId } },
    } as any);

    expect(workspace.status).toBe('past_due');
  });

  it('handles subscription deletion', async () => {
    await service.handleWebhook({
      type: 'customer.subscription.deleted',
      data: { object: { id: workspace.stripeSubscriptionId } },
    } as any);

    expect(workspace.plan).toBe('free');
    expect(workspace.status).toBe('canceled');
  });

  it('handles downgrade request', async () => {
    const res = await service.downgrade({ workspaceId: workspace.id, cancelAtPeriodEnd: true });
    expect(res.downgraded).toBe(true);
    expect(workspace.status).toBe('canceling');
    expect(stripeClient.subscriptions.update).toHaveBeenCalledWith(workspace.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });
  });
});
