<script setup lang="ts">
const emit = defineEmits<{
	(e: 'close'): void;
}>()
</script>

<template>
	<section class="about-card" aria-labelledby="about-heading">
		<div class="about-header">
			<h2 id="about-heading">About Mosaik</h2>
			<button type="button" class="primary" @click="emit('close')">Back to editor</button>
		</div>

		<p>
			Mosaik turns digital images into patterns for regular mosaics, 1×1 studded tiles, multi-shape DOTS layouts, cross-stitching, and colourwork knitting.

			Everything runs in the browser — uploaded images never leave your device.
		</p>

		<h3>How to use it</h3>
		<ol>
			<li>
				<strong>Load an image</strong> with the file picker, or click the sample image button to try the built-in stitched <code>M</code>.
			</li>
			<li>
				<strong>Set the grid width</strong> (16–80 units). Height scales to match the image's aspect ratio.
			</li>
			<li>
				<strong>Choose or build a palette</strong>: load a preset, extract 2–24 colours from the image, or add and remove individual swatches.
			</li>
			<li>
				<strong>Tidy the result</strong> by toggling Floyd-Steinberg dithering or raising the minimum count to drop one-off specks.
			</li>
			<li>
				<strong>Inspect the output</strong> and tune mode-specific options: round vs. square tiles in 1×1 Tile Template, the 1×1 base-tile pill switcher (round, square, or both) plus quarter-circle and 2×2 toggles for DOTS, Aida count and strands for cross-stitch, or yarn weight, gauge, stranded vs. intarsia, and flat vs. in-the-round for knitting.
			</li>
			<li>
				<strong>Export</strong> as PNG or vector PDF. The PDF engine preloads once the app is idle so exports start without a long pause.
			</li>
		</ol>

		<h3>Tips and tricks</h3>
		<ul>
			<li>
				<strong>Turn dithering off for irregular tiles.</strong> Error diffusion breaks flat regions into speckles, which stops 2×2 merges and quarter-circle corners from forming.
			</li>
			<li>
				<strong>Start with a minimal preset.</strong> Six colours read far better at 24–36 units wide than sixteen; step up only where faces, lettering, or shading collapse.
			</li>
			<li>
				<strong>Crop tightly before uploading.</strong> At 32 units wide, background clutter eats half your budget of tiles or stitches.
			</li>
			<li>
				<strong>Raise the minimum count one step at a time.</strong> Setting it to 2 or 3 clears stray highlights without flattening small details. In DOTS mode, a lone 2×2 tile (4 cells) still counts as 1 tile, so raising the threshold trims single-piece shapes too.
			</li>
			<li>
				<strong>Read knitting charts from the bottom right.</strong> Row 1 is cast-on. Follow
				<code>←</code> on right-side rows and <code>→</code> on flat wrong-side rows; in the round, every row reads right-to-left.
			</li>
			<li>
				<strong>Use duplicate stitch for tiny accents.</strong> Isolated spots flagged in the yarn table are usually neater sewn on afterwards than carried across the back, and knitting PDFs put written rows ahead of the yarn list so you can print only what you need at the sofa.
			</li>
			<li>
				<strong>Treat thread and yarn numbers as shopping estimates.</strong><br>
				Cross-stitch length is based on the Aida grid count, which is measured in inches, so metric is adapted accordingly — using <code>(4 / Aida count)</code> inches per stitch scaled by <code>strands / 2</code> plus a 15% buffer, rounded up to 8 m skeins.<br>
				Knitting yarn estimates similarly add 25% for stranded floats or 15% for intarsia ends, to leave room for floats, bobbin ends, and swatching.
			</li>
			<li>
				<strong>Mind custom symbols in PDFs.</strong> Common geometric symbols work out of the box; if you paste an obscure glyph, check the exported PDF before printing.
			</li>
		</ul>

		<p class="disclaimer">
			Preset names and codes are for pattern reference only; this project is not affiliated with or endorsed by DMC, Coats/Anchor, or any toy manufacturer.
		</p>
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
