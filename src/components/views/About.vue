<script setup lang="ts">
import {useI18n} from '../../composables/useI18n.ts'
import {parseInlineMarkup} from '../../utils/inlineMarkdownFormat.ts'

const emit = defineEmits<{
	(e: 'close'): void;
}>()

const {t, tl} = useI18n()
</script>

<template>
	<section class="about-card" aria-labelledby="about-heading">
		<div class="about-header">
			<h2 id="about-heading">{{ t('about.title') }}</h2>
			<button class="primary" type="button" @click="emit('close')">{{ t('about.back') }}</button>
		</div>

		<p>{{ t('about.intro') }}</p>

		<p>{{ t('about.introDataDisclaimer') }}</p>

		<h3>{{ t('about.howTitle') }}</h3>
		<ol>
			<li v-for="(step, stepIndex) in tl('about.steps')" :key="stepIndex">
				<template v-for="(segment, index) in parseInlineMarkup(step)" :key="index">
					<strong v-if="segment.type === 'strong'">{{ segment.value }}</strong>
					<code v-else-if="segment.type === 'code'">{{ segment.value }}</code>
					<br v-else-if="segment.type === 'break'" />
					<template v-else>{{ segment.value }}</template>
				</template>
			</li>
		</ol>

		<h3>{{ t('about.tipsTitle') }}</h3>
		<ul>
			<li v-for="(tip, tipIndex) in tl('about.tips')" :key="tipIndex">
				<template v-for="(segment, index) in parseInlineMarkup(tip)" :key="index">
					<strong v-if="segment.type === 'strong'">{{ segment.value }}</strong>
					<code v-else-if="segment.type === 'code'">{{ segment.value }}</code>
					<br v-else-if="segment.type === 'break'" />
					<template v-else>{{ segment.value }}</template>
				</template>
			</li>
		</ul>

		<p class="disclaimer">{{ t('about.disclaimer') }}</p>
	</section>
</template>

<style scoped>
.about-card {
	background: #fff;
	border: 1px solid #e5e7eb;
	border-radius: 8px;
	padding: 1.25rem 1.5rem;
}

.about-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 1rem;
	margin-bottom: 0.75rem;
}

.about-header h2 {
	margin: 0;
}

h3 {
	margin: 1.25rem 0 0.5rem;
}

ol,
ul {
	margin: 0;
	padding-left: 1.25rem;
}

li {
	margin-bottom: 0.45rem;
}

code {
	background: #f3f4f6;
	padding: 0.1rem 0.3rem;
	border-radius: 4px;
	font-size: 0.9em;
}

.disclaimer {
	margin: 1.25rem 0 0;
	padding-top: 0.85rem;
	border-top: 1px solid #f3f4f6;
	font-size: 0.85rem;
	color: #6b7280;
}
</style>
