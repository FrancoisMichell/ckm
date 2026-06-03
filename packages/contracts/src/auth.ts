/**
 * Interim explicit types for auth endpoint payloads.
 * The NestJS swagger emitter does not yet emit response body schemas for
 * /auth/login, /auth/refresh, or /auth/me — generated types show
 * `content?: never` for those responses. These interfaces fill that gap until
 * the backend adds @ApiResponse decorators and openapi:generate is re-run.
 */

export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
}

export interface AuthMeResponse {
  id: string;
  registry: string;
  name: string;
  role: string;
}
