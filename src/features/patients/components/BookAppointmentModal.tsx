import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiX, FiCalendar } from "react-icons/fi";
import { toast } from "react-hot-toast";
import FormDatePicker from "@/features/auth/components/FormDatePicker";
import { useBookAppointment } from "@/features/appointments/hooks/useAppointments";
import { SLOT_WINDOW_DAYS, useDoctorSlots } from "@/features/doctor/hooks/useDoctors";
import SlotGrid from "@/shared/components/SlotGrid";
import { apiErrorInfo, SLOT_REFRESH_CODES } from "@/shared/utils/apiError";
import { addMinutes, applyLeadTime, toIsoDate } from "@/shared/utils/slots";

// ---- Zod Schema ----
const appointmentSchema = z.object({
    date: z.date().refine((d) => d instanceof Date, { message: "Please select a date" }),
    time: z.string().min(1, "Please select a time slot"),
    reason: z.string().max(500, "Reason must be 500 characters or less").optional(),
});

type AppointmentFormData = z.infer<typeof appointmentSchema>;

// ---- Types ----
interface Doctor {
    id: string;
    name: string;
    specialty: string;
    imageUrl?: string;
}

interface BookAppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    doctor: Doctor | null;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function BookAppointmentModal({ isOpen, onClose, doctor }: BookAppointmentModalProps) {
    const { mutateAsync: bookAppointment, isPending: isSubmitting } = useBookAppointment();
    const [isSuccess, setIsSuccess] = useState(false);
    // Booking rules the patient can fix themselves: too many unconfirmed requests, or already booked with this doctor.
    const [limitNotice, setLimitNotice] = useState<{ code: string; message: string } | null>(null);
    const navigate = useNavigate();

    // The server works out which slots are free (hours, existing bookings, lead time), in clinic time.
    const { data: slotsData, isLoading: isLoadingAvail, refetch: refetchSlots } = useDoctorSlots(doctor?.id ?? '', { enabled: isOpen });
    const slotsByDate = new Map((slotsData?.days ?? []).map(d => [d.date, d.slots]));
    const workDates = new Set((slotsData?.days ?? []).filter(d => d.slots.length > 0).map(d => d.date));
    const hasAvailability = workDates.size > 0;
    const slotMinutes = slotsData?.slotMinutes ?? 30;
    const lastBookableDate = new Date();
    lastBookableDate.setDate(lastBookableDate.getDate() + SLOT_WINDOW_DAYS);

    const {
        handleSubmit,
        watch,
        setValue,
        reset,
        control,
        formState: { errors },
    } = useForm<AppointmentFormData>({
        resolver: zodResolver(appointmentSchema),
        defaultValues: { time: "", reason: "" },
    });

    const selectedDate = watch("date");
    const selectedTime = watch("time");

    const currentTimeSlots = selectedDate
        ? applyLeadTime(slotsByDate.get(toIsoDate(selectedDate)) ?? [], toIsoDate(selectedDate))
        : [];
    const hasFreeSlot = currentTimeSlots.some(sl => sl.available);

    // Reset time whenever the date changes
    useEffect(() => {
        setValue("time", "", { shouldValidate: false });
    }, [selectedDate, setValue]);

    if (!isOpen || !doctor) return null;

    const handleClose = () => {
        reset();
        setIsSuccess(false);
        setLimitNotice(null);
        onClose();
    };

