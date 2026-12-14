import { apiErrorInfo } from "@/shared/utils/apiError";

const BLOCKING_CODES = ["CALL_NOT_OPEN", "CALL_ENDED", "APPOINTMENT_NOT_ACTIVE"];

/** If the server refused the call (too early, ended, not active, not a participant), returns a message to show; else null. */
export function callBlockedMessage(...errors: unknown[]): string | null {
    for (const err of errors) {
        if (!err) continue;
        const { status, code, message } = apiErrorInfo(err);
        if (code && BLOCKING_CODES.includes(code)) return message ?? "This call can't be joined right now.";
        if (status === 403) return message ?? "You can't join this call.";
    }
    return null;
}
