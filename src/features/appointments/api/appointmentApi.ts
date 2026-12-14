import { api } from "@/services/axios";
import type {
    Appointment,
    AppointmentsListResponse,
    AppointmentsPage,
    AppointmentsPageParams,
    AppointmentsSummary,
    AppointmentsQueryParams,
    BookAppointmentData,
    ScheduleForPatientData,
    UpdateAppointmentData,
} from "@/types";

export const appointmentApi = {
    bookAppointment: async (payload: BookAppointmentData): Promise<Appointment> => {
        const { data } = await api.post<Appointment>('/appointments', {
            ...payload,
            doctorId: Number(payload.doctorId),
        });
        return data;
    },

    getAppointments: async (params?: AppointmentsQueryParams): Promise<AppointmentsListResponse> => {
        const { data } = await api.get<AppointmentsListResponse>('/appointments', { params });
        return data;
    },

    /** Doctor creates an appointment for a patient (proposed contract: POST /appointments with patientId as a doctor). */
    scheduleForPatient: async (payload: ScheduleForPatientData): Promise<Appointment> => {
        const { data } = await api.post<Appointment>('/appointments', {
            ...payload,
            patientId: Number(payload.patientId),
        });
        return data;
    },

    /** Cursor-paged list (server-side status filter and sort). */
    getAppointmentsPage: async (params: AppointmentsPageParams): Promise<AppointmentsPage> => {
        const { data } = await api.get<AppointmentsPage & { appointments?: Appointment[] }>('/appointments', { params });
        return { data: data.data ?? data.appointments ?? [], nextCursor: data.nextCursor ?? null };
    },

    getSummary: async (): Promise<AppointmentsSummary> => {
        const { data } = await api.get<AppointmentsSummary>('/appointments/summary');
        return data;
    },

    getAppointmentById: async (id: string): Promise<Appointment> => {
        const { data } = await api.get<Appointment>(`/appointments/${id}`);
        return data;
    },

    updateAppointment: async (id: string, payload: UpdateAppointmentData): Promise<Appointment> => {
        const { data } = await api.patch<Appointment>(`/appointments/${id}`, payload);
        return data;
    },

    confirmAppointment: async (id: string): Promise<Appointment> => {
        const { data } = await api.post<Appointment>(`/appointments/${id}/confirm`);
        return data;
    },

    cancelAppointment: async (id: string): Promise<Appointment> => {
        const { data } = await api.post<Appointment>(`/appointments/${id}/cancel`);
        return data;
    },
};
