export interface PaletteColor {
	id: number;
	code?: string; // e.g., "DMC 310", "Anchor 403", or Brick ID "21"
	name: string;
	hex: string;
	symbol: string;
}

export interface PresetPalette {
	id: string;
	label: string;
	description: string;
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

export type OutputMode = 'mosaic' | 'studs' | 'cross-stitch';
