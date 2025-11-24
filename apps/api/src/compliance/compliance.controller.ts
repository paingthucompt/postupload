import { Body, Controller, Delete, Post, UseGuards } from '@nestjs/common';
import { ComplianceService } from './compliance.service';
import { Roles } from '../auth/role.decorator';
import { AuthGuard } from '@nestjs/passport';

@Controller('compliance')
@Roles('owner')
@UseGuards(AuthGuard('jwt'))
export class ComplianceController {
  constructor(private readonly complianceService: ComplianceService) {}

  @Delete('user')
  deleteUser(@Body('userId') userId: string) {
    return this.complianceService.deleteUser(userId);
  }

  @Delete('workspace')
  deleteWorkspace(@Body('workspaceId') workspaceId: string) {
    return this.complianceService.deleteWorkspace(workspaceId);
  }

  @Post('export')
  exportData(@Body('userId') userId: string) {
    return this.complianceService.exportUser(userId);
  }
}
