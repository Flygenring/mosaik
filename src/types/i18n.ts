export type NavigationKey =
	| 'app.subtitle'
	| 'nav.about'
	| 'nav.editor'
	| 'nav.language'
	| 'tab.mosaic'
	| 'tab.studs'
	| 'tab.dots'
	| 'tab.crossStitch'
	| 'tab.knitting';

export type AboutViewKey =
	| 'about.title'
	| 'about.back'
	| 'about.intro'
	| 'about.introDataDisclaimer'
	| 'about.howTitle'
	| 'about.tipsTitle'
	| 'about.disclaimer';

export type AboutListKey = 'about.steps' | 'about.tips';

export type ControlsKey =
	| 'controls.title'
	| 'controls.upload'
	| 'controls.sample'
	| 'controls.width';

export type PaletteKey =
	| 'palette.title'
	| 'palette.preset'
	| 'palette.loadPreset'
	| 'palette.extractLabel'
	| 'palette.extractBtn'
	| 'palette.dithering'
	| 'palette.pruneLabel'
	| 'palette.pruneOff'
	| 'palette.pruneTimes'
	| 'palette.addColour'
	| 'palette.codePlaceholder'
	| 'palette.namePlaceholder'
	| 'palette.hexTitle'
	| 'palette.symbolPlaceholder'
	| 'palette.addBtn'
	| 'palette.removeTitle';

export type PresetCategoryKey =
	| 'preset.category.dmc'
	| 'preset.category.anchor'
	| 'preset.category.studs'
	| 'preset.category.dots'
	| 'preset.category.monochrome';

type PresetId =
	| 'dmcMinimal'
	| 'dmcCore'
	| 'anchorMinimal'
	| 'anchorCore'
	| 'brickMinimal'
	| 'brickMosaic'
	| 'dotsMinimal'
	| 'dotsCore'
	| 'monoMinimal'
	| 'monoSmooth';
export type PresetLabelKey = `preset.${PresetId}.label`;
export type PresetDescriptionKey = `preset.${PresetId}.description`;

export type ExportKey =
	| 'export.png'
	| 'export.pngLegend'
	| 'export.pdf'
	| 'export.pdfGenerating';

export type MosaicViewKey = 'mosaic.dimensions';

export type StudsViewKey =
	| 'studs.shapeLabel'
	| 'studs.round'
	| 'studs.square'
	| 'studs.summaryRound'
	| 'studs.summarySquare'
	| 'studs.gridMetadata'
	| 'studs.partsHeading'
	| 'studs.columnColour'
	| 'studs.columnQuantity'
	| 'studs.exportTitleRound'
	| 'studs.exportTitleSquare'
	| 'studs.pdfListRound'
	| 'studs.pdfListSquare';

export type DotsViewKey =
	| 'dots.baseTileAriaLabel'
	| 'dots.pillRound'
	| 'dots.pillBoth'
	| 'dots.pillSquare'
	| 'dots.option1x2'
	| 'dots.option2x2'
	| 'dots.optionQuarter'
	| 'dots.summaryHeading'
	| 'dots.columnColour'
	| 'dots.columnShape'
	| 'dots.columnQuantity'
	| 'dots.shape.1x1-round'
	| 'dots.shape.1x1-square'
	| 'dots.shape.1x1-quarter'
	| 'dots.shape.1x2-rectangle'
	| 'dots.shape.2x2-round'
	| 'dots.pdfTitle'
	| 'dots.pdfListTitle';

export type CrossStitchViewKey =
	| 'stitch.fabric'
	| 'stitch.fabricUnit'
	| 'stitch.strands'
	| 'stitch.strandsUnit'
	| 'stitch.flossHeading'
	| 'stitch.columnSymbol'
	| 'stitch.columnName'
	| 'stitch.columnStitches'
	| 'stitch.columnThread'
	| 'stitch.columnSkeins'
	| 'stitch.exportTitle'
	| 'stitch.exportSubtitle'
	| 'stitch.pdfListTitle';

export type KnittingViewKey =
	| 'knitting.weight'
	| 'knitting.weight.fingering'
	| 'knitting.weight.dk'
	| 'knitting.weight.worsted'
	| 'knitting.weight.chunky'
	| 'knitting.stitches'
	| 'knitting.rows'
	| 'knitting.ball'
	| 'knitting.technique'
	| 'knitting.technique.stranded'
	| 'knitting.technique.intarsia'
	| 'knitting.worked'
	| 'knitting.worked.flat'
	| 'knitting.worked.round'
	| 'knitting.castOn'
	| 'knitting.floatWarning'
	| 'knitting.yarnHeading'
	| 'knitting.columnCode'
	| 'knitting.columnShade'
	| 'knitting.columnStitches'
	| 'knitting.columnYarn'
	| 'knitting.columnBalls'
	| 'knitting.duplicateStitchHint'
	| 'knitting.duplicateStitchPdf'
	| 'knitting.rowsHeading'
	| 'knitting.rowLine'
	| 'knitting.rowFloat'
	| 'knitting.side.right'
	| 'knitting.side.wrong'
	| 'knitting.pdfTitle'
	| 'knitting.pdfSubtitle'
	| 'knitting.pdfRowsTitle';

export type PdfCommonKey =
	| 'pdf.pageOf'
	| 'pdf.materialsTitle'
	| 'pdf.paper'
	| 'pdf.landscape'
	| 'pdf.portrait';

export type TranslationKey =
	| NavigationKey
	| AboutViewKey
	| ControlsKey
	| PaletteKey
	| PresetCategoryKey
	| PresetLabelKey
	| PresetDescriptionKey
	| ExportKey
	| MosaicViewKey
	| StudsViewKey
	| DotsViewKey
	| CrossStitchViewKey
	| KnittingViewKey
	| PdfCommonKey;

export type TranslationDictionary = Record<TranslationKey, string> & Record<AboutListKey, readonly string[]>;