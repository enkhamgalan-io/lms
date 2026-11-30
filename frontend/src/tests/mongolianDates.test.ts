import { afterAll, describe, expect, it } from 'vitest'

// dayjs reads the language once, at import, so set it before the import.
;(window as any).lang = 'mn'
const { default: dayjs } = await import('@/utils/dayjs')

const AT = dayjs('2026-11-27 14:30')

describe('dates for a Mongolian user', () => {
	afterAll(() => {
		delete (window as any).lang
	})

	it('reads year first with numeric months', () => {
		expect(AT.format('DD MMM YYYY')).toBe('2026.11.27')
		expect(AT.format('MMM D, YYYY')).toBe('2026.11.27')
		expect(AT.format('DD MMMM YYYY')).toBe('2026 оны 11-р сарын 27')
		expect(AT.format('D MMM')).toBe('11-р сарын 27')
		expect(AT.format('ddd D MMM')).toBe('11-р сарын 27, Баа')
	})

	it('uses a 24-hour clock', () => {
		expect(AT.format('hh:mm A')).toBe('14:30')
		expect(AT.format('DD MMM YYYY, hh:mm a')).toBe('2026.11.27, 14:30')
	})

	it('leaves numeric templates alone', () => {
		expect(AT.format('YYYY-MM-DD')).toBe('2026-11-27')
		expect(AT.format('HH:mm')).toBe('14:30')
	})

	it('says how long ago in the genitive, and the bare noun without suffix', () => {
		const now = dayjs('2026-11-29 14:30')
		expect(AT.from(now)).toBe('2 өдрийн өмнө')
		expect(AT.from(now, true)).toBe('2 өдөр')
		expect(dayjs('2026-12-29 14:30').from(now)).toBe('1 сарын дараа')
	})
})
