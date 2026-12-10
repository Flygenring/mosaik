import {ref} from 'vue'
import type {VectorPdfOptions} from '../utils/pdfExporter'

type PdfExporterModule = typeof import('../utils/pdfExporter');

let preloadPromise: Promise<PdfExporterModule> | null = null

/**
 * Starts loading pdfExporter + jsPDF in the background if not already started.
 */
export function preloadPdfExporter(): Promise<PdfExporterModule> {
	if(!preloadPromise) {
		preloadPromise = import('../utils/pdfExporter')
	}
	return preloadPromise
}

export function usePdfExport() {
	const isExportingPdf = ref(false)

	async function triggerPdfExport(options: VectorPdfOptions): Promise<void> {
		if(isExportingPdf.value) return
		isExportingPdf.value = true

		try {
			// Yield one frame so Vue updates the button label to "Generating PDF..." before CPU work starts
			await new Promise((resolve) => requestAnimationFrame(resolve))

			// Resolves immediately if background preload finished, or awaits the in-flight request
			const {exportVectorPdf} = await preloadPdfExporter()
			await exportVectorPdf(options)
		} finally {
			isExportingPdf.value = false
		}
	}

	return {
		isExportingPdf,
		triggerPdfExport,
	}
}