    const onSubmit = async (data: AppointmentFormData) => {
        const startTime = data.time; // already 24h, straight from the server's slot list
        setLimitNotice(null);
        try {
            await bookAppointment({
                doctorId: doctor.id,
                date: toIsoDate(data.date),
                startTime,
                endTime: addMinutes(startTime, slotMinutes),
                reason: data.reason,
                type: 'video',
            });
            setIsSuccess(true);
            setTimeout(() => handleClose(), 2000);
        } catch (err: unknown) {
            const { code, message } = apiErrorInfo(err);
            if (code === 'PENDING_REQUEST_LIMIT' || code === 'ACTIVE_APPOINTMENT_WITH_DOCTOR') {
                setLimitNotice({ code, message: message ?? "You can't book this appointment right now." });
                return;
            }
            toast.error(message ?? "Failed to book appointment. Please try again.");
            if (code && SLOT_REFRESH_CODES.includes(code)) {
                // Someone else got there first (or the time moved out of range): drop the pick and show fresh slots.
                setValue("time", "", { shouldValidate: false });
                void refetchSlots();
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-neutral-100 shrink-0">
                    <h2 className="text-xl font-archivo font-bold text-neutral-900">Book Appointment</h2>
                    <button
                        onClick={handleClose}
                        className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
                    >
                        <FiX className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1 font-poppins text-sm">
                    {isSuccess ? (
                        <div className="py-12 flex flex-col items-center justify-center text-center animate-fade-in-up">
                            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold font-archivo text-neutral-900 mb-2">Request Sent!</h3>
                            <p className="text-neutral-500">Your appointment with Dr. {doctor.name} has been requested. You'll be notified once the doctor confirms.</p>
                        </div>
                    ) : (
                        <form id="appointment-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                            {/* Doctor Summary */}
                            <div className="flex items-center space-x-4 p-4 bg-primary-50 rounded-xl border border-primary-100">
                                <div className="w-14 h-14 rounded-full bg-primary-200 overflow-hidden flex items-center justify-center text-primary-700 font-bold font-archivo shrink-0">
                                    {doctor.imageUrl ? (
                                        <img src={doctor.imageUrl} alt={doctor.name} className="w-full h-full object-cover" />
                                    ) : (
                                        doctor.name.charAt(0)
                                    )}
                                </div>
                                <div>
                                    <h4 className="font-bold font-archivo text-neutral-900 text-base">Dr. {doctor.name}</h4>
                                    <p className="text-primary-700">{doctor.specialty}</p>
                                </div>
                            </div>

                            {/* Date Selection */}
                            <div>
                                <Controller
                                    name="date"
                                    control={control}
                                    render={({ field }) => (
                                        <FormDatePicker
                                            label="Select Date"
                                            id="appointment-date"
                                            selected={field.value ?? null}
                                            onChange={(date) => {
                                                field.onChange(date);
                                            }}
                                            minDate={new Date()}
                                            maxDate={lastBookableDate}
                                            filterDate={(date) => workDates.has(toIsoDate(date))}
                                            disabled={!hasAvailability || isLoadingAvail}
                                            placeholderText={
                                                isLoadingAvail
                                                    ? "Loading availability…"
                                                    : hasAvailability
                                                        ? "Pick an available date"
                                                        : "No availability set"
                                            }
                                            error={errors.date?.message}
                                        />
                                    )}
                                />

                                {/* No availability notice */}
                                {!isLoadingAvail && !hasAvailability && (
                                    <div className="mt-3 flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                                        <FiCalendar className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                                        <p className="text-amber-800 text-sm font-poppins">
                                            Dr. {doctor.name} hasn't set their availability yet. Please check back later.
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Time Selection — only shown after a date is picked */}
                            {selectedDate && (
                                <div>
                                    <label className="block font-semibold text-neutral-900 mb-2">
                                        Available Times — {DAY_NAMES[selectedDate.getDay()]}
                                    </label>
                                    {currentTimeSlots.length > 0 ? (
                                        <SlotGrid
                                            slots={currentTimeSlots}
                                            selected={selectedTime}
                                            onSelect={(t) => setValue("time", t, { shouldValidate: true })}
                                        />
                                    ) : (
                                        <p className="text-neutral-400 text-sm py-2">No time slots for this day.</p>
                                    )}
                                    {currentTimeSlots.length > 0 && !hasFreeSlot && (
                                        <p className="mt-2 text-sm text-amber-700 font-poppins">
                                            No times left on this day. Please pick another day.
                                        </p>
                                    )}
                                    {errors.time && (
                                        <p className="mt-1.5 text-sm text-red-600 font-poppins">{errors.time.message}</p>
                                    )}
                                    {limitNotice && (
                                        <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800 font-poppins">
                                            <p>{limitNotice.message}</p>
                                            <button
                                                type="button"
                                                onClick={() => { handleClose(); navigate('/patient/appointments'); }}
                                                className="mt-2 font-semibold text-amber-900 underline"
                                            >
                                                {limitNotice.code === 'PENDING_REQUEST_LIMIT'
                                                    ? "View my requests (cancel one)"
                                                    : "Move your existing appointment instead"}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Reason for Visit */}
                            <div>
                                <label htmlFor="reason" className="block font-semibold text-neutral-900 mb-2">
                                    Reason for Visit <span className="text-neutral-400 font-normal">(Optional)</span>
                                </label>
                                <textarea
                                    id="reason"
                                    rows={3}
                                    className={`w-full p-4 bg-neutral-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-poppins text-sm resize-none ${errors.reason ? "border-red-500" : "border-neutral-200"
                                        }`}
                                    placeholder="Briefly describe your symptoms or reason for the appointment..."
                                    onChange={(e) => setValue("reason", e.target.value)}
                                />
                                {errors.reason && (
                                    <p className="mt-1 text-sm text-red-600 font-poppins">{errors.reason.message}</p>
                                )}
                            </div>

                        </form>
                    )}
                </div>

                {/* Footer Actions */}
                {!isSuccess && (
                    <div className="p-6 border-t border-neutral-100 bg-neutral-50 shrink-0 flex gap-3">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 py-3 px-4 bg-white border border-neutral-200 text-neutral-700 rounded-xl font-poppins font-semibold hover:bg-neutral-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="appointment-form"
                            disabled={isSubmitting || !hasAvailability}
                            className="flex-1 py-3 px-4 bg-primary-500 text-white rounded-xl font-poppins font-semibold hover:bg-primary-600 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            {isSubmitting ? (
                                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                            ) : "Confirm Booking"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default BookAppointmentModal;
