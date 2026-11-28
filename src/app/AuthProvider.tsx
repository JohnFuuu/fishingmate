import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { LOADING, subscribeToAuth, type AuthState } from '@/services/auth'

const AuthContext = createContext<AuthState>(LOADING)

/** Provides the Supabase session state. Pass `value` to pin a fixed state (used by tests and storybook-style previews). */
export function AuthProvider({ children, value }: { children: ReactNode; value?: AuthState }) {
  const [state, setState] = useState<AuthState>(value ?? LOADING)
  useEffect(() => (value ? undefined : subscribeToAuth(setState)), [value])
  return <AuthContext.Provider value={value ?? state}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
