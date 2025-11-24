import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { AddMemberDto, CaptionTemplateDto, CreateWorkspaceDto } from './workspaces.dto';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get(':userId')
  list(@Param('userId') userId: string) {
    return this.workspacesService.list(userId);
  }

  @Post(':userId')
  create(@Param('userId') userId: string, @Body() dto: CreateWorkspaceDto) {
    return this.workspacesService.create(userId, dto);
  }

  @Post('member')
  addMember(@Body() dto: AddMemberDto) {
    return this.workspacesService.addMember(dto);
  }

  @Post('caption-template/:userId')
  createTemplate(@Param('userId') userId: string, @Body() dto: CaptionTemplateDto) {
    return this.workspacesService.createTemplate(userId, dto);
  }
}
