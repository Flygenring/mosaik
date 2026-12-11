/**
 * Computes items per page, aiming for `fillRatio` (default 4/5) on earlier pages
 * without spilling onto an extra page.
 */
export function computeItemsPerPage(
	totalItems: number,
	firstPageCapacity: number,
	fillRatio = 0.8
): number {
	const capacity = Math.max(1, Math.floor(firstPageCapacity))
	if(totalItems <= capacity) return capacity

	const pageCount = Math.ceil(totalItems / capacity)
	const preferred = Math.max(1, Math.round(capacity * fillRatio))
	return Math.min(capacity, Math.max(Math.ceil(totalItems / pageCount), preferred))
}
