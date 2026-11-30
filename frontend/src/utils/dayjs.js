import dayjs from 'dayjs/esm'
import relativeTime from 'dayjs/esm/plugin/relativeTime'
import localizedFormat from 'dayjs/esm/plugin/localizedFormat'
import updateLocale from 'dayjs/esm/plugin/updateLocale'
import isToday from 'dayjs/esm/plugin/isToday'
import isSameOrBefore from 'dayjs/esm/plugin/isSameOrBefore'
import isSameOrAfter from 'dayjs/esm/plugin/isSameOrAfter'
import utc from 'dayjs/esm/plugin/utc'
import timezone from 'dayjs/esm/plugin/timezone'
import 'dayjs/esm/locale/ar'
import 'dayjs/esm/locale/he'
import 'dayjs/esm/locale/fa'
import 'dayjs/esm/locale/ur'
import mnLocale from 'dayjs/esm/locale/mn'

dayjs.extend(updateLocale)
dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)
dayjs.extend(isToday)
dayjs.extend(isSameOrBefore)
dayjs.extend(isSameOrAfter)
dayjs.extend(utc)
dayjs.extend(timezone)

// The Vite dev server renders <html lang> but not the window boot keys.
const lang = window.lang || document.documentElement.lang

if (
	document.documentElement.dir === 'rtl' &&
	['ar', 'he', 'fa', 'ur'].includes(lang)
) {
	dayjs.locale(lang)
}

// Mongolian dates read year first (2026.11.27, 2026 оны 11-р сарын 27) on a
// 24-hour clock. Callers pass English-ordered templates, so map them here
// instead of in every component; a template not listed passes through.
export const MN_FORMATS = {
	'DD MMM YYYY': 'YYYY.MM.DD',
	'D MMM YYYY': 'YYYY.MM.DD',
	'MMM D YYYY': 'YYYY.MM.DD',
	'MMM D, YYYY': 'YYYY.MM.DD',
	'DD MMM YYYY, hh:mm a': 'YYYY.MM.DD, HH:mm',
	'DD MMMM YYYY': 'YYYY [оны] M[-р сарын] D',
	'D MMM': 'M[-р сарын] D',
	'ddd D MMM': 'M[-р сарын] D, ddd',
	'ddd D MMM, h:mm a': 'M[-р сарын] D, ddd, HH:mm',
	'dddd, D MMMM': 'M[-р сарын] D, dddd',
	'dddd, D MMMM YYYY': 'YYYY [оны] M[-р сарын] D, dddd',
	'hh:mm A': 'HH:mm',
	'h:mm A': 'HH:mm',
	'HH:mm a': 'HH:mm',
	'HH:mm A': 'HH:mm',
}

// "2 өдрийн өмнө", but "2 өдөр" when the suffix is left off. The one-letter
// keys (m, h, d, M, y) mean one unit, but dayjs hands them the count in the
// unit below, e.g. 30 days for M.
const mnUnit = (noun, genitive) => (n, withoutSuffix, key) =>
	`${key.length === 1 ? 1 : n} ${withoutSuffix ? noun : genitive}`

if (lang === 'mn') {
	dayjs.locale(mnLocale)
	dayjs.updateLocale('mn', {
		relativeTime: {
			future: '%s дараа',
			past: '%s өмнө',
			s: (n, withoutSuffix) =>
				withoutSuffix ? 'хэдэн секунд' : 'хэдэн секундын',
			m: mnUnit('минут', 'минутын'),
			mm: mnUnit('минут', 'минутын'),
			h: mnUnit('цаг', 'цагийн'),
			hh: mnUnit('цаг', 'цагийн'),
			d: mnUnit('өдөр', 'өдрийн'),
			dd: mnUnit('өдөр', 'өдрийн'),
			M: mnUnit('сар', 'сарын'),
			MM: mnUnit('сар', 'сарын'),
			y: mnUnit('жил', 'жилийн'),
			yy: mnUnit('жил', 'жилийн'),
		},
	})
	const format = dayjs.prototype.format
	dayjs.prototype.format = function (template) {
		return format.call(this, MN_FORMATS[template] ?? template)
	}
}

// Server datetimes are naive and in the site's timezone, not the browser's.
export function serverTime(value) {
	const zone = window.timezone?.system
	return zone && value ? dayjs.tz(value, zone) : dayjs(value)
}

export default dayjs
