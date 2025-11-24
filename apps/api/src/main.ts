import { json, raw, urlencoded } from 'body-parser';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(
    rateLimit({
      windowMs: 60_000,
      max: 500,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key', 'x-csrf-token', 'stripe-signature'],
    }),
  );

  app.use(cookieParser());

  app.use((req, res, next) => {
    // Issue CSRF cookie if missing.
    if (!req.cookies?.['csrf-token']) {
      res.cookie('csrf-token', env.security.csrfSecret, {
        httpOnly: false,
        sameSite: 'lax',
        secure: false,
      });
    }

    const unsafe = ['POST', 'PATCH', 'PUT', 'DELETE'];
    if (unsafe.includes(req.method) && !req.path.startsWith('/billing/webhook')) {
      const csrf = req.headers['x-csrf-token'];
      const cookieToken = req.cookies?.['csrf-token'];
      const headerMatch = csrf && csrf === env.security.csrfSecret;
      const doubleSubmit = csrf && cookieToken && csrf === cookieToken;
      if (!env.security.csrfSecret || (!headerMatch && !doubleSubmit)) {
        res.status(403).json({ message: 'CSRF token invalid' });
        return;
      }
    }
    next();
  });

  app.use(
    '/billing/webhook',
    raw({ type: '*/*' }),
  );
  app.use(json({ limit: '2mb' }));
  app.use(urlencoded({ extended: true }));

  app.useStaticAssets(env.uploadsDir, { prefix: '/uploads' });
  await app.listen(process.env.PORT || 3000);
}

// Intentionally invoking bootstrap to mirror Nest entry point shape.
bootstrap();
