export class CreateChannelDto {
  name!: string;
  platform!: string;
  externalId!: string;
}

export class UpdateChannelDto {
  name?: string;
}

export class FacebookAuthDto {
  code!: string;
  redirectUri?: string;
  userId!: string;
  state!: string;
}

export class FacebookPagesDto {
  userId!: string;
  accessToken?: string;
}

export class FacebookRefreshDto {
  userId!: string;
}

export class InstagramAccountsDto {
  userId!: string;
}

export class TikTokAuthDto {
  code!: string;
  redirectUri?: string;
  userId!: string;
  state!: string;
}

export class TikTokRefreshDto {
  userId!: string;
}

export class YouTubeAuthDto {
  code!: string;
  redirectUri?: string;
  userId!: string;
  state!: string;
}

export class OAuthInitDto {
  userId?: string;
  redirectUri?: string;
}

export class YouTubeRefreshDto {
  userId!: string;
}
