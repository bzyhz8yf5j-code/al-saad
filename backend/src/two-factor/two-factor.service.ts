import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_PERIOD_SECONDS = 30;
const TWO_FACTOR_CHALLENGE_SECONDS = 300;

type RecoveryCodePayload = {
  hashes: string[];
  [key: string]: string[];
};

@Injectable()
export class TwoFactorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async enroll(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        publicId: true,
        email: true,
        twoFactorAuthentication: {
          select: { isEnabled: true },
        },
      },
    });

    if (!user) throw new BadRequestException('User not found');
    if (user.twoFactorAuthentication?.isEnabled) {
      throw new ConflictException('Two-factor authentication is already enabled');
    }

    const secret = this.base32Encode(randomBytes(20));
    const recoveryCodes = Array.from({ length: 10 }, () =>
      `${randomBytes(2).toString('hex')}-${randomBytes(2).toString('hex')}`.toUpperCase(),
    );
    const recoveryPayload: RecoveryCodePayload = {
      hashes: recoveryCodes.map((code) =>
        this.sha256(this.normalizeRecoveryCode(code)),
      ),
    };

    await this.prisma.twoFactorAuthentication.upsert({
      where: { userId },
      create: {
        publicId: this.publicId('2fa'),
        userId,
        secretEncrypted: this.encrypt(secret),
        recoveryCodes: recoveryPayload,
        isEnabled: false,
      },
      update: {
        secretEncrypted: this.encrypt(secret),
        recoveryCodes: recoveryPayload,
        isEnabled: false,
        enabledAt: null,
        disabledAt: null,
        lastUsedAt: null,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'AUTH',
      action: 'TWO_FACTOR_ENROLLMENT_STARTED',
      entityType: 'User',
      entityId: userId,
    });

    const label = `Al-Saad:${user.email ?? user.publicId}`;
    const otpauthUri =
      `otpauth://totp/${encodeURIComponent(label)}` +
      `?secret=${secret}&issuer=${encodeURIComponent('Al-Saad')}` +
      `&algorithm=SHA1&digits=6&period=${TOTP_PERIOD_SECONDS}`;

    return { secret, otpauthUri, recoveryCodes };
  }

  async enable(userId: string, code: string) {
    const record = await this.prisma.twoFactorAuthentication.findUnique({
      where: { userId },
    });
    if (!record) {
      throw new BadRequestException('Two-factor enrollment not found');
    }
    if (!this.verifyTotp(this.decrypt(record.secretEncrypted), code)) {
      throw new BadRequestException('Invalid two-factor code');
    }

    await this.prisma.twoFactorAuthentication.update({
      where: { userId },
      data: {
        isEnabled: true,
        enabledAt: new Date(),
        disabledAt: null,
        lastUsedAt: new Date(),
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'AUTH',
      action: 'TWO_FACTOR_ENABLED',
      entityType: 'User',
      entityId: userId,
    });

    return { enabled: true };
  }

  async disable(userId: string, code: string) {
    const valid = await this.verifyUserCode(userId, code);
    if (!valid) throw new BadRequestException('Invalid two-factor code');

    await this.prisma.twoFactorAuthentication.delete({ where: { userId } });
    await this.prisma.securityToken.updateMany({
      where: {
        userId,
        type: 'TWO_FACTOR_CHALLENGE',
        status: 'ACTIVE',
      },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    await this.audit.write({
      actorId: userId,
      module: 'AUTH',
      action: 'TWO_FACTOR_DISABLED',
      entityType: 'User',
      entityId: userId,
    });

    return { disabled: true };
  }

  async isEnabled(userId: string): Promise<boolean> {
    const record = await this.prisma.twoFactorAuthentication.findUnique({
      where: { userId },
      select: { isEnabled: true },
    });
    return record?.isEnabled === true;
  }

  async createLoginChallenge(userId: string) {
    await this.prisma.securityToken.updateMany({
      where: {
        userId,
        type: 'TWO_FACTOR_CHALLENGE',
        status: 'ACTIVE',
      },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    const challengeToken = randomBytes(32).toString('base64url');
    await this.prisma.securityToken.create({
      data: {
        publicId: this.publicId('tfc'),
        userId,
        type: 'TWO_FACTOR_CHALLENGE',
        tokenHash: this.sha256(challengeToken),
        expiresAt: new Date(
          Date.now() + TWO_FACTOR_CHALLENGE_SECONDS * 1_000,
        ),
      },
    });

    return {
      requiresTwoFactor: true as const,
      challengeToken,
      expiresIn: TWO_FACTOR_CHALLENGE_SECONDS,
    };
  }

  async consumeLoginChallenge(
    challengeToken: string,
    code: string,
  ): Promise<string> {
    const token = await this.prisma.securityToken.findUnique({
      where: { tokenHash: this.sha256(challengeToken) },
    });

    if (
      !token?.userId ||
      token.type !== 'TWO_FACTOR_CHALLENGE' ||
      token.status !== 'ACTIVE' ||
      token.expiresAt <= new Date()
    ) {
      throw new UnauthorizedException(
        'Invalid or expired two-factor challenge',
      );
    }

    const valid = await this.verifyUserCode(token.userId, code);
    if (!valid) {
      const nextAttempt = token.attemptCount + 1;
      await this.prisma.securityToken.update({
        where: { id: token.id },
        data: {
          attemptCount: { increment: 1 },
          ...(nextAttempt >= token.maxAttempts
            ? { status: 'REVOKED', revokedAt: new Date() }
            : {}),
        },
      });
      await this.audit.write({
        actorId: token.userId,
        module: 'AUTH',
        action: 'TWO_FACTOR_LOGIN_FAILED',
        entityType: 'SecurityToken',
        entityId: token.id,
      });
      throw new UnauthorizedException('Invalid two-factor code');
    }

    await this.prisma.securityToken.update({
      where: { id: token.id },
      data: { status: 'USED', usedAt: new Date() },
    });
    await this.audit.write({
      actorId: token.userId,
      module: 'AUTH',
      action: 'TWO_FACTOR_LOGIN_VERIFIED',
      entityType: 'SecurityToken',
      entityId: token.id,
    });

    return token.userId;
  }

  private async verifyUserCode(
    userId: string,
    code: string,
  ): Promise<boolean> {
    const record = await this.prisma.twoFactorAuthentication.findUnique({
      where: { userId },
    });
    if (!record?.isEnabled) return false;

    const normalized = code.trim().toUpperCase();
    if (/^\d{6}$/.test(normalized)) {
      const valid = this.verifyTotp(
        this.decrypt(record.secretEncrypted),
        normalized,
      );
      if (valid) {
        await this.prisma.twoFactorAuthentication.update({
          where: { userId },
          data: { lastUsedAt: new Date() },
        });
      }
      return valid;
    }

    const payload = this.recoveryPayload(record.recoveryCodes);
    const recoveryHash = this.sha256(
      this.normalizeRecoveryCode(normalized),
    );
    const index = payload.hashes.findIndex((itemHash) =>
      this.safeEqual(itemHash, recoveryHash),
    );
    if (index < 0) return false;

    payload.hashes.splice(index, 1);
    await this.prisma.twoFactorAuthentication.update({
      where: { userId },
      data: {
        recoveryCodes: payload,
        lastUsedAt: new Date(),
      },
    });
    return true;
  }

  private verifyTotp(secret: string, candidate: string): boolean {
    if (!/^\d{6}$/.test(candidate)) return false;
    const counter = Math.floor(Date.now() / 1_000 / TOTP_PERIOD_SECONDS);
    return [-1, 0, 1].some((window) =>
      this.safeEqual(this.hotp(secret, counter + window), candidate),
    );
  }

  private hotp(secret: string, counter: number): string {
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigUInt64BE(BigInt(counter));
    const digest = createHmac('sha1', this.base32Decode(secret))
      .update(counterBuffer)
      .digest();
    const offset = digest[digest.length - 1] & 0x0f;
    const value =
      ((digest[offset] & 0x7f) << 24) |
      ((digest[offset + 1] & 0xff) << 16) |
      ((digest[offset + 2] & 0xff) << 8) |
      (digest[offset + 3] & 0xff);
    return (value % 1_000_000).toString().padStart(6, '0');
  }

  private base32Encode(buffer: Buffer): string {
    let bits = '';
    for (const byte of buffer) {
      bits += byte.toString(2).padStart(8, '0');
    }
    let encoded = '';
    for (let index = 0; index < bits.length; index += 5) {
      encoded +=
        BASE32_ALPHABET[
          Number.parseInt(bits.slice(index, index + 5).padEnd(5, '0'), 2)
        ];
    }
    return encoded;
  }

  private base32Decode(value: string): Buffer {
    let bits = '';
    for (const character of value.replace(/=+$/g, '').toUpperCase()) {
      const index = BASE32_ALPHABET.indexOf(character);
      if (index < 0) {
        throw new BadRequestException('Invalid two-factor secret');
      }
      bits += index.toString(2).padStart(5, '0');
    }
    const bytes: number[] = [];
    for (let index = 0; index + 8 <= bits.length; index += 8) {
      bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
    }
    return Buffer.from(bytes);
  }

  private encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(
      'aes-256-gcm',
      this.encryptionKey(),
      iv,
    );
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
  }

  private decrypt(value: string): string {
    const [ivValue, tagValue, encryptedValue] = value.split('.');
    if (!ivValue || !tagValue || !encryptedValue) {
      throw new BadRequestException(
        'Invalid encrypted two-factor secret',
      );
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey(),
      Buffer.from(ivValue, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(tagValue, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }

  private encryptionKey(): Buffer {
    const material =
      this.config.get<string>('TWO_FACTOR_ENCRYPTION_KEY') ??
      this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
    return createHash('sha256').update(material).digest();
  }

  private recoveryPayload(value: unknown): RecoveryCodePayload {
    if (value && typeof value === 'object' && 'hashes' in value) {
      const hashes = (value as { hashes?: unknown }).hashes;
      if (
        Array.isArray(hashes) &&
        hashes.every((item) => typeof item === 'string')
      ) {
        return { hashes: [...hashes] };
      }
    }
    return { hashes: [] };
  }

  private normalizeRecoveryCode(code: string): string {
    return code.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  }

  private safeEqual(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return (
      leftBuffer.length === rightBuffer.length &&
      timingSafeEqual(leftBuffer, rightBuffer)
    );
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
