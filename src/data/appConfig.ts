import type {OutputMode} from '../types/mosaic'

export const GRID_LIMITS = {
	minWidth: 16,
	maxWidth: 80,
	defaultWidth: 36,
	minExtractColours: 2,
	maxExtractColours: 24,
	defaultExtractColours: 8,
	minPruneThreshold: 1,
	maxPruneThreshold: 50,
} as const

export const CRAFT_ESTIMATES = {
	crossStitchInchesPerStitchAt1Count: 4,
	crossStitchBaseStrands: 2,
	crossStitchWasteMultiplier: 1.15,
	knittingStrandedOverhead: 1.25,
	knittingIntarsiaOverhead: 1.15,
	knittingMaxSafeFloatStitches: 5,
	knittingDuplicateStitchMaxCells: 12,
	majorGridGuideInterval: 10,
} as const

export const CANVAS_CELL_PX = {
	mosaic: 16,
	studs: 16,
	dots: 22,
	crossStitch: 24,
	knitting: 24,
} as const

export const PDF_LAYOUT = {
	pageMarginMm: 15,
	headerBandMm: 12,
	maxChartCellMm: 8,
	landscapeAspectThreshold: 1.15,
	tableFillRatio: 0.8,
	tableRowHeightMm: 7,
	tableHeaderHeightMm: 7,
	sectionHeadingHeightMm: 8,
	instructionLineHeightMm: 5,
	minCellMmByMode: {
		'cross-stitch': 4.2,
		knitting: 4.2,
		dots: 3.5,
		studs: 3.2,
		mosaic: 2.5,
	} satisfies Record<OutputMode, number>,
} as const
