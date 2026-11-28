import { ServiceError } from '../errors'
import { createSeed, type MockDb } from './seed'

/**
 * In-memory stand-in for Supabase (replaced in P2). Every service call goes through `run`,
 * which adds latency, optional failure injection and returns a deep copy so callers can't mutate the store.
 */
let db: MockDb = createSeed()
let latencyMs = import.meta.env?.MODE === 'test' ? 0 : 250
let failure: ((op: string) => boolean) | null = null

export function resetMockDb(): void { db = createSeed() }
export function setMockLatency(ms: number): void { latencyMs = ms }
export function setMockFailure(fn: ((op: string) => boolean) | null): void { failure = fn }
/** Switch the signed-in mock user, for multi-account permission tests. */
export function actAs(userId: string): void { db.viewerId = userId }

export async function run<T>(op: string, fn: (db: MockDb) => T): Promise<T> {
  if (latencyMs > 0) await new Promise(r => setTimeout(r, latencyMs))
  if (failure?.(op)) throw new ServiceError('NETWORK_ERROR', 'Could not reach FishingMate. Check your connection and try again.', { op })
  return structuredClone(fn(db))
}

export const newId = (): string => crypto.randomUUID()
export const nowIso = (): string => new Date().toISOString()
