import {describe, expect, it, vi} from 'vitest'

const exportMock = vi.fn(async() => {})
vi.mock('../utils/pdfExporter', () => ({
	exportVectorPdf: exportMock,
}))

describe('usePdfExport', () => {
	it('deduplicates overlapping export clicks and resets loading state on error', async() => {
		vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
			cb(0)
			return 1
		})

		let release!: () => void
		exportMock.mockImplementationOnce(
			() =>
				new Promise<void>((resolve) => {
					release = resolve
				})
		)

		const {usePdfExport} = await import('./usePdfExport')
		const {isExportingPdf, triggerPdfExport} = usePdfExport()

		const payload = {
			mode: 'mosaic' as const,
			title: 'Test',
			grid: [],
			summary: [],
		}

		const first = triggerPdfExport(payload)
		const second = triggerPdfExport(payload)
		expect(isExportingPdf.value).toBe(true)

		// Wait until the post-rAF microtask has invoked exportVectorPdf
		await vi.waitFor(() => {
			expect(exportMock).toHaveBeenCalledTimes(1)
		})

		release()
		await Promise.all([first, second])

		expect(exportMock).toHaveBeenCalledTimes(1)
		expect(isExportingPdf.value).toBe(false)

		exportMock.mockRejectedValueOnce(new Error('boom'))
		await expect(triggerPdfExport(payload)).rejects.toThrow('boom')
		expect(isExportingPdf.value).toBe(false)
	})
})
