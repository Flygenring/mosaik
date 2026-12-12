import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
	base: './',
	plugins: [vue()],
	build: {
		cssCodeSplit: false,
		rolldownOptions: {
			output: {
				codeSplitting: {
					groups: [
						// Keep secondary views in its own chunk
						{
							name: 'app-views',
							test: /src[\\/]components[\\/](MosaicView|StudTemplateView|DotsTemplateView|CrossStitchView|KnittingView|AboutView)\.vue/,
							priority: 30,
						},
						// Keep Vue framework in its own cacheable vendor chunk
						{
							name: 'vendor-vue',
							test: /node_modules[\\/](@vue|vue)/,
							priority: 30,
						},
						// Keep pdfExporter, jsPDF, and their related code in its own lazy-loaded vendor chunk
						{
							name: 'vendor-pdf',
							test: /([\\/]node_modules[\\/](jspdf|fflate|fast-png|iobuffer|pako)[\\/]|[\\/]src[\\/]utils[\\/](pdfExporter|pagination)\.ts|[\\/]src[\\/]utils[\\/]pdf[\\/])/,
							priority: 30,
						},
						{
							name: 'index.es',
							test: /[\\/]node_modules[\\/](canvg|dompurify)[\\/]/,
							priority: 25,
						},
					],
				},
			},
		},
	},
})
