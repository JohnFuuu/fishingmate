import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createSpot, getMySpotCount, getSpot, listSpecies, listSpotsInView, updateSpot, type SpotView } from '@/services/spots'
import type { NewSpotInput, SpotInput } from '@/types'

/** Spots in a map view; `null` view (outside the region) disables the query. */
export const useSpotsInView = (view: SpotView | null) =>
  useQuery({ queryKey: ['spots', view], queryFn: () => listSpotsInView(view!), enabled: !!view, placeholderData: keepPreviousData })

export const useSpot = (id: string) => useQuery({ queryKey: ['spot', id], queryFn: () => getSpot(id), enabled: !!id })
export const useSpecies = () => useQuery({ queryKey: ['species'], queryFn: listSpecies, staleTime: Infinity })
export const useMySpotCount = (enabled: boolean) => useQuery({ queryKey: ['spots', 'mine', 'count'], queryFn: getMySpotCount, enabled })

export function useCreateSpot() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (input: NewSpotInput) => createSpot(input), onSuccess: () => qc.invalidateQueries({ queryKey: ['spots'] }) })
}

export function useUpdateSpot(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: SpotInput) => updateSpot(id, input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spots'] }); qc.invalidateQueries({ queryKey: ['spot', id] }) },
  })
}
