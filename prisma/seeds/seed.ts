// Placeholder seed script for Prisma + PostgreSQL
// Replace with real data seeding logic when backend wiring is added.
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Example placeholder: no-op seed to keep migration pipeline happy.
  console.log('Seed placeholder — add seed data once models are finalized.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
