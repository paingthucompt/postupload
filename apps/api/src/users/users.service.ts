import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return { message: 'list users stub' };
  }

  async create(_dto: CreateUserDto) {
    return { message: 'create user stub' };
  }

  async update(id: string, _dto: UpdateUserDto) {
    return { message: `update user ${id} stub` };
  }
}
