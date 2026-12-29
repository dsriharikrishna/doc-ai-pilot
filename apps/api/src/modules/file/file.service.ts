import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DocPermission, FileStatus, OrgRole } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentPermissionService } from '../document/document-permission.service';
import { PresignUploadDto } from './dto/file.dto';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/markdown',
]);

@Injectable()
export class FileService implements OnModuleInit {
  private readonly logger = new Logger(FileService.name);
  private readonly internalS3: S3Client;
  private readonly publicS3: S3Client;
  private readonly bucket: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly permService: DocumentPermissionService,
    private readonly config: ConfigService,
    private readonly events: EventEmitter2,
  ) {
    const region = this.config.get<string>('S3_REGION', 'us-east-1');
    const credentials = {
      accessKeyId: this.config.get<string>('S3_ACCESS_KEY', 'minioadmin'),
      secretAccessKey: this.config.get<string>(
        'S3_SECRET_KEY',
        'minioadmin_password',
      ),
    };
    this.bucket = this.config.get<string>('S3_BUCKET', 'doc-ai-pilot-files');

    this.internalS3 = new S3Client({
      region,
      endpoint: this.config.get<string>('S3_ENDPOINT', 'http://localhost:9000'),
      forcePathStyle: true,
      credentials,
    });

    this.publicS3 = new S3Client({
      region,
      endpoint: this.config.get<string>(
        'S3_PUBLIC_ENDPOINT',
        'http://localhost:9000',
      ),
      forcePathStyle: true,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      credentials,
    });
  }

  async onModuleInit() {
    try {
      await this.internalS3.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.internalS3.send(
          new CreateBucketCommand({ Bucket: this.bucket }),
        );
        this.logger.log(`Created S3 bucket "${this.bucket}"`);
      } catch (err) {
        this.logger.warn(`S3 bucket init skipped: ${err}`);
      }
    }

    try {
      await this.internalS3.send(
        new PutBucketCorsCommand({
          Bucket: this.bucket,
          CORSConfiguration: {
            CORSRules: [
              {
                AllowedOrigins: ['*'],
                AllowedMethods: ['GET', 'PUT', 'POST', 'HEAD'],
                AllowedHeaders: ['*'],
                ExposeHeaders: ['ETag'],
                MaxAgeSeconds: 3600,
              },
            ],
          },
        }),
      );
    } catch (err) {
      this.logger.warn(`S3 CORS config skipped: ${err}`);
    }
  }

  async presignUpload(
    organizationId: string,
    userId: string,
    orgRole: OrgRole,
    dto: PresignUploadDto,
  ) {
    if (!ALLOWED_MIME_TYPES.has(dto.mimeType)) {
      throw new BadRequestException(
        `Unsupported file type: ${dto.mimeType}`,
      );
    }

    const perm = await this.permService.resolvePermission(
      organizationId,
      dto.documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(perm, DocPermission.EDITOR);

    const safeName = dto.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const s3Key = `${organizationId}/${dto.documentId}/${randomUUID()}-${safeName}`;

    const file = await this.prisma.fileRecord.create({
      data: {
        organizationId,
        documentId: dto.documentId,
        uploadedById: userId,
        fileName: dto.fileName,
        s3Key,
        mimeType: dto.mimeType,
        sizeBytes: BigInt(dto.sizeBytes),
        status: FileStatus.PENDING,
      },
    });

    const presignedPutUrl = await getSignedUrl(
      this.publicS3,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: s3Key,
        ContentType: dto.mimeType,
      }),
      { expiresIn: 300 },
    );

    return {
      fileId: file.id,
      s3Key,
      presignedPutUrl,
    };
  }

  async confirmUpload(
    organizationId: string,
    fileId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const file = await this.prisma.fileRecord.findFirst({
      where: { id: fileId, organizationId },
    });
    if (!file) throw new NotFoundException('File record not found');

    const perm = await this.permService.resolvePermission(
      organizationId,
      file.documentId,
      userId,
      orgRole,
    );
    this.permService.assertAtLeast(perm, DocPermission.EDITOR);

    await this.internalS3.send(
      new HeadObjectCommand({ Bucket: this.bucket, Key: file.s3Key }),
    );

    const updated = await this.prisma.fileRecord.update({
      where: { id: file.id },
      data: { status: FileStatus.READY },
    });

    this.events.emit('file.uploaded', {
      organizationId,
      documentId: file.documentId,
      fileId: file.id,
      mimeType: file.mimeType,
      s3Key: file.s3Key,
    });

    return {
      ...updated,
      sizeBytes: Number(updated.sizeBytes),
    };
  }

  async listDocumentFiles(
    organizationId: string,
    documentId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    await this.permService.resolvePermission(
      organizationId,
      documentId,
      userId,
      orgRole,
    );

    const rows = await this.prisma.fileRecord.findMany({
      where: { organizationId, documentId, status: FileStatus.READY },
      include: {
        uploadedBy: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({ ...r, sizeBytes: Number(r.sizeBytes) }));
  }

  async getDownloadUrl(
    organizationId: string,
    fileId: string,
    userId: string,
    orgRole: OrgRole,
  ) {
    const file = await this.prisma.fileRecord.findFirst({
      where: { id: fileId, organizationId, status: FileStatus.READY },
    });
    if (!file) throw new NotFoundException('File not found');

    await this.permService.resolvePermission(
      organizationId,
      file.documentId,
      userId,
      orgRole,
    );

    const url = await getSignedUrl(
      this.publicS3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: file.s3Key,
        ResponseContentType: file.mimeType,
      }),
      { expiresIn: 120 },
    );

    return {
      fileId: file.id,
      fileName: file.fileName,
      mimeType: file.mimeType,
      url,
    };
  }
}
