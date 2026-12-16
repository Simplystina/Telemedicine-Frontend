import { FiClock } from "react-icons/fi";
import type { DoctorSlot, SlotUnavailableReason } from "@/types";
import { to12h } from "@/shared/utils/slots";

const REASON_HINT: Record<SlotUnavailableReason, string> = {
    past: "This time has already passed",
    too_soon: "Bookings need at least 3 hours' notice",
    booked: "Already booked",
    patient_busy: "Patient has another appointment at this time",
};

interface SlotGridProps {
    slots: DoctorSlot[];
    /** Selected start time, 24h ("09:30"). */
    selected: string;
    onSelect: (time24: string) => void;
    /** Extra rule on top of the server's `available` (e.g. a 60-minute visit needs two free slots in a row). */
    isDisabled?: (slot: DoctorSlot) => boolean;
    disabledHint?: string;
}

/** The server decides which slots are free; this only draws them. Taken slots stay visible but greyed out. */
export default function SlotGrid({ slots, selected, onSelect, isDisabled, disabledHint }: SlotGridProps) {
    return (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {slots.map((slot) => {
                const blocked = !slot.available || !!isDisabled?.(slot);
                const hint = !slot.available && slot.reason ? REASON_HINT[slot.reason] : blocked ? disabledHint : undefined;
                return (
                    <button
                        type="button"
                        key={slot.startTime}
                        disabled={blocked}
                        title={hint}
                        onClick={() => onSelect(slot.startTime)}
                        className={`py-2 px-1 rounded-lg border font-medium text-xs sm:text-sm flex items-center justify-center transition-colors disabled:opacity-40 disabled:line-through disabled:cursor-not-allowed ${selected === slot.startTime
                            ? "bg-primary-50 text-primary-700 border-primary-500"
                            : "bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300 disabled:hover:border-neutral-200"
                            }`}
                    >
                        <FiClock className="mr-1.5 shrink-0" /> {to12h(slot.startTime)}
                    </button>
                );
            })}
        </div>
    );
}
