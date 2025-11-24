import { Body, Controller, Headers, Post, RawBodyRequest, Req, UseGuards } from '@nestjs/common';
import Stripe from 'stripe';
import { env } from '../config/env';
import { BillingService } from './billing.service';
import { CheckoutDto, DowngradeDto } from './billing.dto';
import { Roles } from '../auth/role.decorator';
import { AuthGuard } from '@nestjs/passport';

@Controller('billing')
@Roles('owner')
@UseGuards(AuthGuard('jwt'))
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('checkout')
  createCheckout(@Body() dto: CheckoutDto) {
    return this.billingService.createCheckout(dto);
  }

  @Post('downgrade')
  downgrade(@Body() dto: DowngradeDto) {
    return this.billingService.downgrade(dto);
  }

  @Post('webhook')
  async handleWebhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature: string) {
    const secret = env.stripe.webhookSecret;
    if (!secret) {
      throw new Error('Stripe webhook secret not configured');
    }
    const rawBody = (req as any).rawBody as Buffer;
    const event = Stripe.webhooks.constructEvent(rawBody, signature, secret);
    await this.billingService.handleWebhook(event);
    return { received: true };
  }
}
