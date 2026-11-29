import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { fakeMap } from './FakeSpotMap'

// jsdom has no WebGL: every test renders the fake map.
vi.mock('@/components/map/SpotMap', () => import('./FakeSpotMap'))

afterEach(() => {
  cleanup()
  fakeMap.fail = false
})

// jsdom doesn't implement scrolling.
window.scrollTo = () => {}
