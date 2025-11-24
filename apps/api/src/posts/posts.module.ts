import { Module } from '@nestjs/common';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queues/queue.service';

@Module({
  controllers: [PostsController],
  providers: [PostsService, PrismaService, QueueService],
  exports: [PostsService],
})
export class PostsModule {}
