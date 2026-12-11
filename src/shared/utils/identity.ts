interface NameSource {
    firstName?: string;
    lastName?: string;
    email?: string;
}

/** Best available display name: profile name, then the sign-in name, then the part of the email before "@". */
export function displayName(...sources: (NameSource | null | undefined)[]): string {
    for (const s of sources) {
        const full = [s?.firstName, s?.lastName].filter(Boolean).join(' ').trim();
        if (full) return full;
    }
    const email = sources.find((s) => s?.email)?.email;
    return email ? email.split('@')[0] : '';
}

/** Up to two initials, e.g. "Ada Obi" -> "AO". */
export function initialsOf(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
    return letters.toUpperCase();
}
