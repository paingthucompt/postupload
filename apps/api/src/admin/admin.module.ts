import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queues/queue.service';

@Module({
  controllers: [AdminController],
  providers: [AdminService, PrismaService, QueueService],
  exports: [AdminService],
})
export class AdminModule {}
