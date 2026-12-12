import {describe, expect, it} from 'vitest'
import {parseInlineMarkup} from './inlineMarkdownFormat'

describe('parseInlineMarkup', () => {
	it('returns a single text segment for plain strings', () => {
		expect(parseInlineMarkup('Plain text')).toEqual([{type: 'text', value: 'Plain text'}])
	})

	it('parses bold, inline code, and linebreaks in order', () => {
		const input = '**Step 1:** Click `Sample`\nThen adjust width.'
		expect(parseInlineMarkup(input)).toEqual([
			{type: 'strong', value: 'Step 1:'},
			{type: 'text', value: ' Click '},
			{type: 'code', value: 'Sample'},
			{type: 'break'},
			{type: 'text', value: 'Then adjust width.'},
		])
	})

	it('handles consecutive linebreaks without empty text segments', () => {
		expect(parseInlineMarkup('Line one\n\nLine two')).toEqual([
			{type: 'text', value: 'Line one'},
			{type: 'break'},
			{type: 'break'},
			{type: 'text', value: 'Line two'},
		])
	})
})
