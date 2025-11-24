import { BadRequestException, Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Platform } from '@prisma/client';
import { ChannelsService } from './channels.service';
import {
  CreateChannelDto,
  UpdateChannelDto,
  FacebookAuthDto,
  FacebookPagesDto,
  FacebookRefreshDto,
  InstagramAccountsDto,
  OAuthInitDto,
  TikTokAuthDto,
  TikTokRefreshDto,
  YouTubeAuthDto,
  YouTubeRefreshDto,
} from './channels.dto';
import { FacebookService } from './facebook.service';
import { InstagramService } from './instagram.service';
import { TikTokService } from './tiktok.service';
import { YouTubeService } from './youtube.service';
import { AuthGuard } from '@nestjs/passport';
import { OAuthStateService } from '../auth/oauth-state.service';
import { env } from '../config/env';

@Controller('channels')
@UseGuards(AuthGuard('jwt'))
export class ChannelsController {
  constructor(
    private readonly channelsService: ChannelsService,
    private readonly facebookService: FacebookService,
    private readonly instagramService: InstagramService,
    private readonly tiktokService: TikTokService,
    private readonly youtubeService: YouTubeService,
    private readonly oauthStateService: OAuthStateService,
  ) {}

  @Get()
  list() {
    return this.channelsService.list();
  }

  @Post()
  create(@Body() dto: CreateChannelDto) {
    return this.channelsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateChannelDto) {
    return this.channelsService.update(id, dto);
  }

  @Post('facebook/init')
  async facebookInit(@Body() dto: OAuthInitDto) {
    const state = await this.oauthStateService.createState('facebook', dto.userId);
    const redirectUri = dto.redirectUri || env.facebook.redirectUri;
    if (!redirectUri) {
      throw new BadRequestException('Redirect URI required');
    }
    const url = new URL('https://www.facebook.com/v19.0/dialog/oauth');
    url.searchParams.set('client_id', env.facebook.appId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state.state);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'pages_show_list,pages_read_engagement,pages_manage_posts');
    return { url: url.toString(), state: state.state };
  }

  @Post('facebook/oauth')
  async facebookOauth(@Body() dto: FacebookAuthDto) {
    await this.ensureState(dto.state, 'facebook');
    return this.facebookService.exchangeCode(dto);
  }

  @Post('facebook/pages')
  facebookPages(@Body() dto: FacebookPagesDto) {
    return this.facebookService.listPages(dto);
  }

  @Post('facebook/refresh')
  facebookRefresh(@Body() dto: FacebookRefreshDto) {
    return this.facebookService.refreshUserToken(dto);
  }

  @Post('instagram/init')
  async instagramInit(@Body() dto: OAuthInitDto) {
    const state = await this.oauthStateService.createState('instagram', dto.userId);
    const redirectUri = dto.redirectUri || env.facebook.redirectUri;
    if (!redirectUri) {
      throw new BadRequestException('Redirect URI required');
    }
    const url = new URL('https://www.facebook.com/v19.0/dialog/oauth');
    url.searchParams.set('client_id', env.facebook.appId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state.state);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'instagram_basic,instagram_content_publish,pages_show_list');
    return { url: url.toString(), state: state.state };
  }

  @Post('instagram/accounts')
  instagramAccounts(@Body() dto: InstagramAccountsDto) {
    return this.instagramService.listBusinessAccounts(dto);
  }

  @Post('tiktok/init')
  async tiktokInit(@Body() dto: OAuthInitDto) {
    const state = await this.oauthStateService.createState('tiktok', dto.userId);
    const redirectUri = dto.redirectUri || env.tiktok.redirectUri;
    if (!redirectUri) {
      throw new BadRequestException('Redirect URI required');
    }
    const url = new URL('https://www.tiktok.com/auth/authorize');
    url.searchParams.set('client_key', env.tiktok.clientKey);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', 'video.upload,user.info.basic');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', state.state);
    return { url: url.toString(), state: state.state };
  }

  @Post('tiktok/oauth')
  async tiktokOauth(@Body() dto: TikTokAuthDto) {
    await this.ensureState(dto.state, 'tiktok');
    return this.tiktokService.exchangeCode(dto);
  }

  @Post('tiktok/refresh')
  tiktokRefresh(@Body() dto: TikTokRefreshDto) {
    return this.tiktokService.refresh(dto);
  }

  @Post('youtube/init')
  async youtubeInit(@Body() dto: OAuthInitDto) {
    const state = await this.oauthStateService.createState('youtube', dto.userId);
    const redirectUri = dto.redirectUri || env.google.redirectUri;
    if (!redirectUri) {
      throw new BadRequestException('Redirect URI required');
    }
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', env.google.clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state.state);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'https://www.googleapis.com/auth/youtube.upload openid email');
    url.searchParams.set('access_type', 'offline');
    return { url: url.toString(), state: state.state };
  }

  @Post('youtube/oauth')
  async youtubeOauth(@Body() dto: YouTubeAuthDto) {
    await this.ensureState(dto.state, 'youtube');
    return this.youtubeService.exchangeCode(dto);
  }

  @Post('youtube/refresh')
  youtubeRefresh(@Body() dto: YouTubeRefreshDto) {
    return this.youtubeService.refresh(dto);
  }

  private async ensureState(state: string, provider: string) {
    const result = await this.oauthStateService.validateAndConsumeState(state, provider);
    if (!result) {
      throw new BadRequestException('Invalid or expired OAuth state');
    }
    return result;
  }
}
