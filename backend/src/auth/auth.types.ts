export interface JwtPayload {
  sub: string;
  sid: string;
  typ: 'access' | 'refresh';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface TwoFactorChallenge {
  requiresTwoFactor: true;
  challengeToken: string;
  expiresIn: number;
}

export type LoginResult = AuthTokens | TwoFactorChallenge;
