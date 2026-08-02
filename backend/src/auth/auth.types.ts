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
