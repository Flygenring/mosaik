import type {PaletteColor, RGB} from '../types/mosaic'

const DEFAULT_SYMBOLS = ['○', '■', '▲', '●', '★', '♦', '♣', '♠', '▼', '♥', '▣', '◈', '✦', '✚', '❖', '⬟']

export function hexToRgb(hex: string): RGB {
	const clean = hex.replace('#', '')
	const bigint = parseInt(clean, 16)
	return {
		r: (bigint >> 16) & 255,
		g: (bigint >> 8) & 255,
		b: bigint & 255,
	}
}

export function rgbToHex(r: number, g: number, b: number): string {
	const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0').toUpperCase()
	return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function clampByte(value: number): number {
	return Math.max(0, Math.min(255, Math.round(value)))
}

/**
 * Finds the closest palette colour using human-perception weighted Euclidean distance.
 */
export function findClosestColor(r: number, g: number, b: number, palette: PaletteColor[]): PaletteColor {
	let minDistance = Infinity
	let closest = palette[0]

	for(const color of palette) {
		const target = hexToRgb(color.hex)
		const dist =
			0.3 * Math.pow(r - target.r, 2) +
			0.59 * Math.pow(g - target.g, 2) +
			0.11 * Math.pow(b - target.b, 2)

		if(dist < minDistance) {
			minDistance = dist
			closest = color
		}
	}

	return closest
}

/**
 * Extracts K dominant colours from an Image element using K-Means clustering.
 */
export function extractDominantPalette(img: HTMLImageElement, k: number): PaletteColor[] {
	const sampleSize = 64
	const canvas = document.createElement('canvas')
	canvas.width = sampleSize
	canvas.height = sampleSize
	const ctx = canvas.getContext('2d')
	if(!ctx) return []

	ctx.drawImage(img, 0, 0, sampleSize, sampleSize)
	const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data

	const pixels: RGB[] = []
	for(let i = 0; i < data.length; i += 4) {
		if(data[i + 3] < 128) continue // Ignore transparent pixels
		pixels.push({r: data[i], g: data[i + 1], b: data[i + 2]})
	}

	if(pixels.length === 0) return []

	// Initialise centroids evenly spaced across pixel array
	const count = Math.min(k, pixels.length)
	let centroids: RGB[] = []
	for(let i = 0; i < count; i++) {
		const idx = Math.floor((i * pixels.length) / count)
		centroids.push({...pixels[idx]})
	}

	// Run 10 iterations of K-Means
	for(let iter = 0; iter < 10; iter++) {
		const clusters: RGB[][] = Array.from({length: count}, () => [])

		for(const p of pixels) {
			let bestIdx = 0
			let minDist = Infinity
			for(let c = 0; c < count; c++) {
				const dist =
					Math.pow(p.r - centroids[c].r, 2) +
					Math.pow(p.g - centroids[c].g, 2) +
					Math.pow(p.b - centroids[c].b, 2)
				if(dist < minDist) {
					minDist = dist
					bestIdx = c
				}
			}
			clusters[bestIdx].push(p)
		}

		centroids = centroids.map((old, idx) => {
			const group = clusters[idx]
			if(group.length === 0) return old
			const sum = group.reduce(
				(acc, p) => ({r: acc.r + p.r, g: acc.g + p.g, b: acc.b + p.b}),
				{r: 0, g: 0, b: 0}
			)
			return {
				r: sum.r / group.length,
				g: sum.g / group.length,
				b: sum.b / group.length,
			}
		})
	}

	return centroids.map((c, idx) => {
		const hex = rgbToHex(c.r, c.g, c.b)
		return {
			id: Date.now() + idx,
			code: `EXT-${idx + 1}`,
			name: `Extracted ${hex}`,
			hex,
			symbol: DEFAULT_SYMBOLS[idx % DEFAULT_SYMBOLS.length],
		}
	})
}
