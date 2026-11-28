import { useState } from 'react'
import { RouterProvider, createBrowserRouter } from 'react-router'
import { Providers } from '@/app/providers'
import { routes } from '@/app/routes'
import { ConfigErrorPage } from '@/app/ConfigErrorPage'
import { getSupabaseConfigError } from '@/services/supabase'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

export default function App() {
  const configError = getSupabaseConfigError()
  if (configError) return <ConfigErrorPage message={configError} />
  return <RoutedApp />
}

function RoutedApp() {
  const [router] = useState(() => createBrowserRouter(routes, { basename }))
  return <Providers><RouterProvider router={router} /></Providers>
}
