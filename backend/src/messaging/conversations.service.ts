import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { MemberInteractionsService } from '../users/member-interactions.service';
import { MessagingPageQueryDto } from './dto/messaging-page-query.dto';
import { SendDirectMessageDto } from './dto/send-direct-message.dto';

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly interactions: MemberInteractionsService,
    private readonly audit: AuditService,
  ) {}

  async openDirectConversation(userId: string, targetPublicId: string) {
    const target = await this.activeTarget(targetPublicId);
    if (target.id === userId) {
      throw new BadRequestException('A direct conversation requires two users');
    }
    await this.interactions.assertInteractionAllowed(
      userId,
      targetPublicId,
      'DIRECT_MESSAGE',
    );

    const [participantOneId, participantTwoId] = [userId, target.id].sort();
    const conversation = await this.prisma.directConversation.upsert({
      where: {
        participantOneId_participantTwoId: {
          participantOneId,
          participantTwoId,
        },
      },
      create: {
        publicId: this.publicId('conv'),
        participantOneId,
        participantTwoId,
      },
      update: { status: 'ACTIVE' },
      select: {
        id: true,
        publicId: true,
        status: true,
        lastMessageAt: true,
        createdAt: true,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'MESSAGING',
      action: 'DIRECT_CONVERSATION_OPENED',
      entityType: 'DirectConversation',
      entityId: conversation.id,
      metadata: { targetPublicId },
    });

    return {
      publicId: conversation.publicId,
      status: conversation.status,
      lastMessageAt: conversation.lastMessageAt,
      createdAt: conversation.createdAt,
      participant: await this.memberSummary(target.id),
    };
  }

  async listConversations(userId: string, query: MessagingPageQueryDto) {
    const limit = query.limit ?? 20;
    const conversations = await this.prisma.directConversation.findMany({
      where: {
        OR: [{ participantOneId: userId }, { participantTwoId: userId }],
      },
      cursor: query.cursor ? { publicId: query.cursor } : undefined,
      skip: query.cursor ? 1 : 0,
      take: limit + 1,
      orderBy: [{ lastMessageAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        publicId: true,
        participantOneId: true,
        participantTwoId: true,
        status: true,
        lastMessageAt: true,
        createdAt: true,
        participantOne: {
          select: {
            id: true,
            publicId: true,
            showFullName: true,
            profile: {
              select: {
                displayName: true,
                fullName: true,
                avatarFileId: true,
              },
            },
          },
        },
        participantTwo: {
          select: {
            id: true,
            publicId: true,
            showFullName: true,
            profile: {
              select: {
                displayName: true,
                fullName: true,
                avatarFileId: true,
              },
            },
          },
        },
        messages: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            publicId: true,
            senderId: true,
            body: true,
            readAt: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            messages: {
              where: {
                senderId: { not: userId },
                readAt: null,
                deletedAt: null,
              },
            },
          },
        },
      },
    });

    const hasMore = conversations.length > limit;
    const visible = hasMore ? conversations.slice(0, limit) : conversations;
    const results = await Promise.all(
      visible.map(async (conversation) => {
        const participant =
          conversation.participantOneId === userId
            ? conversation.participantTwo
            : conversation.participantOne;
        const capabilities = await this.interactions.capabilities(
          userId,
          participant.publicId,
        );
        const lastMessage = conversation.messages[0] ?? null;

        return {
          publicId: conversation.publicId,
          status: conversation.status,
          participant: this.safeMember(participant),
          canSend: capabilities.canDirectMessage,
          relationshipBlocked: capabilities.relationshipBlocked,
          unreadCount: conversation._count.messages,
          lastMessage: lastMessage
            ? {
                publicId: lastMessage.publicId,
                sentByMe: lastMessage.senderId === userId,
                body: lastMessage.body,
                readAt: lastMessage.readAt,
                createdAt: lastMessage.createdAt,
              }
            : null,
          lastMessageAt: conversation.lastMessageAt,
          createdAt: conversation.createdAt,
        };
      }),
    );

    return {
      results,
      nextCursor:
        hasMore && visible.length > 0
          ? visible[visible.length - 1].publicId
          : null,
    };
  }

  async listMessages(
    userId: string,
    conversationPublicId: string,
    query: MessagingPageQueryDto,
  ) {
    const conversation = await this.conversationForUser(
      userId,
      conversationPublicId,
    );
    const limit = query.limit ?? 30;
    const messages = await this.prisma.directMessage.findMany({
      where: { conversationId: conversation.id },
      cursor: query.cursor ? { publicId: query.cursor } : undefined,
      skip: query.cursor ? 1 : 0,
      take: limit + 1,
      orderBy: { createdAt: 'desc' },
      select: {
        publicId: true,
        senderId: true,
        body: true,
        readAt: true,
        editedAt: true,
        deletedAt: true,
        createdAt: true,
      },
    });

    const hasMore = messages.length > limit;
    const visible = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor =
      hasMore && visible.length > 0
        ? visible[visible.length - 1].publicId
        : null;

    return {
      conversationPublicId,
      messages: visible.reverse().map((message) => ({
        publicId: message.publicId,
        sentByMe: message.senderId === userId,
        body: message.deletedAt ? null : message.body,
        isDeleted: Boolean(message.deletedAt),
        readAt: message.readAt,
        editedAt: message.editedAt,
        createdAt: message.createdAt,
      })),
      nextCursor,
    };
  }

  async sendMessage(
    userId: string,
    conversationPublicId: string,
    dto: SendDirectMessageDto,
  ) {
    const body = dto.body.trim();
    if (!body) throw new BadRequestException('Message body cannot be blank');

    const conversation = await this.conversationForUser(
      userId,
      conversationPublicId,
    );
    const target =
      conversation.participantOneId === userId
        ? conversation.participantTwo
        : conversation.participantOne;

    await this.interactions.assertInteractionAllowed(
      userId,
      target.publicId,
      'DIRECT_MESSAGE',
    );

    const now = new Date();
    const message = await this.prisma.$transaction(async (tx) => {
      const created = await tx.directMessage.create({
        data: {
          publicId: this.publicId('msg'),
          conversationId: conversation.id,
          senderId: userId,
          body,
        },
        select: {
          id: true,
          publicId: true,
          body: true,
          createdAt: true,
        },
      });
      await tx.directConversation.update({
        where: { id: conversation.id },
        data: { status: 'ACTIVE', lastMessageAt: now },
      });
      return created;
    });

    await this.audit.write({
      actorId: userId,
      module: 'MESSAGING',
      action: 'DIRECT_MESSAGE_SENT',
      entityType: 'DirectMessage',
      entityId: message.id,
      metadata: {
        conversationPublicId,
        targetPublicId: target.publicId,
      },
    });

    return {
      publicId: message.publicId,
      conversationPublicId,
      sentByMe: true,
      body: message.body,
      readAt: null,
      createdAt: message.createdAt,
    };
  }

  async markRead(userId: string, conversationPublicId: string) {
    const conversation = await this.conversationForUser(
      userId,
      conversationPublicId,
    );
    const result = await this.prisma.directMessage.updateMany({
      where: {
        conversationId: conversation.id,
        senderId: { not: userId },
        readAt: null,
        deletedAt: null,
      },
      data: { readAt: new Date() },
    });
    return { markedRead: result.count };
  }

  async deleteOwnMessage(
    userId: string,
    conversationPublicId: string,
    messagePublicId: string,
  ) {
    const conversation = await this.conversationForUser(
      userId,
      conversationPublicId,
    );
    const message = await this.prisma.directMessage.findFirst({
      where: {
        publicId: messagePublicId,
        conversationId: conversation.id,
        senderId: userId,
      },
      select: { id: true, deletedAt: true },
    });
    if (!message) throw new NotFoundException('Message not found');
    if (!message.deletedAt) {
      await this.prisma.directMessage.update({
        where: { id: message.id },
        data: {
          body: 'تم حذف الرسالة',
          deletedAt: new Date(),
        },
      });
      await this.audit.write({
        actorId: userId,
        module: 'MESSAGING',
        action: 'DIRECT_MESSAGE_DELETED',
        entityType: 'DirectMessage',
        entityId: message.id,
        metadata: { conversationPublicId },
      });
    }
    return { deleted: true, publicId: messagePublicId };
  }

  private async conversationForUser(
    userId: string,
    conversationPublicId: string,
  ) {
    const conversation = await this.prisma.directConversation.findFirst({
      where: {
        publicId: conversationPublicId,
        OR: [{ participantOneId: userId }, { participantTwoId: userId }],
      },
      select: {
        id: true,
        publicId: true,
        participantOneId: true,
        participantTwoId: true,
        participantOne: { select: { publicId: true } },
        participantTwo: { select: { publicId: true } },
      },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  private async activeTarget(publicId: string) {
    const user = await this.prisma.user.findUnique({
      where: { publicId },
      select: { id: true, publicId: true, status: true, deletedAt: true },
    });
    if (!user || user.status !== 'ACTIVE' || user.deletedAt) {
      throw new NotFoundException('Member not found');
    }
    return user;
  }

  private async memberSummary(userId: string) {
    const member = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        publicId: true,
        showFullName: true,
        profile: {
          select: {
            displayName: true,
            fullName: true,
            avatarFileId: true,
          },
        },
      },
    });
    if (!member) throw new NotFoundException('Member not found');
    return this.safeMember({ id: userId, ...member });
  }

  private safeMember(member: {
    id: string;
    publicId: string;
    showFullName: boolean;
    profile: {
      displayName: string | null;
      fullName: string;
      avatarFileId: string | null;
    } | null;
  }) {
    return {
      publicId: member.publicId,
      displayName:
        member.profile?.displayName ??
        (member.showFullName ? member.profile?.fullName : null) ??
        'عضو السعد',
      avatarUrl: member.profile?.avatarFileId
        ? `/api/v1/members/${member.publicId}/avatar`
        : null,
    };
  }

  private publicId(prefix: 'conv' | 'msg'): string {
    const length = prefix === 'conv' ? 15 : 16;
    return `${prefix}_${randomBytes(10).toString('hex').slice(0, length)}`;
  }
}
