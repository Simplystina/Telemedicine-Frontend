import { useState, useRef, useEffect } from "react";
import { FiCalendar, FiClock, FiVideo, FiFileText, FiMoreVertical, FiRefreshCw, FiXCircle } from "react-icons/fi";
import { FaUserDoctor } from "react-icons/fa6";
import { useNavigate } from "react-router-dom";
import VisitSummaryModal, { type VisitSummary } from "../components/VisitSummaryModal";
import RescheduleModal, { type AppointmentToReschedule } from "../components/RescheduleModal";
import BookAppointmentModal from "../components/BookAppointmentModal";
import { useAppointmentsInfinite, useAppointmentsSummary, useCancelAppointment } from "@/features/appointments/hooks/useAppointments";
import type { Appointment } from "@/types";
import { isCallOpen, callHint } from "@/shared/utils/callWindow";
import { useNow } from "@/shared/hooks/useNow";
import { patientConfirmHint } from "@/shared/utils/confirmBy";

// ---- Display Shape ----
interface DisplayAppointment {
    id: string;
    doctorId: string;
    doctorName: string;
    specialty: string;
    date: string;
    time: string;
    status: string;
    noShowBy: string | null;
    rawDate: string;
    rawStartTime: string;
    opensAt?: string;
    closesAt?: string;
    confirmBy?: string | null;
    bookedBy?: 'patient' | 'doctor';
}

function formatDate(dateStr: string): string {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
    });
}

function to12h(time24: string): string {
    const [h, m] = time24.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${period}`;
}

const STATUS_LABEL: Record<string, string> = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    completed: 'Completed',
    cancelled: 'Cancelled',
    no_show: 'No Show',
    expired: 'Expired',
    rescheduled: 'Rescheduled',
};

type Tab = "upcoming" | "past";

// What each tab asks the server for. A chip narrows its tab to one of these statuses.
const TAB_QUERY: Record<Tab, { status: string; sort: 'asc' | 'desc' }> = {
    upcoming: { status: 'pending,confirmed,rescheduled', sort: 'asc' },
    past: { status: 'completed,cancelled,no_show,expired', sort: 'desc' },
};

const TAB_CHIPS: Record<Tab, { label: string; value: string }[]> = {
    upcoming: [
        { label: 'All', value: 'all' },
        { label: 'Pending', value: 'pending' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Rescheduled', value: 'rescheduled' },
    ],
    past: [
        { label: 'All', value: 'all' },
        { label: 'Completed', value: 'completed' },
        { label: 'Cancelled', value: 'cancelled' },
        { label: 'No Show', value: 'no_show' },
        { label: 'Expired', value: 'expired' },
    ],
};

function mapToDisplay(appt: Appointment): DisplayAppointment {
    const nameParts = [appt.doctor?.firstName, appt.doctor?.lastName].filter(Boolean);
    const rawName = nameParts.join(' ') || 'Doctor';
    const doctorName = rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`;
    return {
        id: appt.id,
        doctorId: appt.doctor?.id ?? appt.doctorId,
        doctorName,
        specialty: appt.doctor?.specialty?.name ?? '',
        date: formatDate(appt.date),
        time: `${to12h(appt.startTime)} - ${to12h(appt.endTime)}`,
        status: STATUS_LABEL[appt.status] ?? appt.status,
        noShowBy: appt.noShowBy ?? null,
        rawDate: appt.date,
        rawStartTime: appt.startTime,
        opensAt: appt.opensAt,
        closesAt: appt.closesAt,
        confirmBy: appt.confirmBy,
        bookedBy: appt.bookedBy,
    };
}

