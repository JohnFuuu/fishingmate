import { useQuery } from '@tanstack/react-query'
import { getCurrentProfile, getProfileStats } from '@/services/profiles'

export const useCurrentProfile = () => useQuery({ queryKey: ['profile', 'me'], queryFn: getCurrentProfile })
export const useProfileStats = () => useQuery({ queryKey: ['profile', 'stats'], queryFn: getProfileStats })
