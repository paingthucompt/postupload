import { Role } from '@prisma/client';

export class CreateWorkspaceDto {
  name!: string;
  slug!: string;
}

export class AddMemberDto {
  userId!: string;
  workspaceId!: string;
  role!: Role;
}

export class CaptionTemplateDto {
  workspaceId!: string;
  title!: string;
  body!: string;
  platform?: string;
}
