import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { doctorApi } from "../api/doctorApi";
import type { DoctorsQueryParams, UpdateDoctorProfileData, UpdateAvailabilityData } from "@/types";

// ── Public hooks ──────────────────────────────────────────────────────────────

export const useSpecialties = () => {
    return useQuery({
        queryKey: ['specialties'],
        queryFn: () => doctorApi.getSpecialties(),
        staleTime: Infinity,
        // A sleeping or briefly unreachable server is common: try a few more times before giving up.
        retry: (count, error) => {
            const status = (error as { response?: { status?: number } })?.response?.status;
            return (!status || status >= 500) && count < 3;
        },
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    });
};

export const useDoctors = (params?: DoctorsQueryParams) => {
    return useQuery({
        queryKey: ['doctors', params],
        queryFn: () => doctorApi.getDoctors(params),
    });
};

export const useDoctor = (id: string) => {
    return useQuery({
        queryKey: ['doctor', id],
        queryFn: () => doctorApi.getDoctorById(id),
        enabled: !!id,
    });
};

export const useDoctorAvailability = (id: string) => {
    return useQuery({
        queryKey: ['doctor-availability', id],
        queryFn: () => doctorApi.getDoctorAvailability(id),
        enabled: !!id,
    });
};

export const SLOT_WINDOW_DAYS = 30; // the server allows at most 31 days per request

const isoDate = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Free/taken slots for the next 30 days. A doctor scheduling for a patient passes forPatientId so that patient's other appointments show as taken. Re-fetches on open so a slot taken a minute ago doesn't show as free. */
export const useDoctorSlots = (id: string, options?: { excludeAppointmentId?: string; forPatientId?: string; enabled?: boolean }) => {
    const from = new Date();
    const to = new Date();
    to.setDate(to.getDate() + SLOT_WINDOW_DAYS);
    const range = { from: isoDate(from), to: isoDate(to) };
    return useQuery({
        queryKey: ['doctor-slots', id, range, options?.excludeAppointmentId ?? null, options?.forPatientId ?? null],
        queryFn: () => doctorApi.getDoctorSlots(id, { ...range, excludeAppointmentId: options?.excludeAppointmentId, forPatientId: options?.forPatientId }),
        enabled: !!id && (options?.enabled ?? true),
        staleTime: 0,
        refetchOnMount: 'always',
    });
};

// ── Doctor-only hooks ─────────────────────────────────────────────────────────

export const useMyDoctorProfile = () => {
    return useQuery({
        queryKey: ['my-doctor-profile'],
        queryFn: () => doctorApi.getMyProfile(),
        // An admin can change the status while the app is open, so keep it fresh.
        staleTime: 60_000,
        refetchOnWindowFocus: true,
    });
};

export const useUpdateDoctorProfile = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: UpdateDoctorProfileData) => doctorApi.updateMyProfile(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['my-doctor-profile'] });
            toast.success('Profile updated successfully!');
        },
    });
};

export const useMyAvailability = (options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: ['my-availability'],
        queryFn: () => doctorApi.getMyAvailability(),
        enabled: options?.enabled ?? true,
    });
};

export const useUpdateAvailability = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: UpdateAvailabilityData) => doctorApi.saveMyAvailability(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['my-availability'] });
            toast.success('Availability saved!');
        },
    });
};
