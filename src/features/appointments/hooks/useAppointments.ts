import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { appointmentApi } from "../api/appointmentApi";
import { apiErrorInfo } from "@/shared/utils/apiError";
import type {
    AppointmentsPageParams,
    AppointmentsQueryParams,
    BookAppointmentData,
    ScheduleForPatientData,
    UpdateAppointmentData,
} from "@/types";

export const useAppointments = (params?: AppointmentsQueryParams, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: ['appointments', params],
        queryFn: () => appointmentApi.getAppointments(params),
        enabled: options?.enabled ?? true,
    });
};

/** Paged list for one tab/chip. A new status or sort starts again from the first page. */
export const useAppointmentsInfinite = (params: Omit<AppointmentsPageParams, 'cursor'>, options?: { enabled?: boolean }) => {
    return useInfiniteQuery({
        queryKey: ['appointments', 'paged', params],
        queryFn: ({ pageParam }) => appointmentApi.getAppointmentsPage({ limit: 20, ...params, cursor: pageParam }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (last) => last.nextCursor ?? undefined,
        enabled: options?.enabled ?? true,
    });
};

export const useAppointmentsSummary = () => {
    return useQuery({
        queryKey: ['appointments', 'summary'],
        queryFn: () => appointmentApi.getSummary(),
    });
};

export const useAppointment = (id: string) => {
    return useQuery({
        queryKey: ['appointment', id],
        queryFn: () => appointmentApi.getAppointmentById(id),
        enabled: !!id,
    });
};

export const useBookAppointment = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: BookAppointmentData) => appointmentApi.bookAppointment(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            toast.success('Appointment booked!');
        },
    });
};

export const useScheduleForPatient = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: ScheduleForPatientData) => appointmentApi.scheduleForPatient(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
        },
    });
};

export const useUpdateAppointment = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...payload }: UpdateAppointmentData & { id: string }) =>
            appointmentApi.updateAppointment(id, payload),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            queryClient.invalidateQueries({ queryKey: ['appointment', updated.id] });
        },
    });
};

export const useConfirmAppointment = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => appointmentApi.confirmAppointment(id),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            queryClient.invalidateQueries({ queryKey: ['appointment', updated.id] });
            toast.success('Appointment confirmed!');
        },
        onError: (err) => {
            // Past the deadline the server has already expired it (409 APPOINTMENT_EXPIRED): say so and refresh the list.
            const { code, message } = apiErrorInfo(err);
            toast.error(message ?? 'Could not confirm this appointment.');
            if (code === 'APPOINTMENT_EXPIRED') queryClient.invalidateQueries({ queryKey: ['appointments'] });
        },
    });
};

export const useCancelAppointment = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => appointmentApi.cancelAppointment(id),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            queryClient.invalidateQueries({ queryKey: ['appointment', updated.id] });
            toast.success('Appointment cancelled.');
        },
    });
};
