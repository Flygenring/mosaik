import {describe, expect, it} from 'vitest'
import {useMosaicProcessor} from './useMosaicProcessor'

describe('useMosaicProcessor', () => {
	it('never deletes the last remaining palette colour', () => {
		const proc = useMosaicProcessor()
		const ids = proc.palette.value.map((c) => c.id)

		for(const id of ids) {
			proc.removeColor(id)
		}

		expect(proc.palette.value).toHaveLength(1)
	})

	it('scales thread estimates with Aida count and strand count', () => {
		const proc = useMosaicProcessor()
		const color = proc.palette.value[0]
		proc.gridData.value = Array.from({length: 10}, () => Array(10).fill(color)) // 100 stitches

		proc.fabricCount.value = 14
		proc.strandCount.value = 2
		const baseMeters = Number(proc.colorSummary.value[0].meters)

		proc.strandCount.value = 3
		const threeStrandMeters = Number(proc.colorSummary.value[0].meters)
		expect(threeStrandMeters).toBeCloseTo(baseMeters * 1.5, 1)

		proc.fabricCount.value = 18
		proc.strandCount.value = 2
		const finerFabricMeters = Number(proc.colorSummary.value[0].meters)
		expect(finerFabricMeters).toBeLessThan(baseMeters)
	})


	it('omits unused colours and sorts requirements from highest count to lowest', () => {
		const proc = useMosaicProcessor()
		const [first, second] = proc.palette.value

		proc.gridData.value = [
			[first, second, second],
			[second, second, first],
		]

		expect(proc.colorSummary.value.map((item) => [item.id, item.count])).toEqual([
			[second.id, 4],
			[first.id, 2],
		])
		expect(proc.colorSummary.value.every((item) => item.skeins >= 1)).toBe(true)
	})
	it('treats zero, negative, and NaN thresholds as no pruning', () => {
		const proc = useMosaicProcessor()
		const [first, second] = proc.palette.value

		proc.gridData.value = [[first, first, second]]

		for(const badThreshold of [0, -3, Number.NaN]) {
			proc.minColorCount.value = badThreshold
			expect(proc.gridData.value[0].map((c) => c.id)).toEqual([first.id, first.id, second.id])
		}
	})

	it('omits removed palette IDs from colour requirements even before reprocessing', () => {
		const proc = useMosaicProcessor()
		const [first, second] = proc.palette.value

		proc.gridData.value = [[first, second]]
		proc.removeColor(second.id)

		// Documents current behaviour: summary tracks active palette IDs only
		expect(proc.colorSummary.value.map((item) => item.id)).toEqual([first.id])
	})
})
