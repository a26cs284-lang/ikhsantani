export function formatRupiah(num: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(num);
}

export function formatIdrNumber(
    value: number | string | null | undefined,
): string {
    if (value === null || value === undefined || value === '') {
        return '';
    }

    const rawDigits =
        typeof value === 'number'
            ? Number.isFinite(value)
                ? String(Math.max(0, Math.trunc(value)))
                : ''
            : value.replace(/\D/g, '');

    if (rawDigits === '') {
        return '';
    }

    const normalizedDigits = rawDigits.replace(/^0+(?=\d)/, '');

    return normalizedDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseIdrNumber(raw: string): number | null {
    const digits = raw.replace(/\D/g, '').slice(0, 15);
    if (digits === '') {
        return null;
    }

    const parsed = Number.parseInt(digits, 10);

    return Number.isSafeInteger(parsed) ? parsed : null;
}

export function normalizeWhatsAppPhone(
    phone: string | null | undefined,
): string {
    const digits = (phone ?? '').replace(/[^0-9]/g, '');

    if (digits === '') {
        return '';
    }

    return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
}

export function buildWhatsAppUrl(
    phone: string | null | undefined,
    message: string,
): string {
    const cleanPhone = normalizeWhatsAppPhone(phone);
    const encodedMessage = encodeURIComponent(message);

    return cleanPhone !== ''
        ? `https://wa.me/${cleanPhone}?text=${encodedMessage}`
        : `https://wa.me/?text=${encodedMessage}`;
}

export function addDaysIsoDate(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export function formatIndonesianToday(): string {
    return new Date().toLocaleDateString('id-ID', {
        dateStyle: 'long',
    });
}

export function formatArrayText(
    items: readonly string[] | null | undefined,
    separator = '; ',
): string {
    if (!items || items.length === 0) {
        return '';
    }

    return items
        .map((item) => item.trim())
        .filter((item) => item !== '')
        .join(separator);
}

export function matchesArrayKeyword(
    items: readonly string[] | null | undefined,
    keyword: string,
): boolean {
    if (!items || items.length === 0 || keyword === '') {
        return false;
    }

    return items.some((item) => item.toLowerCase().includes(keyword));
}

export function isSafeHttpUrl(url: string): boolean {
    return /^https?:\/\//i.test(url.trim());
}

const SHORT_ID_MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

export function formatIsoDateShort(isoDate: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) {
        return isoDate;
    }

    const monthIndex = Number(match[2]) - 1;
    const monthLabel = SHORT_ID_MONTHS[monthIndex] ?? match[2];

    return `${Number(match[3])} ${monthLabel} ${match[1]}`;
}

export function formatIsoMonthLabel(isoMonth: string): string {
    const match = /^(\d{4})-(\d{2})$/.exec(isoMonth.trim());
    if (!match) {
        return isoMonth;
    }

    const monthIndex = Number(match[2]) - 1;
    const monthLabel = SHORT_ID_MONTHS[monthIndex] ?? match[2];

    return `${monthLabel} ${match[1]}`;
}
