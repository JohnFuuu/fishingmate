import { useState } from 'react'
import { RouterProvider, createBrowserRouter } from 'react-router'
import { Providers } from '@/app/providers'
import { routes } from '@/app/routes'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

export default function App() {
  const [router] = useState(() => createBrowserRouter(routes, { basename }))
  return <Providers><RouterProvider router={router} /></Providers>
}
