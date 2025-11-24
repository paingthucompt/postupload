import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLogDto } from './logs.dto';

@Injectable()
export class LogsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.publishLog.findMany({
      orderBy: { executedAt: 'desc' },
      take: 50,
    });
  }

  async create(_dto: CreateLogDto) {
    return { message: 'create log stub' };
  }

  async errors() {
    return this.prisma.publishLog.findMany({
      where: { status: 'FAILED' },
      orderBy: { executedAt: 'desc' },
      take: 50,
    });
  }
}
