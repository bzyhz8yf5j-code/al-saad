import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LastingLightPhotoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  async readByPublicFileId(viewerId: string, photoPublicId: string) {
    const photo = await this.prisma.storedFile.findFirst({
      where: {
        publicId: photoPublicId,
        status: 'READY',
        deletedAt: null,
        visibility: 'PROTECTED',
        mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] },
      },
      select: { id: true },
    });
    if (!photo) throw new NotFoundException('Memorial photo not found');

    const memorial = await this.prisma.memorialProfile.findFirst({
      where: {
        photoFileId: photo.id,
        OR: [{ status: 'ACTIVE' }, { ownerId: viewerId }],
      },
      select: { id: true },
    });
    if (!memorial) throw new NotFoundException('Memorial photo not found');

    return this.media.readStoredFile(photo.id);
  }
}
