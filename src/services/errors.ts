/** Structured error matching spec §8.1: { error: { code, message, details } }. */
export type ServiceErrorCode =
  | 'NETWORK_ERROR'
  | 'VALIDATION_ERROR'
  | 'INVALID_LOCATION'
  | 'INVALID_TIME_RANGE'
  | 'SPOT_NOT_FOUND'
  | 'ACTIVITY_NOT_FOUND'
  | 'ACTIVITY_FULL'
  | 'ACTIVITY_NOT_OPEN'
  | 'ALREADY_MEMBER'
  | 'NOT_MEMBER'
  | 'HOST_CANNOT_LEAVE'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'NOT_FRIENDS'
  | 'EMPTY_MESSAGE'
  | 'MESSAGE_TOO_LONG'
  | 'USERNAME_TAKEN'
  | 'SERVER_ERROR'

export class ServiceError extends Error {
  constructor(
    public readonly code: ServiceErrorCode,
    message: string,
    public readonly details: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'ServiceError'
  }
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong.'
}
