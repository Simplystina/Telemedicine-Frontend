import { useMemo, useState } from 'react';
import { FiX, FiCalendar, FiClock, FiUser, FiMessageSquare, FiCheck } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import FormDatePicker from '@/features/auth/components/FormDatePicker';
import { useAppointments, useScheduleForPatient } from '@/features/appointments/hooks/useAppointments';
import { SLOT_WINDOW_DAYS, useDoctorSlots, useMyDoctorProfile } from '@/features/doctor/hooks/useDoctors';
import SlotGrid from '@/shared/components/SlotGrid';
import { apiErrorInfo, SLOT_REFRESH_CODES } from '@/shared/utils/apiError';
import { addMinutes, toIsoDate } from '@/shared/utils/slots';
import type { DoctorSlot } from '@/types';

interface ScheduleAppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    preSelectedPatientId?: string;
}

const DURATIONS = ['30', '60'] as const;

/** Doctor books a consultation for one of their own patients, inside their own availability. */
function ScheduleAppointmentModal({ isOpen, onClose, preSelectedPatientId }: ScheduleAppointmentModalProps) {
    const [selectedPatient, setSelectedPatient] = useState(preSelectedPatientId || '');
    const [date, setDate] = useState<Date | null>(null);
    const [time, setTime] = useState('');
    const [duration, setDuration] = useState<(typeof DURATIONS)[number]>('30');
    const [notes, setNotes] = useState('');
    const [isSuccess, setIsSuccess] = useState(false);

    const { mutateAsync: schedule, isPending: isSubmitting } = useScheduleForPatient();
    const { data: profile } = useMyDoctorProfile();
    // The server works out which of the doctor's own slots are free.
    const { data: slotsData, isLoading: isLoadingAvail, refetch: refetchSlots } = useDoctorSlots(profile?.id ? String(profile.id) : '', {
        enabled: isOpen,
        forPatientId: selectedPatient || undefined, // greys out times when this patient is with another doctor
    });
    const { data: apptData } = useAppointments(undefined, { enabled: isOpen });

    // The doctor's patients are the people they already have appointments with.
    const patients = useMemo(() => {
        const map = new Map<string, string>();
        for (const a of apptData?.appointments ?? []) {
            const id = String(a.patient?.id ?? a.patientId);
            const name = [a.patient?.firstName, a.patient?.lastName].filter(Boolean).join(' ') || 'Unknown Patient';
            if (!map.has(id)) map.set(id, name);
        }
        return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    }, [apptData]);

    const slotsByDate = new Map((slotsData?.days ?? []).map(d => [d.date, d.slots]));
    const workDates = new Set((slotsData?.days ?? []).filter(d => d.slots.length > 0).map(d => d.date));
    const hasAvailability = workDates.size > 0;
    const slotMinutes = slotsData?.slotMinutes ?? 30;
    const lastBookableDate = new Date();
    lastBookableDate.setDate(lastBookableDate.getDate() + SLOT_WINDOW_DAYS);
    const daySlots = date ? slotsByDate.get(toIsoDate(date)) ?? [] : [];

    // A 60-minute visit needs this slot and the next one to both be free.
    const needsSlots = Number(duration) / slotMinutes;
    const fitsDuration = (slot: DoctorSlot) => {
        if (needsSlots <= 1) return true;
        const i = daySlots.findIndex(x => x.startTime === slot.startTime);
        for (let k = 1; k < needsSlots; k++) {
            const next = daySlots[i + k];
            if (!next || !next.available || next.startTime !== addMinutes(daySlots[i + k - 1].startTime, slotMinutes)) return false;
        }
        return true;
    };
    const hasUsableSlot = daySlots.some(sl => sl.available && fitsDuration(sl));

    if (!isOpen) return null;

    const reset = () => {
        setSelectedPatient(preSelectedPatientId || '');
        setDate(null);
        setTime('');
        setDuration('30');
        setNotes('');
        setIsSuccess(false);
    };

    const close = () => {
        reset();
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!date || !time || !selectedPatient) return;
        try {
            await schedule({
                patientId: selectedPatient,
                date: toIsoDate(date),
                startTime: time,
                endTime: addMinutes(time, Number(duration)),
                reason: notes.trim() || undefined,
                type: 'video',
            });
            setIsSuccess(true);
            setTimeout(close, 1800);
        } catch (err: unknown) {
            const { code, message } = apiErrorInfo(err);
            toast.error(message ?? 'Could not schedule the appointment. Please try again.');
            if (code && SLOT_REFRESH_CODES.includes(code)) {
                setTime('');
                void refetchSlots();
            }
        }
    };

    const labelClass = 'text-xs font-bold text-neutral-400 uppercase tracking-wider font-poppins flex items-center';

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-neutral-900/40 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-scale-in max-h-[92dvh] flex flex-col">
                <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-primary-50 shrink-0">
                    <h2 className="text-xl font-archivo font-bold text-neutral-900">Schedule Consultation</h2>
                    <button onClick={close} aria-label="Close" className="p-2 hover:bg-white rounded-full transition-colors text-neutral-400 hover:text-neutral-600">
                        <FiX className="w-5 h-5" />
                    </button>
                </div>

                {isSuccess ? (
                    <div className="p-12 flex flex-col items-center justify-center text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-2">
                            <FiCheck className="w-8 h-8 text-green-600" />
                        </div>
                        <h3 className="text-xl font-archivo font-bold text-neutral-900">Appointment scheduled</h3>
                        <p className="text-neutral-500 font-poppins text-sm">The patient will be notified of the session.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
                        <div className="space-y-1.5">
                            <label htmlFor="schedule-patient" className={labelClass}>
                                <FiUser className="mr-1.5" /> Patient
                            </label>
                            <select
                                id="schedule-patient"
                                required
                                value={selectedPatient}
                                onChange={(e) => { setSelectedPatient(e.target.value); setTime(''); }}
                                className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none font-poppins text-sm transition-all"
                            >
                                <option value="" disabled>
                                    {patients.length ? 'Choose a patient...' : 'No patients yet'}
                                </option>
                                {patients.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <FormDatePicker
                                label="Date"
                                id="schedule-date"
                                selected={date}
                                onChange={(d) => { setDate(d); setTime(''); }}
                                minDate={new Date()}
                                maxDate={lastBookableDate}
                                filterDate={(d) => workDates.has(toIsoDate(d))}
                                disabled={!hasAvailability || isLoadingAvail}
                                placeholderText={
                                    isLoadingAvail ? 'Loading your availability…' : hasAvailability ? 'Pick a day you work' : 'No availability set'
                                }
                            />
                            {!isLoadingAvail && !hasAvailability && (
                                <p className="text-sm font-poppins text-amber-700">
                                    Set your weekly availability first, then you can schedule consultations.
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <span className={labelClass}>Consultation Duration</span>
                            <div className="flex p-1 bg-neutral-100 rounded-xl">
                                {DURATIONS.map((min) => (
                                    <button
                                        key={min}
                                        type="button"
                                        onClick={() => { setDuration(min); setTime(''); }}
                                        className={`flex-1 py-2 rounded-lg font-poppins text-xs font-bold transition-all ${duration === min
                                            ? 'bg-white text-primary-600 shadow-sm'
                                            : 'text-neutral-500 hover:text-neutral-700'
                                            }`}
                                    >
                                        {min} min
                                    </button>
                                ))}
                            </div>
                        </div>

                        {date && (
                            <div className="space-y-1.5">
                                <span className={labelClass}><FiClock className="mr-1.5" /> Time</span>
                                {daySlots.length > 0 ? (
                                    <SlotGrid
                                        slots={daySlots}
                                        selected={time}
                                        onSelect={setTime}
                                        isDisabled={(sl) => !fitsDuration(sl)}
                                        disabledHint="Not enough free time in a row for this duration"
                                    />
                                ) : (
                                    <p className="text-neutral-400 text-sm">No hours set for this day.</p>
                                )}
                                {daySlots.length > 0 && !hasUsableSlot && (
                                    <p className="text-sm text-amber-700 font-poppins">
                                        No times left on this day. Pick another day, or a shorter duration.
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <label htmlFor="schedule-notes" className={labelClass}>
                                <FiMessageSquare className="mr-1.5" /> Reason for the patient
                            </label>
                            <textarea
                                id="schedule-notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                maxLength={300}
                                placeholder="e.g. Follow-up on your blood test results. The patient will see this."
                                className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none font-poppins text-sm h-24 resize-none transition-all"
                            />
                        </div>

                        <div className="flex space-x-3 pt-2">
                            <button
                                type="button"
                                onClick={close}
                                className="flex-1 py-3.5 rounded-xl font-poppins font-bold text-sm text-neutral-500 hover:bg-neutral-50 border border-transparent transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting || !selectedPatient || !date || !time}
                                className="flex-2 py-3.5 rounded-xl font-poppins font-bold text-sm bg-primary-500 text-white hover:bg-primary-600 shadow-lg shadow-primary-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
                            >
                                {isSubmitting ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <FiCalendar className="mr-2" /> Create Appointment
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}

export default ScheduleAppointmentModal;
