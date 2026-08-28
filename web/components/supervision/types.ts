export type SupervisionSummary = {
  users: number;
  activeUsers: number;
  suspendedUsers: number;
  activeSessions: number;
  auditLogs: number;
};

export type SupervisionUserStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'BLOCKED'
  | 'DEACTIVATED';

export type SupervisionUser = {
  id: string;
  publicId: string;
  email: string | null;
  phone: string | null;
  status: SupervisionUserStatus;
  createdAt: string;
  lastLoginAt: string | null;
  profile: {
    fullName: string;
    displayName: string | null;
    gender: 'MALE' | 'FEMALE' | 'UNSPECIFIED';
    countryCode: string | null;
    city: string | null;
  } | null;
  roles: Array<{ code: string; nameAr: string }>;
};

export type SupervisionUsersPage = {
  items: SupervisionUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
};

export type SupervisionAudit = {
  id: string;
  publicId: string;
  module: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorId: string | null;
  occurredAt: string;
  metadata: unknown;
  actor: {
    publicId: string;
    email: string | null;
    profile: { fullName: string } | null;
  } | null;
};
