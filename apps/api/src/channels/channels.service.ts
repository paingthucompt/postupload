import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChannelDto, UpdateChannelDto } from './channels.dto';

@Injectable()
export class ChannelsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return { message: 'list channels stub' };
  }

  async create(_dto: CreateChannelDto) {
    return { message: 'create channel stub' };
  }

  async update(id: string, _dto: UpdateChannelDto) {
    return { message: `update channel ${id} stub` };
  }
}
