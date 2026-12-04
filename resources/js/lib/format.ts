export function formatRupiah(num: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(num);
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
