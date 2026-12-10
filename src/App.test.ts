import {ref} from 'vue'
import {flushPromises, mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import type {ColorRequirement, MosaicGrid, PaletteColor} from './types/mosaic'

const preloadPdfExporter = vi.fn()

const blue: PaletteColor = {id: 1, code: 'DMC 796', name: 'Royal Blue Dark', hex: '#11416D', symbol: '●'}
const gridData = ref<MosaicGrid>([[blue, blue]])
const colorSummary = ref<ColorRequirement[]>([
	{...blue, count: 2, meters: '0.02', skeins: 1},
])

vi.mock('./composables/usePdfExport', () => ({
	preloadPdfExporter,
	usePdfExport: () => ({
		isExportingPdf: ref(false),
		triggerPdfExport: vi.fn(),
	}),
}))

vi.mock('./composables/useMosaicProcessor', () => ({
	useMosaicProcessor: () => ({
		imageSrc: ref('data:image/png;base64,stub'),
		gridWidth: ref(36),
		useDithering: ref(true),
		minColorCount: ref(1),
		fabricCount: ref(14),
		strandCount: ref(2),
		palette: ref([blue]),
		gridData,
		colorSummary,
		loadPresetPalette: vi.fn(),
		autoExtractPalette: vi.fn(),
		addColor: vi.fn(),
		removeColor: vi.fn(),
		setImageFile: vi.fn(),
		processImage: vi.fn(),
	}),
}))

vi.mock('./utils/canvasRenderers', () => ({
	renderNormalMosaic: vi.fn(),
	renderStudTemplate: vi.fn(),
	renderCrossStitchChart: vi.fn(),
	exportCanvasWithLegend: vi.fn(),
}))

vi.mock('./utils/dotsGenerator', async(importOriginal) => {
	const actual = await importOriginal<typeof import('./utils/dotsGenerator')>()
	return {
		...actual,
		renderDotsCanvas: vi.fn(),
	}
})

describe('App', () => {
	it('schedules idle PDF preloading and switches between output views', async() => {
		vi.stubGlobal('requestIdleCallback', (cb: IdleRequestCallback) => {
			cb({didTimeout: false, timeRemaining: () => 50})
			return 1
		})

		const {default: App} = await import('./App.vue')
		const wrapper = mount(App)

		expect(preloadPdfExporter).toHaveBeenCalledTimes(1)
		expect(wrapper.text()).toContain('2 × 1 tiles')

		const dotsTab = wrapper.findAll('nav button').find((b) => b.text().includes('DOTS'))
		await dotsTab?.trigger('click')
		await flushPromises()
		await vi.waitFor(() => {
			expect(wrapper.text()).toContain('LEGO DOTS Parts Summary')
		})

		const stitchTab = wrapper.findAll('nav button').find((b) => b.text().includes('Cross-Stitch'))
		await stitchTab?.trigger('click')
		await flushPromises()
		await vi.waitFor(() => {
			expect(wrapper.text()).toContain('Embroidery Floss Key')
		})
	})

	it('switches output mode when a craft-specific preset is loaded', async() => {
		const {PRESET_PALETTES} = await import('./data/presetPalettes')
		const {default: App} = await import('./App.vue')
		const wrapper = mount(App)

		const dotsPreset = PRESET_PALETTES.find((p) => p.id === 'lego-dots-core')!
		const monoPreset = PRESET_PALETTES.find((p) => p.id === 'mono-minimal')!

		await wrapper.get('select').setValue(dotsPreset.id)
		const loadBtn = wrapper.findAll('button').find((b) => b.text() === 'Load Preset')
		await loadBtn?.trigger('click')

		await vi.waitFor(() => {
			expect(wrapper.text()).toContain('LEGO DOTS Parts Summary')
		})

		// Monochrome has no defaultMode, so the active view stays on DOTS
		await wrapper.get('select').setValue(monoPreset.id)
		await loadBtn?.trigger('click')

		expect(wrapper.text()).toContain('LEGO DOTS Parts Summary')
	})

	it('toggles the About page without losing the active output tab and links to GitHub', async() => {
		const {default: App} = await import('./App.vue')
		const wrapper = mount(App)

		const githubLink = wrapper.get('header a')
		expect(githubLink.attributes('target')).toBe('_blank')
		expect(githubLink.attributes('rel')).toContain('noopener')

		const dotsTab = wrapper.findAll('nav button').find((b) => b.text().includes('DOTS'))
		await dotsTab?.trigger('click')

		const aboutBtn = wrapper.findAll('header button').find((b) => b.text() === 'About')
		await aboutBtn?.trigger('click')

		await vi.waitFor(() => {
			expect(wrapper.text()).toContain('About Mosaik')
		})

		const backBtn = wrapper.findAll('button').find((b) => b.text() === 'Back to editor')
		await backBtn?.trigger('click')

		await vi.waitFor(() => {
			expect(wrapper.text()).toContain('LEGO DOTS Parts Summary')
		})
	})
})
