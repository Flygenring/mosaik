import {describe, expect, it} from 'vitest'
import {computeItemsPerPage} from './pdfPagination'

describe('computeItemsPerPage', () => {
	it('keeps single-page lists intact', () => {
		expect(computeItemsPerPage(20, 34)).toBe(34)
		expect(computeItemsPerPage(34, 34)).toBe(34)
	})

	it('targets roughly four-fifths fill on earlier pages across multi-page lists', () => {
		expect(computeItemsPerPage(35, 34)).toBe(27) // 27 + 8
		expect(computeItemsPerPage(70, 34)).toBe(27) // 27 + 27 + 16
		expect(computeItemsPerPage(120, 34)).toBe(30) // 4 pages: lifts above 27 to avoid a 5th page
	})

	it('guards tiny capacities without returning zero', () => {
		expect(computeItemsPerPage(5, 0)).toBe(1)
	})
})
