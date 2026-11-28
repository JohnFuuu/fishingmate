import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { ServiceError, errorMessage } from '@/services/errors'
import { EmptyState } from './ui'
import { Icon } from './Icon'

type Props<T> = {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
  /** Shown when `isEmpty(data)` is true. */
  empty?: ReactNode
  isEmpty?: (data: T) => boolean
  /** Shown instead of the generic error when the service reports a *_NOT_FOUND code. */
  notFound?: ReactNode
  loadingLabel?: string
}

/** Loading / Error + Retry / Empty / data, per spec §4.2. */
export function AsyncState<T>({ query, children, empty, isEmpty, notFound, loadingLabel = 'Loading…' }: Props<T>) {
  if (query.isPending) return <div className="loading-state" role="status"><span className="spinner" />{loadingLabel}</div>
  if (query.isError) {
    const e = query.error
    if (notFound && e instanceof ServiceError && e.code.endsWith('NOT_FOUND')) return <>{notFound}</>
    return (
      <div className="empty-state error-state" role="alert">
        <span><Icon name="alert" size={25} /></span>
        <h3>Couldn’t load this</h3>
        <p>{errorMessage(e)}</p>
        <button className="retry-btn" onClick={() => query.refetch()} disabled={query.isFetching}>{query.isFetching ? 'Retrying…' : 'Retry'}</button>
      </div>
    )
  }
  if (empty && isEmpty?.(query.data)) return <>{empty}</>
  return <>{children(query.data)}</>
}
