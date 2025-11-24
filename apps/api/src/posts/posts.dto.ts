export class CreatePostDto {
  title?: string;
  content!: string;
  type!: string;
  scheduledAt?: string;
  idempotencyKey?: string;
}

export class UpdatePostDto {
  title?: string;
  content?: string;
  scheduledAt?: string;
  status?: string;
}
