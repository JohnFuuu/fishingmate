import { render } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { Providers, createQueryClient } from '@/app/providers'
import { routes } from '@/app/routes'
import { SIGNED_OUT, type AuthState } from '@/services/auth'

export function renderApp(path: string, opts: { auth?: AuthState } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } })
  return { router, ...render(<Providers client={client} auth={opts.auth ?? SIGNED_OUT}><RouterProvider router={router} /></Providers>) }
}
