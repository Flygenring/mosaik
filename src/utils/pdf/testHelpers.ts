import type {jsPDF} from 'jspdf'
import type {PortraitSectionContext} from './pagination'

export function createModeSpy() {
	const texts: Array<{text: string; x: number; y: number}> = []
	const calls: string[] = []
	const addedPages: string[] = []

	const doc = {
		setFont: () => calls.push('setFont'),
		setFontSize: () => {},
		setFillColor: () => {},
		setDrawColor: () => {},
		setLineWidth: () => {},
		setTextColor: () => {},
		rect: () => calls.push('rect'),
		roundedRect: () => calls.push('roundedRect'),
		circle: () => calls.push('circle'),
		line: () => calls.push('line'),
		lines: () => calls.push('lines'),
		splitTextToSize: (text: string, maxWidth: number) => {
			const maxChars = Math.max(10, Math.floor(maxWidth / 2))
			if(text.length <= maxChars) return [text]
			const chunks: string[] = []
			for(let i = 0; i < text.length; i += maxChars) chunks.push(text.slice(i, i + maxChars))
			return chunks
		},
		text: (text: string, x: number, y: number) => {
			texts.push({text, x, y})
		},
	} as unknown as jsPDF

	const ctx: PortraitSectionContext = {
		document: doc,
		title: 'Test Pattern',
		margin: 15,
		headerBandMm: 12,
		textFont: 'helvetica',
		symbolFont: 'courier',
		addPortraitPage: (pageTitle: string) => {
			addedPages.push(pageTitle)
			return 27
		},
	}

	return {doc, ctx, texts, calls, addedPages}
}
