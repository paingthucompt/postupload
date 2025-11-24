-- Drop the table if exists for clean state (adjust as needed)
CREATE TABLE "OAuthState" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "state" TEXT NOT NULL UNIQUE,
  "provider" TEXT NOT NULL,
  "userId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now()
);
