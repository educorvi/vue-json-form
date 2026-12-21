import type z from 'zod';

type Timestamp = z.infer<typeof z.iso.datetime>;

/**
 * Return tomorrow as a date-only value for HTML date inputs.
 * Uses local date components to avoid timezone day shifts.
 */
export function tomorrowDateOnly(): string {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Format an ISO date to a locale-aware date string.
 * By default formats as a short date. Pass additional `Intl.DateTimeFormatOptions`
 * to include time, seconds, etc.
 *
 * @example
 *   formatTimestamp('2024-03-15T10:30:00.000Z')
 *   // "Mar 15, 2024" (en)
 *
 *   formatTimestamp('2024-03-15T10:30:00.000Z', { hour: '2-digit', minute: '2-digit' })
 *   // "Mar 15, 2024, 10:30 AM" (en)
 *
 *   formatTimestamp('2024-03-15T10:30:00.000Z', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
 *   // "Mar 15, 2024, 10:30:00 AM" (en)
 */
export function formatDate(
    iso: Timestamp | string,
    detailed: boolean = false,
    locale: string = 'en-US'
): string {
    if (!iso) return '';
    const date = new Date(iso.toString());
    return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...(detailed ? { hour: '2-digit', minute: '2-digit' } : {}),
    }).format(date);
}
