export const ACCESS_COOKIE = 'al_saad_access';
export const REFRESH_COOKIE = 'al_saad_refresh';
export const REFRESH_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
