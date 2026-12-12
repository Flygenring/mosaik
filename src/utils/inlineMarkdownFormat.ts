export type TextSegment =
	| {type: 'text'; value: string}
	| {type: 'strong'; value: string}
	| {type: 'code'; value: string}
	| {type: 'break'};

export function parseInlineMarkup(input: string): TextSegment[] {
	const segments: TextSegment[] = []
	const pattern = /(\*\*([^*]+)\*\*|`([^`]+)`|\n)/g
	let lastIndex = 0

	for(const match of input.matchAll(pattern)) {
		const start = match.index ?? 0
		if(start > lastIndex) {
			segments.push({type: 'text', value: input.slice(lastIndex, start)})
		}
		if(match[2] !== undefined) {
			segments.push({type: 'strong', value: match[2]})
		} else if(match[3] !== undefined) {
			segments.push({type: 'code', value: match[3]})
		} else if(match[0] === '\n') {
			segments.push({type: 'break'})
		}
		lastIndex = start + match[0].length
	}

	if(lastIndex < input.length) {
		segments.push({type: 'text', value: input.slice(lastIndex)})
	}

	return segments
}
