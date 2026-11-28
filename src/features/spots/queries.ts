import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createSpot, getSpot, listSpecies, listSpots, type SpotFilter } from '@/services/spots'
import type { NewSpotInput } from '@/types'

export const useSpots = (filter: SpotFilter = {}) => useQuery({ queryKey: ['spots', filter], queryFn: () => listSpots(filter) })
export const useSpot = (id: string) => useQuery({ queryKey: ['spot', id], queryFn: () => getSpot(id) })
export const useSpecies = () => useQuery({ queryKey: ['species'], queryFn: listSpecies, staleTime: Infinity })

export function useCreateSpot() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewSpotInput) => createSpot(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spots'] }); qc.invalidateQueries({ queryKey: ['profile'] }) },
  })
}
