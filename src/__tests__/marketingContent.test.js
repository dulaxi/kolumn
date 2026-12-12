import { describe, it, expect } from 'vitest'
import { FEATURE_PAGES } from '../content/features'
import { SOLUTIONS_LIST } from '../content/solutions'

// The detail pages read these arrays unguarded in places (tabs[0], helps[0]),
// so an empty one is a content bug, not a rendering case.
describe('marketing content completeness', () => {
  for (const [slug, page] of Object.entries(FEATURE_PAGES)) {
    it(`feature "${slug}" has tabs, grid, plans and sibling`, () => {
      expect(page.tabs?.length).toBeGreaterThan(0)
      expect(page.grid?.length).toBeGreaterThan(0)
      expect(page.plans?.free).toBeTruthy()
      expect(page.plans?.pro).toBeTruthy()
      expect(page.sibling).toBeTruthy()
    })
  }
  for (const solution of SOLUTIONS_LIST) {
    it(`solution "${solution.slug}" has helps`, () => {
      expect(solution.helps?.length).toBeGreaterThan(0)
    })
  }
})
