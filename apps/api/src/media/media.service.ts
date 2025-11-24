import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMediaDto, UpdateMediaDto } from './media.dto';

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.mediaFile.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async create(_dto: CreateMediaDto) {
    return { message: 'create media stub' };
  }

  async update(id: string, _dto: UpdateMediaDto) {
    return this.prisma.mediaFile.update({
      where: { id },
      data: { mimeType: _dto.mimeType, size: _dto.size },
    });
  }

  async upload(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const key = this.generateKey(file.originalname);

    const { url, bucket, storageKey } =
      env.storageDriver === 's3'
        ? await this.uploadToS3(key, file)
        : await this.uploadToLocal(key, file);

    const media = await this.prisma.mediaFile.create({
      data: {
        url,
        mimeType: file.mimetype,
        size: file.size,
        bucket: bucket || undefined,
        key: storageKey,
      },
    });

    return {
      id: media.id,
      url: media.url,
      type: media.mimeType,
      size: media.size,
      duration: media.durationSeconds ?? null,
    };
  }

  private generateKey(originalName: string) {
    const safeName = originalName.replace(/\s+/g, '-');
    const hash = crypto.randomBytes(6).toString('hex');
    return `${Date.now()}-${hash}-${safeName}`;
  }

  private async uploadToLocal(filename: string, file: Express.Multer.File) {
    await fs.mkdir(env.uploadsDir, { recursive: true });
    const targetPath = path.join(env.uploadsDir, filename);
    await fs.writeFile(targetPath, file.buffer);

    return {
      url: `/uploads/${filename}`,
      bucket: undefined as string | undefined,
      storageKey: filename,
    };
  }

  private getS3Client() {
    if (!env.s3.bucket) {
      throw new InternalServerErrorException('S3 bucket is not configured');
    }

    return new S3Client({
      region: env.s3.region,
      endpoint: env.s3.endpoint,
      credentials:
        env.s3.accessKeyId && env.s3.secretAccessKey
          ? { accessKeyId: env.s3.accessKeyId, secretAccessKey: env.s3.secretAccessKey }
          : undefined,
    });
  }

  private async uploadToS3(key: string, file: Express.Multer.File) {
    const client = this.getS3Client();
    const bucket = env.s3.bucket;

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    const endpoint = env.s3.endpoint ?? `https://s3.${env.s3.region}.amazonaws.com`;
    const url = `${endpoint.replace(/\/$/, '')}/${bucket}/${key}`;

    return { url, bucket, storageKey: key };
  }
}
