import { Body, Controller, Get, Post } from '@nestjs/common';
import { LogsService } from './logs.service';
import { CreateLogDto } from './logs.dto';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  list() {
    return this.logsService.list();
  }

  @Post()
  create(@Body() dto: CreateLogDto) {
    return this.logsService.create(dto);
  }

  @Get('errors')
  errors() {
    return this.logsService.errors();
  }
}
