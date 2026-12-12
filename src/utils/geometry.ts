import type {DotsShape} from '../types/mosaic'
import {hexToRgb} from './colorMath'

export const TILE_PROPORTIONS = {
	studOuterRadiusRatio: 0.44,
	studInnerRadiusRatio: 0.28,
	squarePaddingRatio: 0.06,
	squareCornerRadiusRatio: 0.12,
	dotsPaddingRatio: 0.05,
	dotsBasePegRadiusRatio: 0.22,
} as const

export type QuarterCircleShape = Extract<
	DotsShape,
	| '1x1-quarter-top-left'
	| '1x1-quarter-top-right'
	| '1x1-quarter-bottom-left'
	| '1x1-quarter-bottom-right'
>;

export interface QuarterCircleGeometry {
	centreX: number;
	centreY: number;
	radius: number;
	startAngle: number;
	endAngle: number;
	/** Offset from (pixelX, pixelY) to the 90° corner vertex for PDF bezier paths */
	cornerOffsetX: number;
	cornerOffsetY: number;
}

/**
 * Blends a hex colour toward white (default 25% colour, 75% white)
 * so dark symbols and stitch codes remain readable in print and on screen.
 */
export function tintHexToRgb(
	hex: string,
	colourWeight = 0.25
): {red: number; green: number; blue: number} {
	const {r, g, b} = hexToRgb(hex)
	const whiteWeight = 1 - colourWeight
	return {
		red: Math.round(r * colourWeight + 255 * whiteWeight),
		green: Math.round(g * colourWeight + 255 * whiteWeight),
		blue: Math.round(b * colourWeight + 255 * whiteWeight),
	}
}

export function tintHexToCss(hex: string, colourWeight = 0.25): string {
	const {red, green, blue} = tintHexToRgb(hex, colourWeight)
	return `rgb(${red}, ${green}, ${blue})`
}

export function squareTileBox(x: number, y: number, cellSize: number, paddingRatio: number) {
	const padding = cellSize * paddingRatio
	return {
		x: x + padding,
		y: y + padding,
		size: cellSize - padding * 2,
		cornerRadius: cellSize * TILE_PROPORTIONS.squareCornerRadiusRatio,
		padding,
	}
}

export function rectangleTileBox(
	x: number,
	y: number,
	cellSize: number,
	widthCells: 1 | 2,
	heightCells: 1 | 2,
	paddingRatio: number
) {
	const padding = cellSize * paddingRatio
	return {
		x: x + padding,
		y: y + padding,
		width: cellSize * widthCells - padding * 2,
		height: cellSize * heightCells - padding * 2,
		cornerRadius: cellSize * TILE_PROPORTIONS.squareCornerRadiusRatio,
		padding,
	}
}

export function quarterCircleGeometry(
	pixelX: number,
	pixelY: number,
	cellSize: number,
	padding: number,
	shape: QuarterCircleShape
): QuarterCircleGeometry {
	const radius = cellSize - padding * 2

	switch(shape) {
		case '1x1-quarter-bottom-right':
			return {
				centreX: pixelX + cellSize - padding,
				centreY: pixelY + cellSize - padding,
				radius,
				startAngle: Math.PI,
				endAngle: Math.PI * 1.5,
				cornerOffsetX: cellSize - padding,
				cornerOffsetY: cellSize - padding,
			}
		case '1x1-quarter-bottom-left':
			return {
				centreX: pixelX + padding,
				centreY: pixelY + cellSize - padding,
				radius,
				startAngle: Math.PI * 1.5,
				endAngle: Math.PI * 2,
				cornerOffsetX: padding,
				cornerOffsetY: cellSize - padding,
			}
		case '1x1-quarter-top-right':
			return {
				centreX: pixelX + cellSize - padding,
				centreY: pixelY + padding,
				radius,
				startAngle: Math.PI * 0.5,
				endAngle: Math.PI,
				cornerOffsetX: cellSize - padding,
				cornerOffsetY: padding,
			}
		case '1x1-quarter-top-left':
			return {
				centreX: pixelX + padding,
				centreY: pixelY + padding,
				radius,
				startAngle: 0,
				endAngle: Math.PI * 0.5,
				cornerOffsetX: padding,
				cornerOffsetY: padding,
			}
	}
}