// ---- Dropdown Menu Component ----
function AppointmentMenu({
    appointment,
    onReschedule,
    onCancel,
}: {
    appointment: DisplayAppointment;
    onReschedule: (appt: DisplayAppointment) => void;
    onCancel: (id: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setOpen(prev => !prev)}
                className="p-2.5 text-neutral-500 hover:bg-neutral-100 rounded-lg transition-colors border border-neutral-200"
            >
                <FiMoreVertical className="w-5 h-5" />
            </button>
            {open && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-neutral-200 z-20 overflow-hidden animate-fade-in">
                    <button
                        onClick={() => { setOpen(false); onReschedule(appointment); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-poppins text-neutral-700 hover:bg-neutral-50 transition-colors"
                    >
                        <FiRefreshCw className="w-4 h-4 text-primary-500" />
                        Reschedule
                    </button>
                    <div className="border-t border-neutral-100" />
                    <button
                        onClick={() => { setOpen(false); onCancel(appointment.id); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-poppins text-red-600 hover:bg-red-50 transition-colors"
                    >
                        <FiXCircle className="w-4 h-4" />
                        Cancel Appointment
                    </button>
                </div>
            )}
        </div>
    );
}

// ---- Main Page ----
function MyAppointments() {
    const now = useNow();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<Tab>("upcoming");
    // Remembered per tab, so switching tabs never carries a chip over to a tab that does not have it.
    const [chip, setChip] = useState<Record<Tab, string>>({ upcoming: "all", past: "all" });
    const [selectedSummary, setSelectedSummary] = useState<VisitSummary | null>(null);
    const [rescheduleAppointment, setRescheduleAppointment] = useState<AppointmentToReschedule | null>(null);
    const [rebookDoctor, setRebookDoctor] = useState<{ id: string; name: string; specialty: string } | null>(null);

    const statusFilter = chip[activeTab] === "all" ? TAB_QUERY[activeTab].status : chip[activeTab];
    const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useAppointmentsInfinite({
        status: statusFilter,
        sort: TAB_QUERY[activeTab].sort,
    });
    const { data: summary } = useAppointmentsSummary();
    const { mutate: cancelAppointment } = useCancelAppointment();

    const appointmentsToShow = (data?.pages ?? []).flatMap(p => p.data).map(mapToDisplay);

    const handleCancel = (id: string) => cancelAppointment(id);

    const handleReschedule = (appt: DisplayAppointment) => {
        setRescheduleAppointment({
            id: appt.id,
            doctorId: appt.doctorId,
            doctorName: appt.doctorName,
            specialty: appt.specialty,
            date: appt.date,
            time: appt.time,
        });
    };

    return (
        <div className="space-y-8 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-archivo font-bold text-neutral-900 mb-1">My Appointments</h1>
                <p className="text-neutral-600 font-poppins text-sm">
                    Manage your upcoming consultations and review your past visits.
                </p>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-neutral-200">
                <button
                    onClick={() => setActiveTab("upcoming")}
                    className={`px-6 py-3 font-poppins text-sm font-semibold transition-colors border-b-2 ${activeTab === "upcoming"
                        ? "border-primary-500 text-primary-600"
                        : "border-transparent text-neutral-500 hover:text-neutral-700"
                        }`}
                >
                    Upcoming{summary ? ` (${summary.upcoming})` : ""}
                </button>
                <button
                    onClick={() => setActiveTab("past")}
                    className={`px-6 py-3 font-poppins text-sm font-semibold transition-colors border-b-2 ${activeTab === "past"
                        ? "border-primary-500 text-primary-600"
                        : "border-transparent text-neutral-500 hover:text-neutral-700"
                        }`}
                >
                    Past{summary ? ` (${summary.past})` : ""}
                </button>
            </div>

            {/* Status filter for the current tab */}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter appointments by status">
                {TAB_CHIPS[activeTab].map(f => {
                    const active = chip[activeTab] === f.value;
                    return (
                        <button
                            key={f.value}
                            onClick={() => setChip(c => ({ ...c, [activeTab]: f.value }))}
                            aria-pressed={active}
                            className={`px-3.5 py-1.5 rounded-full border font-poppins text-xs font-semibold transition-colors ${active
                                ? "bg-primary-500 border-primary-500 text-white"
                                : "bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50"}`}
                        >
                            {f.label}
                        </button>
                    );
                })}
            </div>

            {/* Appointments List */}
            <div className="space-y-4">
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-xl border border-neutral-200 shadow-sm p-5 h-28 animate-pulse" />
                    ))
                ) : isError ? (
                    <div className="text-center py-16 bg-white border border-neutral-200 rounded-2xl">
                        <p className="text-neutral-500 font-poppins mb-2">Could not load your appointments.</p>
                        <button onClick={() => refetch()} className="text-primary-600 font-semibold font-poppins hover:text-primary-700">
                            Try again
                        </button>
                    </div>
                ) : appointmentsToShow.length > 0 ? (
                    appointmentsToShow.map((appointment) => (
                        <div key={appointment.id} className="bg-white rounded-xl border border-neutral-200 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-md transition-shadow">

                            {/* Left Side: Doctor Info & Date */}
                            <div className="flex items-start sm:items-center space-x-4 flex-1">
                                <div className="w-16 h-16 rounded-full bg-primary-50 border border-primary-100 flex items-center justify-center shrink-0 overflow-hidden">
                                    <FaUserDoctor className="w-8 h-8 text-primary-400" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="font-archivo font-bold text-lg text-neutral-900">{appointment.doctorName}</h3>
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-poppins uppercase tracking-wide ${appointment.status === 'Confirmed' ? 'bg-green-100 text-green-700' :
                                            appointment.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' :
                                                appointment.status === 'Completed' ? 'bg-blue-100 text-blue-700' :
                                                    appointment.status === 'No Show' ? 'bg-orange-100 text-orange-700' :
                                                        appointment.status === 'Expired' ? 'bg-neutral-200 text-neutral-600' :
                                                        appointment.status === 'Rescheduled' ? 'bg-purple-100 text-purple-700' :
                                                        'bg-neutral-100 text-neutral-600'
                                            }`}>
                                            {appointment.status === 'No Show' && appointment.noShowBy
                                                ? `No Show by ${appointment.noShowBy.charAt(0).toUpperCase() + appointment.noShowBy.slice(1)}`
                                                : appointment.status}
                                        </span>
                                    </div>
                                    <p className="font-poppins text-sm text-neutral-500 mb-2">{appointment.specialty}</p>
                                    <div className="flex flex-wrap items-center gap-4 text-sm font-poppins text-neutral-700">
                                        <span className="flex items-center"><FiCalendar className="mr-1.5 text-neutral-400" /> {appointment.date}</span>
                                        <span className="flex items-center"><FiClock className="mr-1.5 text-neutral-400" /> {appointment.time}</span>
                                    </div>
                                    {(appointment.status === 'Pending' || appointment.status === 'Rescheduled') && (
                                        <p className="font-poppins text-xs text-yellow-700 mt-2">
                                            {patientConfirmHint(appointment.doctorName, appointment.confirmBy)}
                                        </p>
                                    )}
                                    {appointment.bookedBy === 'doctor' && (
                                        <p className="font-poppins text-xs text-primary-600 mt-1">Scheduled by your doctor</p>
                                    )}
                                </div>
                            </div>

                            {/* Right Side: Actions */}
                            <div className="flex items-center gap-3 w-full md:w-auto shrink-0 border-t border-neutral-100 pt-4 md:border-t-0 md:pt-0">
                                {activeTab === "upcoming" ? (
                                    <>
                                        <button
                                            onClick={() => isCallOpen({ date: appointment.rawDate, startTime: appointment.rawStartTime, opensAt: appointment.opensAt, closesAt: appointment.closesAt }, now) && navigate(`/patient/call/${appointment.id}`)}
                                            disabled={!isCallOpen({ date: appointment.rawDate, startTime: appointment.rawStartTime, opensAt: appointment.opensAt, closesAt: appointment.closesAt }, now)}
                                            title={isCallOpen({ date: appointment.rawDate, startTime: appointment.rawStartTime, opensAt: appointment.opensAt, closesAt: appointment.closesAt }, now) ? undefined : callHint({ date: appointment.rawDate, startTime: appointment.rawStartTime, opensAt: appointment.opensAt, closesAt: appointment.closesAt }, now)}
                                            className="flex-1 md:flex-none flex items-center justify-center bg-primary-500 hover:bg-primary-600 text-white px-5 py-2.5 rounded-lg font-poppins font-semibold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-primary-500">
                                            <FiVideo className="mr-2" /> Join Call
                                        </button>
                                        <AppointmentMenu
                                            appointment={appointment}
                                            onReschedule={handleReschedule}
                                            onCancel={handleCancel}
                                        />
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => selectedSummary && setSelectedSummary(null)}
                                            disabled
                                            className="flex-1 md:flex-none flex items-center justify-center bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-700 px-5 py-2.5 rounded-lg font-poppins font-semibold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            <FiFileText className="mr-2 text-neutral-500" /> View Notes
                                        </button>
                                        <button
                                            onClick={() => setRebookDoctor({ id: appointment.doctorId, name: appointment.doctorName, specialty: appointment.specialty })}
                                            className="flex-1 md:flex-none flex items-center justify-center bg-primary-50 text-primary-700 hover:bg-primary-100 px-5 py-2.5 rounded-lg font-poppins font-semibold text-sm transition-colors">
                                            Re-book
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-16 bg-white border border-neutral-200 rounded-2xl">
                        <p className="text-neutral-500 font-poppins mb-2">{chip[activeTab] !== 'all'
                                ? `You have no ${STATUS_LABEL[chip[activeTab]]?.toLowerCase() ?? chip[activeTab]} appointments.`
                                : `You have no ${activeTab} appointments.`}
                        </p>
                        {activeTab === "upcoming" && (
                            <button className="text-primary-600 font-semibold font-poppins hover:text-primary-700">
                                Find a Doctor to book one
                            </button>
                        )}
                    </div>
                )}
            </div>

            {hasNextPage && !isLoading && (
                <div className="flex justify-center">
                    <button
                        onClick={() => fetchNextPage()}
                        disabled={isFetchingNextPage}
                        className="px-6 py-2.5 rounded-xl border border-neutral-200 bg-white font-poppins text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-60"
                    >
                        {isFetchingNextPage ? "Loading…" : "Load more"}
                    </button>
                </div>
            )}

            {/* Visit Summary Modal */}
            <VisitSummaryModal
                isOpen={!!selectedSummary}
                onClose={() => setSelectedSummary(null)}
                summary={selectedSummary}
            />

            {/* Reschedule Modal */}
            <RescheduleModal
                isOpen={!!rescheduleAppointment}
                onClose={() => setRescheduleAppointment(null)}
                appointment={rescheduleAppointment}
            />

            {/* Re-book Modal */}
            <BookAppointmentModal
                isOpen={!!rebookDoctor}
                onClose={() => setRebookDoctor(null)}
                doctor={rebookDoctor}
            />
        </div>
    );
}

export default MyAppointments;
