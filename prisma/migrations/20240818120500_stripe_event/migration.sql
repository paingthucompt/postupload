CREATE TABLE "StripeEvent" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "eventId" TEXT NOT NULL UNIQUE,
  "type" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now()
);

CREATE TABLE "BillingRecord" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "eventId" TEXT,
  "workspaceId" TEXT,
  "subscriptionId" TEXT,
  "invoiceId" TEXT,
  "planId" TEXT,
  "periodEnd" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace" ("id") ON DELETE SET NULL
);
