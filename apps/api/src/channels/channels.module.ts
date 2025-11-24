import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ChannelsController } from './channels.controller';
import { ChannelsService } from './channels.service';
import { PrismaService } from '../prisma/prisma.service';
import { FacebookService } from './facebook.service';
import { InstagramService } from './instagram.service';
import { TikTokService } from './tiktok.service';
import { YouTubeService } from './youtube.service';

@Module({
  imports: [AuthModule],
  controllers: [ChannelsController],
  providers: [
    ChannelsService,
    PrismaService,
    FacebookService,
    InstagramService,
    TikTokService,
    YouTubeService,
  ],
  exports: [ChannelsService, FacebookService, InstagramService, TikTokService, YouTubeService],
})
export class ChannelsModule {}
