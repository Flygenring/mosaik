import {defineConfig} from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
	base: './',
	plugins: [vue()],
	test: {
		environment: 'happy-dom',
		environmentOptions: {
			happyDOM: {
				url: 'http://localhost/',
			},
		},
		pool: 'threads',
		isolate: false,
		globals: false,
		restoreMocks: true,
		clearMocks: true,
		unstubGlobals: true,
	},
})
