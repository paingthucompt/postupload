import { Injectable, InternalServerErrorException } from '@nestjs/common';
import Stripe from 'stripe';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto, DowngradeDto } from './billing.dto';

export const stripeClient = new Stripe(env.stripe.secretKey, { apiVersion: '2023-10-16' });

const priceMap: Record<CheckoutDto['plan'], string> = {
  free: env.stripe.priceFree,
  pro: env.stripe.pricePro,
  enterprise: env.stripe.priceEnterprise,
};

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {
    this.validatePrices();
  }

  private validatePrices() {
    const prices = Object.values(priceMap);
    const missing = prices.some((p) => !p);
    const invalid = prices.some((p) => p && !p.startsWith('price_'));
    if (missing || invalid) {
      throw new Error('Stripe price IDs are not configured correctly.');
    }
  }

  private async ensureWorkspace(workspaceId?: string) {
    if (workspaceId) {
      const found = await this.prisma.workspace.findUnique({ where: { id: workspaceId } });
      if (found) return found;
    }

    const existing = await this.prisma.workspace.findFirst();
    if (existing) return existing;

    return this.prisma.workspace.create({
      data: {
        name: 'Default Workspace',
        slug: `workspace-${Date.now()}`,
        plan: 'free',
        status: 'active',
      },
    });
  }

  async createCheckout(dto: CheckoutDto) {
    const workspace = await this.ensureWorkspace(dto.workspaceId);
    if (workspace.plan && workspace.plan !== 'free') {
      return { message: 'Workspace already subscribed', workspaceId: workspace.id };
    }

    const priceId = priceMap[dto.plan];
    if (!priceId || !priceId.startsWith('price_')) {
      throw new InternalServerErrorException('Stripe price IDs not configured');
    }

    const session = await stripeClient.checkout.sessions.create({
      mode: 'subscription',
      success_url: dto.successUrl,
      cancel_url: dto.cancelUrl,
      customer: workspace.stripeCustomerId || undefined,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        trial_period_days: 7,
      },
      metadata: { workspaceId: workspace.id, plan: dto.plan },
    });

    return { id: session.id, url: session.url };
  }

  async downgrade(dto: DowngradeDto) {
    const workspace = await this.ensureWorkspace(dto.workspaceId);
    if (!workspace.stripeSubscriptionId) {
      await this.prisma.workspace.update({
        where: { id: workspace.id },
        data: { plan: 'free', status: 'canceled' },
      });
      return { downgraded: true, plan: 'free' };
    }

    await stripeClient.subscriptions.update(workspace.stripeSubscriptionId, {
      cancel_at_period_end: dto.cancelAtPeriodEnd ?? true,
    });

    await this.prisma.workspace.update({
      where: { id: workspace.id },
      data: { status: 'canceling' },
    });

    return { downgraded: true, status: 'canceling', cancelAtPeriodEnd: dto.cancelAtPeriodEnd ?? true };
  }

  async handleWebhook(event: Stripe.Event) {
    if (!event.id) {
      return { received: true };
    }

    const duplicate = await this.prisma.stripeEvent.findUnique({ where: { eventId: event.id } });
    if (duplicate) {
      return { received: true, duplicate: true };
    }

    await this.prisma.stripeEvent.create({
      data: {
        eventId: event.id,
        type: event.type,
      },
    });

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const workspaceId = session.metadata?.workspaceId;
        if (workspaceId) {
          await this.prisma.workspace.update({
            where: { id: workspaceId },
            data: {
              plan: session.metadata?.plan,
              stripeSubscriptionId: session.subscription?.toString(),
              stripeCustomerId: session.customer?.toString(),
              status: 'active',
            },
          });
          await this.recordBilling(workspaceId, {
            eventId: event.id,
            subscriptionId: session.subscription?.toString(),
            invoiceId: session.subscription ? `${session.subscription}-checkout` : undefined,
            planId: session.metadata?.plan,
            periodEnd: session.period_end ? new Date(session.period_end * 1000) : undefined,
          });
        }
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer?.toString();
        if (customerId) {
          const workspace = await this.prisma.workspace.findFirst({
            where: { stripeCustomerId: customerId },
          });
          if (workspace) {
            await this.prisma.workspace.update({
              where: { id: workspace.id },
              data: { status: 'past_due' },
            });
            await this.recordBilling(workspace.id, {
              eventId: event.id,
              subscriptionId: invoice.subscription?.toString(),
              invoiceId: invoice.id,
              planId: workspace.plan || undefined,
              periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : undefined,
            });
          }
        }
        break;
      }
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const status = sub.status;
        const workspace = await this.prisma.workspace.findFirst({
          where: { stripeSubscriptionId: sub.id },
        });
        if (workspace) {
          await this.prisma.workspace.update({
            where: { id: workspace.id },
            data: {
              status: status === 'active' ? 'active' : status,
              plan: status === 'canceled' || status === 'unpaid' ? 'free' : workspace.plan,
            },
          });
          await this.recordBilling(workspace.id, {
            eventId: event.id,
            subscriptionId: sub.id,
            planId: workspace.plan || undefined,
            periodEnd: sub.current_period_end ? new Date(sub.current_period_end * 1000) : undefined,
          });
        }
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const workspace = await this.prisma.workspace.findFirst({
          where: { stripeSubscriptionId: sub.id },
        });
        if (workspace) {
          await this.prisma.workspace.update({
            where: { id: workspace.id },
            data: { plan: 'free', status: 'canceled' },
          });
          await this.recordBilling(workspace.id, {
            eventId: event.id,
            subscriptionId: sub.id,
            planId: workspace.plan || undefined,
          });
        }
        break;
      }
      default:
        break;
    }

    return { received: true };
  }

  private async recordBilling(workspaceId: string, payload: Partial<{
    eventId: string;
    subscriptionId: string;
    invoiceId: string;
    planId: string;
    periodEnd: Date;
  }>) {
    await this.prisma.billingRecord.create({
      data: {
        workspaceId,
        eventId: payload.eventId,
        subscriptionId: payload.subscriptionId,
        invoiceId: payload.invoiceId,
        planId: payload.planId,
        periodEnd: payload.periodEnd,
      },
    });
  }
}
