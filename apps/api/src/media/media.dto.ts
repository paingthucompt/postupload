export class CreateMediaDto {
  url!: string;
  mimeType?: string;
  size?: number;
}

export class UpdateMediaDto {
  mimeType?: string;
  size?: number;
}
