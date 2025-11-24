import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Platform } from '@prisma/client';
import { AdminService } from './admin.service';
import { Roles } from '../auth/role.decorator';
import { AuthGuard } from '@nestjs/passport';

@Controller('admin')
@Roles('owner')
@UseGuards(AuthGuard('jwt'))
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('jobs')
  jobs() {
    return this.adminService.listJobs();
  }

  @Get('tokens')
  tokens() {
    return this.adminService.listTokens();
  }

  @Get('logs')
  logs() {
    return this.adminService.listLogs();
  }

  @Get('metrics')
  metrics() {
    return this.adminService.metrics();
  }

  @Get('errors')
  errors() {
    return this.adminService.errors();
  }

  @Post('jobs/:id/rerun')
  rerun(@Param('id') id: string) {
    return this.adminService.rerun(id);
  }

  @Post('queue/:platform/pause')
  pause(@Param('platform') platform: Platform) {
    return this.adminService.pauseQueue(platform);
  }

  @Post('queue/:platform/resume')
  resume(@Param('platform') platform: Platform) {
    return this.adminService.resumeQueue(platform);
  }
}
