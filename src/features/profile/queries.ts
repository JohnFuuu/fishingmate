import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/app/AuthProvider'
import { createMyProfile, getMyProfile, getProfileStats, updateMyProfile, type NewProfileInput, type ProfilePatch } from '@/services/profiles'

/** The signed-in user's profile (null = needs onboarding). Disabled while signed out. */
export function useMyProfile() {
  const { status, userId } = useAuth()
  return useQuery({ queryKey: ['myProfile', userId], queryFn: getMyProfile, enabled: status === 'signedIn' })
}

export const useProfileStats = () => useQuery({ queryKey: ['profile', 'stats'], queryFn: getProfileStats })

export function useCreateProfile() {
  const qc = useQueryClient()
  const { userId } = useAuth()
  return useMutation({ mutationFn: (input: NewProfileInput) => createMyProfile(input), onSuccess: p => qc.setQueryData(['myProfile', userId], p) })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  const { userId } = useAuth()
  return useMutation({ mutationFn: (patch: ProfilePatch) => updateMyProfile(patch), onSuccess: p => qc.setQueryData(['myProfile', userId], p) })
}
