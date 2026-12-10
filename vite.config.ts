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
						// Keep Vue framework in its own cacheable vendor chunk
						{
							name: 'vendor-vue',
							test: /node_modules[\\/](@vue|vue)/,
							priority: 30,
						},
						// Keep jsPDF in its own lazy-loaded vendor chunk
						{
							name: 'vendor-pdf',
							test: /node_modules[\\/]jspdf/,
							priority: 30,
						},
					],
				},
			},
		},
	},
})
