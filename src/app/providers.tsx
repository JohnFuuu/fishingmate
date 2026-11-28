import { useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ServiceError } from '@/services/errors'
import { ToastProvider } from '@/components/Toast'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Only network failures are worth retrying; permission/not-found errors are final.
        retry: (count, err) => err instanceof ServiceError && err.code === 'NETWORK_ERROR' && count < 1,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
    },
  })
}

export function Providers({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [qc] = useState(() => client ?? createQueryClient())
  return <QueryClientProvider client={qc}><ToastProvider>{children}</ToastProvider></QueryClientProvider>
}
