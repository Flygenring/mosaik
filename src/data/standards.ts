export type IsoPaperFormat = 'a4' | 'a3' | 'a2' | 'a1' | 'a0';

export interface IsoPaperSpec {
	format: IsoPaperFormat;
	label: string;
	shortMm: number;
	longMm: number;
}

/** ISO 216 A-series dimensions in millimetres */
export const ISO_PAPER_SERIES: readonly IsoPaperSpec[] = [
	{format: 'a4', label: 'ISO A4', shortMm: 210, longMm: 297},
	{format: 'a3', label: 'ISO A3', shortMm: 297, longMm: 420},
	{format: 'a2', label: 'ISO A2', shortMm: 420, longMm: 594},
	{format: 'a1', label: 'ISO A1', shortMm: 594, longMm: 841},
	{format: 'a0', label: 'ISO A0', shortMm: 841, longMm: 1189},
]

export const A4_PORTRAIT_MM = {
	width: 210,
	height: 297,
} as const

export const MEASUREMENT_STANDARDS = {
	metresPerInch: 0.0254,
	millimetresPer10Cm: 100,
	standardFlossSkeinMetres: 8,
	aidaCounts: [11, 14, 16, 18] as const,
} as const
