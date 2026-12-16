/** Reads the backend's error shape: { code, message }. Switch on `code`; `message` is safe to show the user. */
export interface ApiErrorInfo {
    status?: number;
    code?: string;
    message?: string;
    /** Extra fields the server adds to some errors (appointmentId, appointmentIds, earliestStart, opensAt...). */
    data?: Record<string, unknown>;
}

export function apiErrorInfo(error: unknown): ApiErrorInfo {
    const res = (error as { response?: { status?: number; data?: { code?: string; message?: string | string[] } } })?.response;
    const raw = res?.data?.message;
    return {
        status: res?.status,
        code: res?.data?.code,
        message: Array.isArray(raw) ? raw.join(' ') : raw,
        data: res?.data as Record<string, unknown> | undefined,
    };
}

/** Errors after which the list of free slots is out of date and should be refreshed. */
export const SLOT_REFRESH_CODES = ['SLOT_TAKEN', 'PATIENT_BUSY', 'OUTSIDE_AVAILABILITY', 'BOOKING_TOO_SOON', 'BOOKING_IN_PAST'];
