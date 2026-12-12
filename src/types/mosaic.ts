import type {PresetCategoryKey, PresetDescriptionKey, PresetLabelKey,} from './i18n'

export interface PaletteColor {
	id: number;
	code?: string; // e.g., "DMC 310", "Anchor 403", or Brick ID "21"
	name: string;
	hex: string;
	symbol: string;
}

export interface PresetPalette {
	id: string;
	categoryKey: PresetCategoryKey;
	defaultMode?: OutputMode;
	labelKey: PresetLabelKey;
	descriptionKey: PresetDescriptionKey;
	colors: Omit<PaletteColor, 'id'>[];
}

export interface RGB {
	r: number;
	g: number;
	b: number;
}

export type MosaicGrid = PaletteColor[][];

export interface ColorRequirement extends PaletteColor {
	count: number;
	meters: string;
	skeins: number;
}

export type StudShape = 'round' | 'square';

export type DotsShape =
	| '1x1-round'
	| '1x1-square'
	| '1x1-quarter-top-left' // Top-Left curved arc
	| '1x1-quarter-top-right' // Top-Right curved arc
	| '1x1-quarter-bottom-left' // Bottom-Right curved arc
	| '1x1-quarter-bottom-right' // Bottom-Left curved arc
	| '1x2-horizontal'
	| '1x2-vertical'
	| '2x2-round';

export interface DotsEnabledShapes {
	round2x2: boolean;
	rectangle1x2: boolean;
	quarter1x1: boolean;
	square1x1: boolean;
	round1x1: boolean;
}

export interface DotsTilePlacement {
	x: number;
	y: number;
	width: 1 | 2;
	height: 1 | 2;
	shape: DotsShape;
	color: PaletteColor;
}

export interface DotsPartRequirement {
	key: string;
	color: PaletteColor;
	shapeLabel: string;
	count: number;
}

export type KnittingTechnique = 'stranded' | 'intarsia';
export type KnittingConstruction = 'flat' | 'round';

export interface KnittingRowInstruction {
	rowNumber: number; // 1-based from cast-on (bottom row)
	side: string;
	direction: 'rtl' | 'ltr';
	summary: string;
	maxFloat: number;
}

export interface YarnRequirement {
	colour: PaletteColor;
	code: string; // Short chart code: A, B, C...
	stitches: number;
	metres: number;
	balls: number;
}

export type OutputMode = 'mosaic' | 'studs' | 'dots' | 'cross-stitch' | 'knitting';

